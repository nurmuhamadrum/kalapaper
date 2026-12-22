"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileArchive,
  Image as ImageIcon,
  Loader2,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Trash2,
  Truck,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { AdminAnalyticsPanel } from "@/components/AdminAnalyticsPanel";
import { AdminDropdown } from "@/components/AdminDropdown";
import { AdminManualOrderModal } from "@/components/AdminManualOrderModal";
import { AdminProductsManager } from "@/components/AdminProductsManager";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  formatIDR,
  getBindingTypeMeta,
  getCoverColorMeta,
  getCoverImageStyleMeta,
  getHardwareColorMeta,
  getLayoutThemeMeta,
  getOrderChannelMeta,
  normalizeBindingType,
} from "@/lib/catalog";
import { getJakartaMonthKey } from "@/lib/analytics";
import { createClient } from "@/lib/supabase/client";
import type {
  AnalyticsEventRow,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
} from "@/types/database";

interface SignedPhotoFile {
  path: string;
  filename: string;
  signedUrl: string | null;
  downloadUrl?: string | null;
  error?: string | null;
}

interface AdminDashboardClientProps {
  initialOrders: Order[];
  initialProducts: Product[];
  initialAnalyticsEvents?: AnalyticsEventRow[];
  analyticsTableReady?: boolean;
  adminEmail: string;
  initialSelectedOrderId?: string | null;
}

const ALL_ORDER_STATUSES: OrderStatus[] = [
  "pending_payment",
  "payment_received",
  "layout_design",
  "printing_stitching",
  "shipped",
  "completed",
  "cancelled",
];

const ALL_PAYMENT_STATUSES: PaymentStatus[] = [
  "pending_payment",
  "paid",
  "expired",
  "failed",
];

