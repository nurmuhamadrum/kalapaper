"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileArchive,
  Image as ImageIcon,
  Loader2,
  LogOut,
  MessageCircle,
  Package,
  Printer,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { AdminDropdown } from "@/components/AdminDropdown";
import { AdminProductsManager } from "@/components/AdminProductsManager";
import {
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  formatIDR,
  getCoverColorMeta,
  getLayoutThemeMeta,
} from "@/lib/catalog";
import { createClient } from "@/lib/supabase/client";
import type { Order, OrderStatus, PaymentStatus, Product } from "@/types/database";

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
  adminEmail: string;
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
  adminEmail,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"orders" | "products">("orders");
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    initialOrders[0]?.id ?? null
  );
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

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

  // State signed URL foto pelanggan (cache per order_id)
  const [signedPhotosMap, setSignedPhotosMap] = useState<
    Record<string, SignedPhotoFile[]>
  >({});
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [cleaningPhotos, setCleaningPhotos] = useState(false);
  const [cleanupNotice, setCleanupNotice] = useState<string | null>(null);

  const selectOrder = (order: Order) => {
    setSelectedOrderId(order.id);
    setEditOrderStatus(order.order_status);
    setEditPaymentStatus(order.payment_status);
    setEditTracking(order.tracking_number ?? "");
    setEditNotes(order.admin_notes ?? "");
    setSaveFeedback(null);
    setPhotoError(null);
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (statusFilter !== "all" && order.order_status !== statusFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchesCode = order.order_code.toLowerCase().includes(q);
        const matchesName = order.customer_name.toLowerCase().includes(q);
        const matchesTitle = (order.order_items ?? []).some((i) =>
          i.cover_title.toLowerCase().includes(q)
        );
        return matchesCode || matchesName || matchesTitle;
      }
      return true;
    });
  }, [orders, statusFilter, searchQuery]);

  const metrics = useMemo(() => {
    const totalOrders = orders.length;
    const paidOrders = orders.filter((o) => o.payment_status === "paid");
    const inProduction = orders.filter((o) =>
      ["payment_received", "layout_design", "printing_stitching"].includes(
        o.order_status
      )
    ).length;
    const totalRevenue = paidOrders.reduce((sum, o) => sum + o.total_amount, 0);
    return {
      totalOrders,
      paidCount: paidOrders.length,
      inProduction,
      totalRevenue,
    };
  }, [orders]);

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
      setSaveFeedback("Pembayaran Midtrans ditandai Lunas & status menjadi Pembayaran Diterima.");
    } catch (err) {
      setSaveFeedback(
        err instanceof Error ? err.message : "Gagal menandai lunas."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSyncMidtrans = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    setSaveFeedback(null);

    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}/sync`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyinkronkan status Midtrans.");
      }

      const updated = data.order as Order;
      setOrders((prev) =>
        prev.map((o) => (o.id === updated.id ? updated : o))
      );
      setEditPaymentStatus(updated.payment_status);
      setEditOrderStatus(updated.order_status);
      setSaveFeedback(
        data.synced
          ? "Status berhasil disinkronkan dari Midtrans."
          : "Status di Midtrans masih menunggu pembayaran (belum settlement)."
      );
    } catch (err) {
      setSaveFeedback(
        err instanceof Error ? err.message : "Gagal sinkronisasi Midtrans."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLoadCustomerPhotos = async (orderId: string, paths: string[]) => {
    if (paths.length === 0) return;
    setLoadingPhotos(true);
    setPhotoError(null);

    try {
      const res = await fetch("/api/admin/photos/signed-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paths }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengambil signed URL foto.");
      }

      setSignedPhotosMap((prev) => ({
        ...prev,
        [orderId]: data.files as SignedPhotoFile[],
      }));
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : "Gagal memuat foto dari Supabase Storage."
      );
    } finally {
      setLoadingPhotos(false);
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
          ? `Berhasil menghapus ${data.deletedFilesCount} file foto (> 7 hari) dari Supabase Storage.`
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

  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      {/* Top Admin Navbar */}
      <header className="sticky top-0 z-40 bg-offwhite border-b-2 border-pine">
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
              onClick={handleCleanupExpiredPhotos}
              disabled={cleaningPhotos}
              className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs rounded-sm disabled:opacity-60 cursor-pointer"
              title="Hapus foto pelanggan yang berusia lebih dari 7 hari di Supabase Storage"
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
          <div className="bg-turmeric/15 border border-pine/25 px-4 py-3 text-xs font-semibold text-pine flex items-center justify-between gap-3">
            <span>{cleanupNotice}</span>
            <button
              type="button"
              onClick={() => setCleanupNotice(null)}
              className="underline text-pine/80 hover:text-pine cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Tab Switcher: Pesanan vs Produk & Harga */}
        <div className="flex items-center gap-2 border-b-2 border-pine/25 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border transition-colors cursor-pointer ${
              activeTab === "orders"
                ? "bg-pine text-ivory border-pine"
                : "bg-offwhite text-pine border-pine/35 hover:border-pine"
            }`}
          >
            Pesanan ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("products")}
            className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border transition-colors cursor-pointer ${
              activeTab === "products"
                ? "bg-pine text-ivory border-pine"
                : "bg-offwhite text-pine border-pine/35 hover:border-pine"
            }`}
          >
            Produk &amp; Harga ({initialProducts.length})
          </button>
        </div>

        {activeTab === "products" ? (
          <AdminProductsManager initialProducts={initialProducts} />
        ) : (
          <>
            {/* KPI Metric Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Pesanan", value: String(metrics.totalOrders), note: "Semua status" },
            {
              label: "Lunas (Midtrans)",
              value: String(metrics.paidCount),
              note: "Terverifikasi bayar",
            },
            {
              label: "Antrean Produksi",
              value: String(metrics.inProduction),
              note: "Layout / Cetak / Jahit",
            },
            {
              label: "Omzet Terbayar",
              value: formatIDR(metrics.totalRevenue),
              note: "Akumulasi lunas",
            },
          ].map((stat) => (
            <div key={stat.label} className="paper-card p-5 space-y-1">
              <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-muted">
                {stat.label}
              </p>
              <p className="font-serif text-2xl sm:text-3xl font-extrabold text-pine">
                {stat.value}
              </p>
              <p className="text-[11px] text-muted">{stat.note}</p>
            </div>
          ))}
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
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                  statusFilter === tab.id
                    ? "bg-pine text-turmeric border-pine"
                    : "bg-offwhite text-pine border-pine/35 hover:border-pine"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode KLP-... atau nama"
              className="w-full pl-9 pr-3 py-2 bg-offwhite border border-pine/25 focus:border-pine focus:outline-none text-xs"
            />
          </div>
        </section>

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
                    className={`w-full text-left p-4 border transition-all space-y-2.5 ${
                      isSelected
                        ? "bg-offwhite border-pine ring-1 ring-pine/25"
                        : "bg-offwhite/80 border-pine/30 hover:border-pine"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-extrabold text-pine">
                        {order.order_code}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 border ${
                          PAYMENT_STATUS_META[order.payment_status].badgeClass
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
                        className={`font-semibold px-2 py-0.5 border ${
                          ORDER_STATUS_META[order.order_status].badgeClass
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
                    <h2 className="font-mono text-2xl font-extrabold text-pine">
                      {selectedOrder.order_code}
                    </h2>
                    <p className="text-xs text-muted mt-0.5">
                      Midtrans Ref:{" "}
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
                      className={`inline-block mt-1 text-[11px] font-bold px-2.5 py-0.5 border ${
                        PAYMENT_STATUS_META[selectedOrder.payment_status].badgeClass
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
                    <a
                      href={`https://wa.me/${normalizeWaNumber(selectedOrder.customer_whatsapp)}?text=${encodeURIComponent(
                        `Halo ${selectedOrder.customer_name}, ini tim Kalapaper terkait pesanan ${selectedOrder.order_code}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-pine bg-turmeric/30 border border-pine px-2.5 py-1 hover:bg-turmeric/50"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Chat WhatsApp
                    </a>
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
                  const loadedPhotos = signedPhotosMap[selectedOrder.id];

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
                            <ImageIcon className="w-4 h-4 text-turmeric" />
                            Foto Pelanggan (
                            {item.photo_source === "gdrive"
                              ? "Google Drive"
                              : item.photo_urls.length > 0
                                ? `${item.photo_urls.length} File di Storage`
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
                                  handleLoadCustomerPhotos(selectedOrder.id, item.photo_urls)
                                }
                                disabled={loadingPhotos}
                                className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm disabled:opacity-60 cursor-pointer"
                              >
                                {loadingPhotos ? (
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

                {/* Aksi Cepat Konfirmasi Pembayaran Midtrans */}
                {selectedOrder.payment_status === "pending_payment" && (
                  <div className="bg-turmeric/15 border border-pine/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-pine">
                        Konfirmasi Pembayaran Midtrans
                      </p>
                      <p className="text-xs text-charcoal/85">
                        Sudah menerima konfirmasi pembayaran lunas di Midtrans untuk{" "}
                        <strong>{selectedOrder.customer_name}</strong>? Klik sekali untuk verifikasi &amp; mulai antrean.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleSyncMidtrans}
                        disabled={saving}
                        className="editorial-btn-secondary inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs rounded-sm disabled:opacity-60 cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${saving ? "animate-spin" : ""}`} />
                        Cek Status Midtrans
                      </button>
                      <button
                        type="button"
                        onClick={handleQuickMarkPaid}
                        disabled={saving}
                        className="editorial-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs rounded-sm disabled:opacity-60 cursor-pointer"
                      >
                        {saving ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        Tandai Lunas (Midtrans)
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
                      label="Status Pembayaran (Midtrans)"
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
                    <div className="flex items-center gap-2 text-xs font-semibold text-pine bg-turmeric/15 border border-pine/25 px-3 py-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{saveFeedback}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={saving}
                    className="editorial-btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs rounded-sm disabled:opacity-60"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    Simpan Perubahan
                  </button>
                </form>
              </div>
            )}
          </div>
        </section>
          </>
        )}
      </main>
    </div>
  );
}