export function AdminDashboardClient({
  initialOrders,
  initialProducts,
  initialAnalyticsEvents = [],
  analyticsTableReady = true,
  adminEmail,
  initialSelectedOrderId,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"orders" | "analytics" | "products">("orders");
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(() => {
    if (
      initialSelectedOrderId &&
      initialOrders.some((o) => o.id === initialSelectedOrderId)
    ) {
      return initialSelectedOrderId;
    }
    return initialOrders[0]?.id ?? null;
  });
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [channelFilter, setChannelFilter] = useState<string>("all");
  const [kpiFilter, setKpiFilter] = useState<"all" | "paid" | "in_production">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [manualOrderOpen, setManualOrderOpen] = useState(false);

  // State form edit pesanan terpilih
  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const [editOrderStatus, setEditOrderStatus] = useState<OrderStatus>(
    selectedOrder?.order_status ?? "pending_payment"
  );
  const [editPaymentStatus, setEditPaymentStatus] = useState<PaymentStatus>(
    selectedOrder?.payment_status ?? "pending_payment"
  );
  const [editTracking, setEditTracking] = useState<string>(
    selectedOrder?.tracking_number ?? ""
  );
  const [editNotes, setEditNotes] = useState<string>(
    selectedOrder?.admin_notes ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // State signed URL foto pelanggan (cache per item.id agar pesanan multi-item tidak tertimpa)
  const [signedPhotosMap, setSignedPhotosMap] = useState<
    Record<string, SignedPhotoFile[]>
  >({});
  const [loadingPhotosItemId, setLoadingPhotosItemId] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [cleaningPhotos, setCleaningPhotos] = useState(false);
  const [cleanupNotice, setCleanupNotice] = useState<string | null>(null);
  const [copiedAddressOrderId, setCopiedAddressOrderId] = useState<string | null>(null);
  const [printLabelOrder, setPrintLabelOrder] = useState<Order | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    "cleanup_photos" | "mark_paid" | "mark_completed" | null
  >(null);

  useEffect(() => {
    const handleAfterPrint = () => {
      setPrintLabelOrder(null);
    };
    window.addEventListener("afterprint", handleAfterPrint);
    return () => window.removeEventListener("afterprint", handleAfterPrint);
  }, []);

  const selectOrder = (order: Order) => {
    setSelectedOrderId(order.id);
    setEditOrderStatus(order.order_status);
    setEditPaymentStatus(order.payment_status);
    setEditTracking(order.tracking_number ?? "");
    setEditNotes(order.admin_notes ?? "");
    setSaveFeedback(null);
    setPhotoError(null);
  };

  const handleManualOrderCreated = (newOrder: Order, openStudio: boolean) => {
    setOrders((prev) => [newOrder, ...prev]);
    setManualOrderOpen(false);
    setActiveTab("orders");
    setStatusFilter("all");
    setChannelFilter("all");
    setKpiFilter("all");
    selectOrder(newOrder);
    if (openStudio) {
      const firstItemId = newOrder.order_items?.[0]?.id;
      router.push(
        firstItemId
          ? `/admin/studio/${newOrder.id}?item=${encodeURIComponent(firstItemId)}`
          : `/admin/studio/${newOrder.id}`
      );
    }
  };

  const availableChannels = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of orders) {
      const key = (o.payment_provider || "doku").trim().toLowerCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([id, count]) => ({
      id,
      meta: getOrderChannelMeta(id),
      count,
    }));
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (kpiFilter === "paid" && order.payment_status !== "paid") {
        return false;
      }
      if (
        kpiFilter === "in_production" &&
        !["payment_received", "layout_design", "printing_stitching"].includes(
          order.order_status
        )
      ) {
        return false;
      }
      if (statusFilter !== "all" && order.order_status !== statusFilter) {
        return false;
      }
      if (channelFilter !== "all") {
        const provider = (order.payment_provider || "doku").trim().toLowerCase();
        if (provider !== channelFilter) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchesCode = order.order_code.toLowerCase().includes(q);
        const matchesName = order.customer_name.toLowerCase().includes(q);
        const matchesWa = order.customer_whatsapp.toLowerCase().includes(q);
        const matchesTracking = (order.tracking_number ?? "").toLowerCase().includes(q);
        const matchesRef = (order.payment_reference_id ?? "").toLowerCase().includes(q);
        const matchesChannel = getOrderChannelMeta(order.payment_provider)
          .label.toLowerCase()
          .includes(q);
        const matchesTitle = (order.order_items ?? []).some((i) =>
          i.cover_title.toLowerCase().includes(q)
        );
        return (
          matchesCode ||
          matchesName ||
          matchesWa ||
          matchesTracking ||
          matchesRef ||
          matchesChannel ||
          matchesTitle
        );
      }
      return true;
    });
  }, [orders, kpiFilter, statusFilter, channelFilter, searchQuery]);

  const metrics = useMemo(() => {
    const totalOrders = orders.length;
    const paidOrders = orders.filter((o) => o.payment_status === "paid");
    const inProduction = orders.filter((o) =>
      ["payment_received", "layout_design", "printing_stitching"].includes(
        o.order_status
      )
    ).length;
    const totalRevenue = paidOrders.reduce((sum, o) => sum + o.total_amount, 0);
    const currentMonthKey = getJakartaMonthKey(new Date());
    const currentMonthRevenue = paidOrders
      .filter((o) => getJakartaMonthKey(o.paid_at || o.created_at) === currentMonthKey)
      .reduce((sum, o) => sum + o.total_amount, 0);
    return {
      totalOrders,
      paidCount: paidOrders.length,
      inProduction,
      totalRevenue,
      currentMonthRevenue,
    };
  }, [orders]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: orders.length };
    for (const st of ALL_ORDER_STATUSES) counts[st] = 0;
    for (const o of orders) {
      counts[o.order_status] = (counts[o.order_status] ?? 0) + 1;
    }
    return counts;
  }, [orders]);

  const handleQuickShipWithTracking = async () => {
    if (!selectedOrder || !editTracking.trim()) return;
    setSaving(true);
    setSaveFeedback(null);

    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_status: "shipped",
          tracking_number: editTracking.trim(),
          admin_notes: editNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan resi & status pengiriman.");
      }

      const updated = data.order as Order;
      setOrders((prev) =>
        prev.map((o) => (o.id === updated.id ? updated : o))
      );
      setEditOrderStatus(updated.order_status);
      setSaveFeedback("Nomor resi tersimpan & status pesanan diubah menjadi Dikirim.");
    } catch (err) {
      setSaveFeedback(
        err instanceof Error ? err.message : "Gagal memperbarui status pengiriman."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickMarkCompleted = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    setSaveFeedback(null);

    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_status: "completed",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menandai pesanan selesai.");
      }

      const updated = data.order as Order;
      setOrders((prev) =>
        prev.map((o) => (o.id === updated.id ? updated : o))
      );
      setEditOrderStatus(updated.order_status);
      setSaveFeedback("Pesanan ditandai Selesai.");
    } catch (err) {
      setSaveFeedback(
        err instanceof Error ? err.message : "Gagal menandai pesanan selesai."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    setSaving(true);
    setSaveFeedback(null);

    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_status: editOrderStatus,
          payment_status: editPaymentStatus,
          tracking_number: editTracking,
          admin_notes: editNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan perubahan.");
      }

      const updated = data.order as Order;
      setOrders((prev) =>
        prev.map((o) => (o.id === updated.id ? updated : o))
      );
      setSaveFeedback("Perubahan status produksi berhasil disimpan.");
    } catch (err) {
      setSaveFeedback(
        err instanceof Error ? err.message : "Gagal memperbarui pesanan."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickMarkPaid = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    setSaveFeedback(null);

    const nextOrderStatus: OrderStatus =
      selectedOrder.order_status === "pending_payment" ||
        selectedOrder.order_status === "cancelled"
        ? "payment_received"
        : selectedOrder.order_status;

    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payment_status: "paid",
          order_status: nextOrderStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menandai pembayaran lunas.");
      }

      const updated = data.order as Order;
      setOrders((prev) =>
        prev.map((o) => (o.id === updated.id ? updated : o))
      );
      setEditPaymentStatus(updated.payment_status);
      setEditOrderStatus(updated.order_status);
      setSaveFeedback("Pembayaran ditandai Lunas & status menjadi Pembayaran Diterima.");
    } catch (err) {
      setSaveFeedback(
        err instanceof Error ? err.message : "Gagal menandai lunas."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSyncDoku = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    setSaveFeedback(null);

    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}/sync`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyinkronkan status DOKU.");
      }

      const updated = data.order as Order;
      setOrders((prev) =>
        prev.map((o) => (o.id === updated.id ? updated : o))
      );
      setEditPaymentStatus(updated.payment_status);
      setEditOrderStatus(updated.order_status);
      setSaveFeedback(
        data.synced
          ? "Status berhasil disinkronkan dari DOKU."
          : "Status di DOKU masih menunggu pembayaran pelanggan."
      );
    } catch (err) {
      setSaveFeedback(
        err instanceof Error ? err.message : "Gagal sinkronisasi DOKU."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLoadCustomerPhotos = async (itemId: string, paths: string[]) => {
    if (paths.length === 0) return;
    setLoadingPhotosItemId(itemId);
    setPhotoError(null);

    try {
      const res = await fetch("/api/admin/photos/signed-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paths }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyiapkan tautan foto pelanggan.");
      }

      setSignedPhotosMap((prev) => ({
        ...prev,
        [itemId]: data.files as SignedPhotoFile[],
      }));
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : "Gagal memuat foto pelanggan. Silakan coba lagi."
      );
    } finally {
      setLoadingPhotosItemId(null);
    }
  };

  const handleDownloadAllPhotos = (files: SignedPhotoFile[]) => {
    const valid = files.filter((f) => Boolean(f.downloadUrl || f.signedUrl));
    valid.forEach((file, index) => {
      setTimeout(() => {
        const a = document.createElement("a");
        a.href = (file.downloadUrl || file.signedUrl)!;
        a.download = file.filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, index * 320);
    });
  };

  const handleCleanupExpiredPhotos = async () => {
    setCleaningPhotos(true);
    setCleanupNotice(null);
    try {
      const res = await fetch("/api/cron/cleanup-photos", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal membersihkan foto kedaluwarsa.");
      }
      setCleanupNotice(
        data.deletedFilesCount > 0
          ? `Berhasil menghapus ${data.deletedFilesCount} file foto (> 7 hari) dari penyimpanan server.`
          : "Tidak ada foto kedaluwarsa (> 7 hari) yang perlu dihapus."
      );
      if (data.deletedFilesCount > 0) {
        router.refresh();
      }
    } catch (err) {
      setCleanupNotice(
        err instanceof Error ? err.message : "Gagal menjalankan pembersihan foto."
      );
    } finally {
      setCleaningPhotos(false);
    }
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  };

  const normalizeWaNumber = (raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (digits.startsWith("0")) return `62${digits.slice(1)}`;
    return digits;
  };

  const buildWhatsAppMessage = (order: Order) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://kalapaper.id";
    const trackUrl = `${origin}/track?code=${encodeURIComponent(order.order_code)}`;
    const primaryItem = order.order_items?.[0];
    const bindingType = normalizeBindingType(primaryItem?.binding_type);
    const bindingMeta = getBindingTypeMeta(bindingType);
    const hardwareLabel =
      bindingType === "post_bound_binder" && primaryItem?.hardware_color
        ? ` (Baut ${getHardwareColorMeta(primaryItem.hardware_color).name})`
        : "";
    const itemDesc = primaryItem
      ? `${primaryItem.product_name} — ${bindingMeta.shortLabel}${hardwareLabel}`
      : "pesanan Kalapaper";
    const productionStepText =
      bindingType === "post_bound_binder"
        ? `cetak matte 120 gsm dan perakitan hardcover Post-Bound${hardwareLabel}`
        : bindingType === "ring_binder_6"
          ? "cetak matte 120 gsm dan perakitan hardcover 6-Ring Binder"
          : bindingType === "refill_pack"
            ? "cetak halaman isi matte 120 gsm dan pelubangan Refill Pack"
            : "cetak matte 120 gsm dan jahit benang manual";

    switch (order.order_status) {
      case "pending_payment":
        return `Halo ${order.customer_name}, ini tim Kalapaper. Pesanan ${order.order_code} (${itemDesc}) sedang menunggu konfirmasi pembayaran. Cek statusnya di ${trackUrl} atau kabari kami jika butuh bantuan ya.`;
      case "payment_received":
        return `Halo ${order.customer_name}, pembayaran pesanan ${order.order_code} (${itemDesc}) sudah kami terima. Pesananmu masuk antrean bengkel Kalapaper (estimasi 2–3 hari kerja).`;
      case "layout_design":
        return `Halo ${order.customer_name}, foto untuk pesanan ${order.order_code} (${itemDesc}) sedang kami tata letak (layout) di studio Kalapaper sebelum masuk tahap cetak.`;
      case "printing_stitching":
        return `Halo ${order.customer_name}, pesanan ${order.order_code} (${itemDesc}) sedang dalam proses ${productionStepText} di bengkel Kalapaper.`;
      case "shipped":
        return `Halo ${order.customer_name}, kabar baik! Pesanan Kalapaper ${order.order_code} (${itemDesc}) sudah dikirim. Nomor resi: ${order.tracking_number || "(segera menyusul)"}. Lacak pengiriman di ${trackUrl}.`;
      case "completed":
        return `Halo ${order.customer_name}, terima kasih sudah mencetak kenangan bersama Kalapaper (${order.order_code} — ${itemDesc}). Semoga sudah diterima dengan baik ya!`;
      default:
        return `Halo ${order.customer_name}, ini tim Kalapaper terkait pesanan ${order.order_code} (${itemDesc}).`;
    }
  };

  const handleCopyShippingAddress = async (order: Order) => {
    const itemSummary = (order.order_items ?? [])
      .map((it) => `${it.product_name} x${it.quantity}`)
      .join(", ");
    const formatted = [
      `Penerima: ${order.customer_name}`,
      `No. WA: ${order.customer_whatsapp}`,
      `Alamat: ${order.shipping_address}`,
      `Pesanan: ${order.order_code}${itemSummary ? ` (${itemSummary})` : ""}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedAddressOrderId(order.id);
      window.setTimeout(() => {
        setCopiedAddressOrderId((prev) => (prev === order.id ? null : prev));
      }, 2000);
    } catch {
      setSaveFeedback("Gagal menyalin alamat. Silakan salin secara manual.");
    }
  };

  const handlePrintShippingLabel = (order: Order) => {
    setPrintLabelOrder(order);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        window.print();
      });
    });
  };

  return (
    <>
      <div className="min-h-screen flex flex-col bg-ivory print:hidden">
        {/* Top Admin Navbar */}
        <header className="sticky top-0 z-40 bg-offwhite border-b border-pine/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Link href="/">
                <BrandLogo variant="horizontal" size="sm" showSubtext={false} />
              </Link>
              <span className="hidden sm:inline-block h-6 w-[1.5px] bg-pine/25" />
              <span className="hidden sm:inline-block text-xs font-mono font-bold uppercase tracking-[0.2em] text-pine">
                Admin Bengkel
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden md:inline-block text-xs text-muted font-mono">
                {adminEmail}
              </span>
              <button
                type="button"
                onClick={() => setConfirmAction("cleanup_photos")}
                disabled={cleaningPhotos}
                className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs rounded-sm disabled:opacity-60 cursor-pointer"
                title="Hapus foto pelanggan yang berusia lebih dari 7 hari di penyimpanan server"
              >
                {cleaningPhotos ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5 text-pine" />
                )}
                <span className="hidden sm:inline">Bersihkan Foto &gt; 7 Hari</span>
              </button>
              <button
                type="button"
                onClick={() => router.refresh()}
                className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs rounded-sm cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Muat Ulang
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-pine text-ivory border border-pine hover:bg-pine-dark rounded-sm"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {cleanupNotice && (
            <div className="bg-canvas-mint border border-ink/20 rounded-[16px] px-4 py-3 text-xs font-semibold text-ink flex items-center justify-between gap-3">
              <span>{cleanupNotice}</span>
              <button
                type="button"
                onClick={() => setCleanupNotice(null)}
                className="underline text-ink/80 hover:text-ink cursor-pointer"
              >
                Tutup
              </button>
            </div>
          )}

          {/* Tab Switcher: Pesanan vs Produk & Harga */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-pine/20 pb-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("orders")}
                className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border transition-colors cursor-pointer ${activeTab === "orders"
                    ? "bg-pine text-ivory border-pine"
                    : "bg-offwhite text-pine border-pine/35 hover:border-pine"
                  }`}
              >
                Pesanan ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("analytics")}
                className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border transition-colors cursor-pointer ${activeTab === "analytics"
                    ? "bg-pine text-ivory border-pine"
                    : "bg-offwhite text-pine border-pine/35 hover:border-pine"
                  }`}
              >
                Analitik &amp; Omzet
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("products")}
                className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border transition-colors cursor-pointer ${activeTab === "products"
                    ? "bg-pine text-ivory border-pine"
                    : "bg-offwhite text-pine border-pine/35 hover:border-pine"
                  }`}
              >
                Produk &amp; Harga ({initialProducts.length})
              </button>
            </div>

            {activeTab === "orders" && (
              <button
                type="button"
                onClick={() => setManualOrderOpen(true)}
                className="editorial-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded-sm cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Pesanan Marketplace / Manual
              </button>
            )}
          </div>

          {activeTab === "products" ? (
            <AdminProductsManager initialProducts={initialProducts} />
          ) : activeTab === "analytics" ? (
            <AdminAnalyticsPanel
              orders={orders}
              analyticsEvents={initialAnalyticsEvents}
              analyticsTableReady={analyticsTableReady}
            />
          ) : (
            <>
              {/* KPI Metric Cards */}
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {(
                  [
                    {
                      id: "all",
                      label: "Total Pesanan",
                      value: String(metrics.totalOrders),
                      note: "Semua status",
                      filterKey: "all",
                    },
                    {
                      id: "paid",
                      label: "Lunas",
                      value: String(metrics.paidCount),
                      note: "Klik untuk filter lunas",
                      filterKey: "paid",
                    },
                    {
                      id: "in_production",
                      label: "Antrean Produksi",
                      value: String(metrics.inProduction),
                      note: "Layout / Cetak / Jahit",
                      filterKey: "in_production",
                    },
                    {
                      id: "revenue",
                      label: "Omzet Bulan Ini",
                      value: formatIDR(metrics.currentMonthRevenue),
                      note: `Total semua: ${formatIDR(metrics.totalRevenue)}`,
                      filterKey: "revenue",
                    },
                  ] as const
                ).map((stat) => {
                  const isActive =
                    stat.id === "all"
                      ? kpiFilter === "all" && statusFilter === "all"
                      : stat.id !== "revenue" && kpiFilter === stat.filterKey;

                  return (
                    <button
                      key={stat.label}
                      type="button"
                      onClick={() => {
                        if (stat.id === "revenue") {
                          setActiveTab("analytics");
                          return;
                        }
                        setStatusFilter("all");
                        setKpiFilter((prev) =>
                          stat.filterKey === "all"
                            ? "all"
                            : prev === stat.filterKey
                              ? "all"
                              : stat.filterKey
                        );
                      }}
                      className={`paper-card p-5 space-y-1 text-left transition-colors cursor-pointer ${
                        isActive
                          ? "border-2 border-ink bg-canvas-mint/65"
                          : "hover:border-ink/40"
                      }`}
                    >
                      <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-muted">
                        {stat.label}
                      </p>
                      <p className="font-serif text-2xl sm:text-3xl font-extrabold text-pine">
                        {stat.value}
                      </p>
                      <p className="text-[11px] text-muted flex items-center justify-between gap-2">
                        <span>{stat.note}</span>
                        {isActive && stat.filterKey !== "all" && (
                          <span className="font-mono font-bold text-pine uppercase text-[10px]">
                            Aktif
                          </span>
                        )}
                      </p>
                    </button>
                  );
                })}
              </section>

              {/* Filter & Search Bar */}
              <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "all", label: "Semua" },
                    { id: "pending_payment", label: "Menunggu Bayar" },
                    { id: "payment_received", label: "Dibayar" },
                    { id: "layout_design", label: "Layout" },
                    { id: "printing_stitching", label: "Cetak & Jahit" },
                    { id: "shipped", label: "Dikirim" },
                    { id: "completed", label: "Selesai" },
                    { id: "cancelled", label: "Dibatalkan" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setStatusFilter(tab.id);
                        setKpiFilter("all");
                      }}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer ${
                        statusFilter === tab.id && kpiFilter === "all"
                          ? "bg-ink text-on-dark border-ink"
                          : "bg-canvas text-ink border-hairline hover:border-ink/40"
                      }`}
                    >
                      {tab.label}{" "}
                      <span className="font-mono text-[10px] opacity-80">
                        ({statusCounts[tab.id] ?? 0})
                      </span>
                    </button>
                  ))}
                </div>

                <div className="relative w-full md:w-72">
                  <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari kode, nama, WA, resi, atau no. marketplace"
                    className="w-full pl-9 pr-3 py-2 bg-offwhite border border-pine/25 focus:border-pine focus:outline-none text-xs"
                  />
                </div>
              </section>

              {/* Filter Saluran Pesanan (muncul otomatis jika sudah ada > 1 saluran) */}
              {availableChannels.length > 1 && (
                <section className="flex flex-wrap items-center gap-2 -mt-4">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-muted mr-1">
                    Saluran:
                  </span>
                  <button
                    type="button"
                    onClick={() => setChannelFilter("all")}
                    className={`px-3 py-1 text-[11px] font-semibold rounded-full border transition-colors cursor-pointer ${
                      channelFilter === "all"
                        ? "bg-ink text-on-dark border-ink"
                        : "bg-canvas text-ink border-hairline hover:border-ink/40"
                    }`}
                  >
                    Semua ({orders.length})
                  </button>
                  {availableChannels.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setChannelFilter(ch.id)}
                      className={`px-3 py-1 text-[11px] font-semibold rounded-full border transition-colors cursor-pointer ${
                        channelFilter === ch.id
                          ? "bg-ink text-on-dark border-ink"
                          : "bg-canvas text-ink border-hairline hover:border-ink/40"
                      }`}
                    >
                      {ch.meta.shortLabel} ({ch.count})
                    </button>
                  ))}
                </section>
              )}

              {/* Main Master-Detail Layout */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: Orders List */}
                <div className="lg:col-span-5 space-y-3">
                  {filteredOrders.length === 0 ? (
                    <div className="paper-card-subtle p-8 text-center space-y-2">
                      <Package className="w-8 h-8 text-pine/50 mx-auto" />
                      <p className="font-serif text-base font-bold text-pine">
                        Belum ada pesanan yang cocok
                      </p>
                      <p className="text-xs text-muted">
                        Pesanan baru dari halaman /order akan muncul otomatis di sini.
                      </p>
                    </div>
                  ) : (
                    filteredOrders.map((order) => {
                      const isSelected = order.id === selectedOrder?.id;
                      const firstItem = order.order_items?.[0];

                      return (
                        <button
                          key={order.id}
                          type="button"
                          onClick={() => selectOrder(order)}
                          className={`w-full text-left p-4 border transition-all space-y-2.5 ${isSelected
                              ? "bg-offwhite border-pine ring-1 ring-pine/25"
                              : "bg-offwhite/80 border-pine/30 hover:border-pine"
                            }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-mono text-sm font-extrabold text-pine">
                                {order.order_code}
                              </span>
                              {!["doku", "midtrans"].includes(
                                (order.payment_provider || "doku").toLowerCase()
                              ) && (
                                <span
                                  className={`text-[9px] font-mono font-bold px-1.5 py-0.5 border shrink-0 ${
                                    getOrderChannelMeta(order.payment_provider).badgeClass
                                  }`}
                                >
                                  {getOrderChannelMeta(order.payment_provider).shortLabel}
                                </span>
                              )}
                              {(order.order_items ?? []).some(
                                (it) => it.print_color_mode === "bw"
                              ) && (
                                <span className="text-[9px] font-mono font-bold bg-charcoal text-ivory px-1.5 py-0.5 shrink-0">
                                  B&amp;W
                                </span>
                              )}
                            </div>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 border ${PAYMENT_STATUS_META[order.payment_status].badgeClass
                                }`}
                            >
                              {PAYMENT_STATUS_META[order.payment_status].label}
                            </span>
                          </div>

                          <div className="flex items-baseline justify-between gap-2">
                            <p className="font-semibold text-sm text-charcoal truncate">
                              {order.customer_name}
                            </p>
                            <span className="font-serif text-sm font-bold text-pine shrink-0">
                              {formatIDR(order.total_amount)}
                            </span>
                          </div>

                          {firstItem && (
                            <p className="text-xs text-muted truncate">
                              {firstItem.product_name} • &ldquo;{firstItem.cover_title}&rdquo;
                            </p>
                          )}

                          <div className="flex items-center justify-between pt-1.5 border-t border-pine/15 text-[11px]">
                            <span
                              className={`font-semibold px-2 py-0.5 border ${ORDER_STATUS_META[order.order_status].badgeClass
                                }`}
                            >
                              {ORDER_STATUS_META[order.order_status].label}
                            </span>
                            <span className="text-muted font-mono">
                              {new Date(order.created_at).toLocaleDateString("id-ID", {
                                day: "2-digit",
                                month: "short",
                              })}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Right: Order Detail, Photo Downloads & Production Status Control */}
                <div className="lg:col-span-7">
                  {!selectedOrder ? (
                    <div className="paper-card p-10 text-center text-sm text-muted">
                      Pilih salah satu pesanan di sebelah kiri untuk melihat detail &amp; mengunduh foto.
                    </div>
                  ) : (
                    <div className="paper-card p-6 sm:p-7 space-y-6">
                      {/* Order Header */}
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-dashed border-pine/30">
                        <div>
                          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted">
                            Detail Pesanan
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-mono text-2xl font-extrabold text-pine">
                              {selectedOrder.order_code}
                            </h2>
                            <span
                              className={`text-[10px] font-mono font-bold px-2 py-0.5 border ${
                                getOrderChannelMeta(selectedOrder.payment_provider).badgeClass
                              }`}
                            >
                              {getOrderChannelMeta(selectedOrder.payment_provider).label}
                            </span>
                          </div>
                          <p className="text-xs text-muted mt-0.5">
                            {["doku", "midtrans"].includes(
                              (selectedOrder.payment_provider || "doku").toLowerCase()
                            )
                              ? "Ref. Pembayaran:"
                              : `No. Pesanan ${getOrderChannelMeta(selectedOrder.payment_provider).shortLabel}:`}{" "}
                            <span className="font-mono text-charcoal">
                              {selectedOrder.payment_reference_id || "—"}
                            </span>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-serif text-2xl font-extrabold text-pine">
                            {formatIDR(selectedOrder.total_amount)}
                          </p>
                          <span
                            className={`inline-block mt-1 text-[11px] font-bold px-2.5 py-0.5 border ${PAYMENT_STATUS_META[selectedOrder.payment_status].badgeClass
                              }`}
                          >
                            {PAYMENT_STATUS_META[selectedOrder.payment_status].label}
                          </span>
                        </div>
                      </div>

                      {/* Data Pemesan */}
                      <div className="bg-ivory border border-pine/25 p-4 space-y-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-bold uppercase tracking-wider text-pine">
                            Data Pemesan &amp; Pengiriman
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleCopyShippingAddress(selectedOrder)}
                              className="editorial-btn-secondary inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-sm cursor-pointer"
                            >
                              {copiedAddressOrderId === selectedOrder.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-pine" />
                                  <span>Tersalin</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Salin Alamat</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePrintShippingLabel(selectedOrder)}
                              className="editorial-btn-secondary inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-sm cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Cetak Label</span>
                            </button>
                            {normalizeWaNumber(selectedOrder.customer_whatsapp).length >= 6 && (
                              <a
                                href={`https://wa.me/${normalizeWaNumber(selectedOrder.customer_whatsapp)}?text=${encodeURIComponent(
                                  buildWhatsAppMessage(selectedOrder)
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="jr-btn-green inline-flex items-center gap-1.5 text-xs px-3 py-1"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                Chat WhatsApp
                              </a>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          <p>
                            <span className="text-muted">Nama:</span>{" "}
                            <strong>{selectedOrder.customer_name}</strong>
                          </p>
                          <p>
                            <span className="text-muted">Email:</span>{" "}
                            <strong>{selectedOrder.customer_email}</strong>
                          </p>
                          <p>
                            <span className="text-muted">WhatsApp:</span>{" "}
                            <strong className="font-mono">{selectedOrder.customer_whatsapp}</strong>
                          </p>
                          <p className="sm:col-span-2">
                            <span className="text-muted">Alamat:</span>{" "}
                            <span className="text-charcoal">{selectedOrder.shipping_address}</span>
                          </p>
                        </div>
                      </div>

                      {/* Spesifikasi Zine & Unduhan Foto Pelanggan */}
                      {(selectedOrder.order_items ?? []).map((item) => {
                        const coverMeta = getCoverColorMeta(item.cover_color);
                        const themeMeta = getLayoutThemeMeta(item.layout_theme);
                        const loadedPhotos = signedPhotosMap[item.id];
                        const isItemLoading = loadingPhotosItemId === item.id;

                        return (
                          <div
                            key={item.id}
                            className="border border-pine/20 bg-offwhite p-5 space-y-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-serif text-lg font-bold text-pine">
                                  {item.product_name} × {item.quantity}
                                </h3>
                                {item.layout_config && (
                                  <span className="text-[10px] font-mono uppercase tracking-wider bg-pine/10 text-pine border border-pine/30 px-2 py-0.5">
                                    Draft Layout Tersimpan
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-ivory border border-pine/40 px-2.5 py-1">
                                  <span
                                    className="w-3.5 h-3.5 border border-pine"
                                    style={{ backgroundColor: coverMeta.hex }}
                                  />
                                  {coverMeta.name}
                                </span>
                                <Link
                                  href={`/admin/studio/${selectedOrder.id}?item=${item.id}`}
                                  className="editorial-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  Buka Studio Layout &amp; Cetak
                                </Link>
                              </div>
                            </div>

                            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                              <div>
                                <dt className="text-muted">Jenis Jilid</dt>
                                <dd className="font-semibold text-pine">
                                  {getBindingTypeMeta(item.binding_type).shortLabel}
                                  {normalizeBindingType(item.binding_type) ===
                                    "post_bound_binder" && item.hardware_color
                                    ? ` • Baut ${getHardwareColorMeta(item.hardware_color).name}`
                                    : ""}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-muted">Tema Layout</dt>
                                <dd className="font-semibold text-charcoal">{themeMeta.name}</dd>
                              </div>
                              <div>
                                <dt className="text-muted">Warna Cetak Isi</dt>
                                <dd className="mt-0.5">
                                  {item.print_color_mode === "bw" ? (
                                    <span className="inline-block bg-charcoal text-ivory px-2 py-0.5 text-[11px] font-mono font-semibold">
                                      Hitam Putih (B&amp;W)
                                    </span>
                                  ) : (
                                    <span className="font-semibold text-charcoal">
                                      Berwarna (Full Color)
                                    </span>
                                  )}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-muted">Judul Cover Depan</dt>
                                <dd className="font-bold text-pine">&ldquo;{item.cover_title}&rdquo;</dd>
                              </div>
                              <div>
                                <dt className="text-muted">Gaya Cover Depan</dt>
                                <dd className="font-semibold text-charcoal">
                                  {getCoverImageStyleMeta(item.cover_image_style).label}
                                </dd>
                              </div>
                              {item.colophon_text && (
                                <div className="sm:col-span-2">
                                  <dt className="text-muted">Teks Kolofon Belakang</dt>
                                  <dd className="text-charcoal italic mt-0.5">
                                    &ldquo;{item.colophon_text}&rdquo;
                                  </dd>
                                </div>
                              )}
                              {item.customer_notes && (
                                <div className="sm:col-span-2">
                                  <dt className="text-muted">Catatan Pelanggan</dt>
                                  <dd className="text-charcoal mt-0.5">{item.customer_notes}</dd>
                                </div>
                              )}
                            </dl>

                            {/* Aset Foto Pelanggan */}
                            <div className="pt-3 border-t border-dashed border-pine/30 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-pine">
                                  <ImageIcon className="w-4 h-4 text-ink" />
                                  Foto Pelanggan (
                                  {item.photo_source === "gdrive"
                                    ? "Google Drive"
                                    : item.photo_urls.length > 0
                                      ? `${item.photo_urls.length} File Terunggah`
                                      : ["pending_payment", "payment_received", "layout_design", "printing_stitching"].includes(
                                          selectedOrder.order_status
                                        )
                                        ? "Belum Ada di Server (Bisa Tambah di Studio)"
                                        : "Sudah Dibersihkan (> 7 Hari)"}
                                  )
                                </span>

                                {item.photo_source === "upload" && item.photo_urls.length > 0 && (
                                  <div className="flex flex-wrap gap-2">
                                    {loadedPhotos && loadedPhotos.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => handleDownloadAllPhotos(loadedPhotos)}
                                        className="editorial-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm cursor-pointer"
                                      >
                                        <Download className="w-3.5 h-3.5" />
                                        Unduh Semua ({loadedPhotos.length})
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleLoadCustomerPhotos(item.id, item.photo_urls)
                                      }
                                      disabled={isItemLoading}
                                      className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm disabled:opacity-60 cursor-pointer"
                                    >
                                      {isItemLoading ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      ) : (
                                        <Download className="w-3.5 h-3.5" />
                                      )}
                                      {loadedPhotos ? "Perbarui Link Unduh" : "Muat & Unduh Foto"}
                                    </button>
                                  </div>
                                )}
                              </div>

                              {item.photo_source === "gdrive" && item.gdrive_link ? (
                                <a
                                  href={item.gdrive_link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="editorial-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs rounded-sm"
                                >
                                  Buka Folder Google Drive Pelanggan
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              ) : (
                                <>
                                  {photoError && (
                                    <p className="text-xs text-red-700 bg-red-50 border border-red-300 p-2.5">
                                      {photoError}
                                    </p>
                                  )}

                                  {loadedPhotos && loadedPhotos.length > 0 && (
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                      {loadedPhotos.map((file) => {
                                        const isZip = /\.zip$/i.test(file.filename);
                                        return (
                                          <div
                                            key={file.path}
                                            className="border border-pine/35 bg-ivory p-2 space-y-1.5"
                                          >
                                            {file.signedUrl ? (
                                              <>
                                                {isZip ? (
                                                  <div className="aspect-square bg-offwhite border border-pine/20 flex flex-col items-center justify-center p-3 text-center gap-1.5">
                                                    <FileArchive className="w-8 h-8 text-pine" />
                                                    <span className="text-[11px] font-bold uppercase tracking-wider text-pine">
                                                      Arsip ZIP
                                                    </span>
                                                    <span className="truncate w-full text-[10px] font-mono text-muted">
                                                      {file.filename}
                                                    </span>
                                                  </div>
                                                ) : (
                                                  <div className="aspect-square bg-offwhite overflow-hidden border border-pine/20">
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img
                                                      src={file.signedUrl}
                                                      alt={file.filename}
                                                      className="w-full h-full object-cover"
                                                    />
                                                  </div>
                                                )}
                                                <a
                                                  href={file.downloadUrl || file.signedUrl}
                                                  download={file.filename}
                                                  className="flex items-center justify-center gap-1 w-full py-1 text-[11px] font-bold bg-pine text-ivory hover:bg-pine-dark truncate px-1"
                                                >
                                                  <Download className="w-3 h-3 shrink-0" />
                                                  {isZip ? "Unduh ZIP" : "Unduh"}
                                                </a>
                                              </>
                                            ) : (
                                              <p className="text-[11px] text-red-700">
                                                Gagal memuat {file.filename}
                                              </p>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {/* Aksi Cepat Konfirmasi Pembayaran */}
                      {selectedOrder.payment_status === "pending_payment" && (
                        <div className="bg-canvas-mint border border-ink/20 rounded-[16px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-0.5">
                            <p className="text-xs font-bold uppercase tracking-wider text-pine">
                              Konfirmasi Pembayaran
                            </p>
                            <p className="text-xs text-charcoal/85">
                              Sudah menerima konfirmasi pembayaran lunas untuk{" "}
                              <strong>{selectedOrder.customer_name}</strong>? Klik sekali untuk verifikasi &amp; mulai antrean.
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2 shrink-0">
                            {(selectedOrder.payment_provider || "doku") === "doku" && (
                              <button
                                type="button"
                                onClick={handleSyncDoku}
                                disabled={saving}
                                className="editorial-btn-secondary inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs rounded-sm disabled:opacity-60 cursor-pointer"
                              >
                                <RefreshCw className={`w-3.5 h-3.5 ${saving ? "animate-spin" : ""}`} />
                                Cek Status DOKU
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setConfirmAction("mark_paid")}
                              disabled={saving}
                              className="editorial-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs rounded-sm disabled:opacity-60 cursor-pointer"
                            >
                              {saving ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-4 h-4" />
                              )}
                              Tandai Lunas
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Form Update Status Produksi */}
                      <form
                        onSubmit={handleSaveOrder}
                        className="bg-ivory border border-pine/25 p-5 space-y-4"
                      >
                        <h3 className="font-serif text-base font-semibold text-pine">
                          Perbarui Status Produksi &amp; Pengiriman
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <AdminDropdown
                            label="Status Pengerjaan"
                            value={editOrderStatus}
                            options={ALL_ORDER_STATUSES.map((st) => ({
                              value: st,
                              label: ORDER_STATUS_META[st].label,
                            }))}
                            onChange={setEditOrderStatus}
                          />

                          <AdminDropdown
                            label="Status Pembayaran"
                            value={editPaymentStatus}
                            options={ALL_PAYMENT_STATUSES.map((st) => ({
                              value: st,
                              label: PAYMENT_STATUS_META[st].label,
                            }))}
                            onChange={setEditPaymentStatus}
                          />

                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                              Nomor Resi Pengiriman
                            </label>
                            <input
                              type="text"
                              value={editTracking}
                              onChange={(e) => setEditTracking(e.target.value)}
                              placeholder="Contoh: JNE-881234567890"
                              className="w-full px-3 py-2.5 bg-offwhite border border-pine/25 font-mono text-xs focus:border-pine focus:outline-none"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                              Catatan Internal Bengkel
                            </label>
                            <textarea
                              rows={2}
                              value={editNotes}
                              onChange={(e) => setEditNotes(e.target.value)}
                              placeholder="Catatan qc cetak, warna benang, atau jadwal kirim..."
                              className="w-full px-3 py-2 bg-offwhite border border-pine/25 text-xs focus:border-pine focus:outline-none"
                            />
                          </div>
                        </div>

                        {saveFeedback && (
                          <div className="flex items-center gap-2 text-xs font-semibold text-ink bg-canvas-mint border border-ink/20 rounded-[12px] px-3 py-2">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>{saveFeedback}</span>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="submit"
                            disabled={saving}
                            className="editorial-btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs rounded-sm disabled:opacity-60 cursor-pointer"
                          >
                            {saving ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Save className="w-4 h-4" />
                            )}
                            Simpan Perubahan
                          </button>

                          {editTracking.trim().length > 0 &&
                            selectedOrder.order_status !== "shipped" &&
                            selectedOrder.order_status !== "completed" && (
                              <button
                                type="button"
                                onClick={handleQuickShipWithTracking}
                                disabled={saving}
                                className="jr-btn-green inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs disabled:opacity-60 cursor-pointer"
                              >
                                <Truck className="w-4 h-4" />
                                Simpan Resi &amp; Tandai Dikirim
                              </button>
                            )}

                          {selectedOrder.order_status === "shipped" && (
                            <button
                              type="button"
                              onClick={() => setConfirmAction("mark_completed")}
                              disabled={saving}
                              className="editorial-btn-secondary inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs rounded-sm disabled:opacity-60 cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4 text-pine" />
                              Tandai Pesanan Selesai
                            </button>
                          )}
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              </section>
            </>
          )}
        </main>

        <ConfirmDialog
          open={confirmAction === "cleanup_photos"}
          eyebrow="Pembersihan Penyimpanan"
          title="Bersihkan foto lebih dari 7 hari?"
          description={
            <>
              Hanya file foto dari pesanan yang sudah <strong>Dikirim, Selesai, Dibatalkan, atau belum dibayar &gt; 7 hari</strong> yang akan dihapus permanen. Foto pesanan yang masih dalam antrean produksi aktif tetap dilindungi.
            </>
          }
          confirmLabel="Ya, Bersihkan Sekarang"
          variant="danger"
          loading={cleaningPhotos}
          onCancel={() => setConfirmAction(null)}
          onConfirm={async () => {
            await handleCleanupExpiredPhotos();
            setConfirmAction(null);
          }}
        />

        <ConfirmDialog
          open={confirmAction === "mark_paid" && Boolean(selectedOrder)}
          eyebrow="Verifikasi Pembayaran Manual"
          title={
            selectedOrder
              ? `Tandai ${selectedOrder.order_code} sebagai Lunas?`
              : "Tandai pesanan lunas?"
          }
          description={
            selectedOrder ? (
              <>
                Pastikan pembayaran sebesar{" "}
                <strong>{formatIDR(selectedOrder.total_amount)}</strong> dari{" "}
                <strong>{selectedOrder.customer_name}</strong> sudah benar-benar masuk sebelum menandai lunas.
                Status pesanan akan langsung naik ke <strong>Pembayaran Diterima</strong>.
              </>
            ) : null
          }
          confirmLabel="Ya, Tandai Lunas"
          variant="primary"
          loading={saving}
          onCancel={() => setConfirmAction(null)}
          onConfirm={async () => {
            await handleQuickMarkPaid();
            setConfirmAction(null);
          }}
        />

        <ConfirmDialog
          open={confirmAction === "mark_completed" && Boolean(selectedOrder)}
          eyebrow="Penyelesaian Pesanan"
          title={
            selectedOrder
              ? `Tandai ${selectedOrder.order_code} sebagai Selesai?`
              : "Tandai pesanan selesai?"
          }
          description={
            selectedOrder ? (
              <>
                Pesanan atas nama <strong>{selectedOrder.customer_name}</strong> akan ditandai{" "}
                <strong>Selesai</strong> pada halaman pelacakan pelanggan.
              </>
            ) : null
          }
          confirmLabel="Ya, Tandai Selesai"
          variant="primary"
          loading={saving}
          onCancel={() => setConfirmAction(null)}
          onConfirm={async () => {
            await handleQuickMarkCompleted();
            setConfirmAction(null);
          }}
        />
      </div>

      {printLabelOrder && (
        <div
          id="kalapaper-shipping-label-print"
          className="hidden print:flex flex-col justify-between bg-white text-charcoal mx-auto"
          style={{
            width: "105mm",
            height: "148mm",
            padding: "8mm",
            boxSizing: "border-box",
            border: "1px solid #1E4D36",
          }}
        >
          <style media="print">{`@page { size: 105mm 148mm; margin: 0; }`}</style>

          {/* Header Brand + Kode Pesanan */}
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-pine/30">
              <BrandLogo variant="horizontal" size="sm" showSubtext={false} />
              <div className="text-right">
                <span className="inline-block bg-pine text-ivory font-mono text-xs font-bold px-2 py-0.5">
                  {printLabelOrder.order_code}
                </span>
                <p className="text-[9px] font-mono uppercase tracking-wider text-muted mt-1">
                  Gratis Ongkir · Label Kirim
                </p>
              </div>
            </div>

            {/* Penerima */}
            <div className="space-y-1.5 py-2 border-b border-dashed border-pine/35">
              <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-muted">
                Kepada / Penerima
              </p>
              <p className="font-serif text-lg font-bold text-pine leading-tight">
                {printLabelOrder.customer_name}
              </p>
              <p className="font-mono text-xs font-semibold text-charcoal">
                WA: {printLabelOrder.customer_whatsapp}
              </p>
              <p className="text-xs text-charcoal leading-relaxed pt-1 whitespace-pre-line">
                {printLabelOrder.shipping_address}
              </p>
            </div>

            {/* Detail Isi Paket */}
            <div className="space-y-1.5 pt-1">
              <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-muted">
                Isi Paket
              </p>
              <ul className="space-y-1 text-[11px] text-charcoal">
                {(printLabelOrder.order_items ?? []).map((it) => {
                  const cover = getCoverColorMeta(it.cover_color);
                  return (
                    <li key={it.id} className="leading-snug">
                      <strong>
                        {it.product_name} × {it.quantity}
                      </strong>{" "}
                      · Cover {cover.name} ·{" "}
                      {it.print_color_mode === "bw" ? "Hitam Putih" : "Berwarna"}
                    </li>
                  );
                })}
              </ul>
              <div className="mt-2 border border-pine bg-ivory px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-pine text-center">
                Fragile — Produk Kertas / Jangan Dilipat
              </div>
            </div>
          </div>

          {/* Pengirim */}
          <div className="pt-3 border-t border-pine/30 flex items-end justify-between gap-2 text-[10px]">
            <div>
              <p className="font-mono uppercase tracking-[0.15em] text-muted">Pengirim</p>
              <p className="font-serif font-bold text-pine text-xs">
                Kala Paper — Jilid Buku Saku
              </p>
              <p className="text-muted">@kalapaperid · kalapaper.id</p>
            </div>
            {printLabelOrder.tracking_number && (
              <div className="text-right">
                <p className="font-mono uppercase text-[9px] text-muted">Resi</p>
                <p className="font-mono font-bold text-charcoal">
                  {printLabelOrder.tracking_number}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
      <AdminManualOrderModal
        open={manualOrderOpen}
        products={initialProducts}
        onClose={() => setManualOrderOpen(false)}
        onCreated={handleManualOrderCreated}
      />
    </>
  );
}
