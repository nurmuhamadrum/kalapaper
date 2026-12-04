"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FileArchive,
  FolderOpen,
  Link2,
  Loader2,
  Printer,
  Save,
  ShoppingBag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  COVER_COLORS,
  COVER_IMAGE_STYLES,
  LAYOUT_THEMES,
  MANUAL_ORDER_CHANNELS,
  VARIANT_PRICING,
  formatIDR,
  getOrderChannelMeta,
  resolveProductKind,
} from "@/lib/catalog";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type {
  CoverColorId,
  CoverImageStyle,
  LayoutThemeId,
  Order,
  OrderChannelId,
  OrderStatus,
  PageCount,
  PaymentStatus,
  PrintColorMode,
  Product,
  ZineSize,
} from "@/types/database";

interface AdminManualOrderModalProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onCreated: (order: Order, openStudio: boolean) => void;
}

type PhotoInputMode = "later" | "upload" | "gdrive";

function isZipFile(file: File): boolean {
  return (
    /\.zip$/i.test(file.name) ||
    file.type === "application/zip" ||
    file.type === "application/x-zip-compressed"
  );
}

export function AdminManualOrderModal({
  open,
  products,
  onClose,
  onCreated,
}: AdminManualOrderModalProps) {
  const zineProducts = useMemo(() => {
    return products.filter(
      (p) =>
        p.is_active &&
        resolveProductKind(p) === "custom_photo_zine" &&
        (p.size === "A6" || p.size === "A5") &&
        (p.page_count === 24 || p.page_count === 32)
    );
  }, [products]);

  const defaultProduct = zineProducts.find((p) => p.size === "A5" && p.page_count === 24) ?? zineProducts[0] ?? null;

  // Section 1: Sumber & Pemesan
  const [channel, setChannel] = useState<OrderChannelId>("shopee");
  const [marketplaceOrderNo, setMarketplaceOrderNo] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerWhatsapp, setCustomerWhatsapp] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("paid");
  const [orderStatus, setOrderStatus] = useState<OrderStatus>("payment_received");
  const [adminNotes, setAdminNotes] = useState("");

  // Section 2: Spesifikasi Zine
  const [selectedProductId, setSelectedProductId] = useState<string>(
    defaultProduct?.id ?? "custom"
  );
  const [size, setSize] = useState<ZineSize>(
    defaultProduct?.size === "A6" ? "A6" : "A5"
  );
  const [pageCount, setPageCount] = useState<PageCount>(
    defaultProduct?.page_count === 32 ? 32 : 24
  );
  const [productName, setProductName] = useState<string>(
    defaultProduct?.name ?? VARIANT_PRICING["A5-24"].name
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [unitPrice, setUnitPrice] = useState<number>(
    defaultProduct?.price_idr ?? VARIANT_PRICING["A5-24"].price
  );
  const [coverColor, setCoverColor] = useState<CoverColorId>("kuning");
  const [coverImageStyle, setCoverImageStyle] = useState<CoverImageStyle>("none");
  const [layoutTheme, setLayoutTheme] = useState<LayoutThemeId>("minimalist_editorial");
  const [printColorMode, setPrintColorMode] = useState<PrintColorMode>("color");
  const [coverTitle, setCoverTitle] = useState("");
  const [colophonText, setColophonText] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");

  // Section 3: Foto Pelanggan
  const [photoMode, setPhotoMode] = useState<PhotoInputMode>("later");
  const [localFiles, setLocalFiles] = useState<File[]>([]);
  const [gdriveLink, setGdriveLink] = useState("");

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [submitTarget, setSubmitTarget] = useState<"save" | "studio" | null>(null);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, open, submitting]);

  if (!open) return null;

  const channelMeta = getOrderChannelMeta(channel);
  const subtotal = Math.max(0, unitPrice) * Math.max(1, quantity);

  const handleSelectProductPreset = (prodId: string) => {
    setSelectedProductId(prodId);
    const found = zineProducts.find((p) => p.id === prodId);
    if (found) {
      const nextSize: ZineSize = found.size === "A6" ? "A6" : "A5";
      const nextPages: PageCount = found.page_count === 32 ? 32 : 24;
      setSize(nextSize);
      setPageCount(nextPages);
      setProductName(found.name);
      setUnitPrice(found.price_idr);
    }
  };

  const handleSizeOrPageChange = (nextSize: ZineSize, nextPages: PageCount) => {
    setSize(nextSize);
    setPageCount(nextPages);
    const matched = zineProducts.find(
      (p) => p.size === nextSize && p.page_count === nextPages
    );
    if (matched) {
      setSelectedProductId(matched.id);
      setProductName(matched.name);
      setUnitPrice(matched.price_idr);
    } else {
      const fallback = VARIANT_PRICING[`${nextSize}-${nextPages}`];
      setSelectedProductId("custom");
      setProductName(fallback.name);
      setUnitPrice(fallback.price);
    }
  };

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const valid = Array.from(fileList).filter(
      (f) =>
        isZipFile(f) ||
        f.type.startsWith("image/") ||
        /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name)
    );
    if (valid.length === 0) {
      setErrorMsg("Pilih file gambar (JPG/PNG/WebP) atau arsip .zip yang valid.");
      return;
    }
    setErrorMsg(null);
    setLocalFiles((prev) => [...prev, ...valid]);
  };

  const uploadFilesToStorage = async (files: File[]): Promise<string[]> => {
    if (files.length === 0) return [];
    if (!isSupabaseConfigured()) {
      return files.map((f) => `local-preview/${f.name}`);
    }

    const supabase = createClient();
    const folder = `orders/marketplace-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const uploadedPaths: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setUploadProgress(`Mengunggah file ${i + 1} dari ${files.length}...`);
      const safeName = file.name.toLowerCase().replace(/[^a-z0-9.\-_]/g, "-");
      const storagePath = `${folder}/${String(i + 1).padStart(2, "0")}-${safeName}`;

      const { error } = await supabase.storage
        .from("customer-photos")
        .upload(storagePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: isZipFile(file) ? "application/zip" : file.type || undefined,
        });

      if (error) {
        console.error("[Admin Manual Order Upload]", error);
        throw new Error(
          `Gagal mengunggah "${file.name}". Periksa ukuran/format file lalu coba lagi.`
        );
      }

      uploadedPaths.push(storagePath);
    }

    return uploadedPaths;
  };

  const handleSubmit = async (openStudioAfter: boolean) => {
    setErrorMsg(null);

    if (!customerName.trim()) {
      setErrorMsg("Nama pemesan atau username marketplace wajib diisi.");
      return;
    }

    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      setErrorMsg("Harga satuan harus lebih besar dari 0.");
      return;
    }

    if (photoMode === "gdrive" && gdriveLink.trim() && !/^https?:\/\//i.test(gdriveLink.trim())) {
      setErrorMsg("Tautan Google Drive harus diawali https://.");
      return;
    }

    setSubmitting(true);
    setSubmitTarget(openStudioAfter ? "studio" : "save");
    setUploadProgress(null);

    try {
      let uploadedPhotoUrls: string[] = [];
      if (photoMode === "upload" && localFiles.length > 0) {
        uploadedPhotoUrls = await uploadFilesToStorage(localFiles);
      }

      setUploadProgress("Menyimpan pesanan ke database...");

      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          marketplace_order_no: marketplaceOrderNo.trim() || null,
          customer_name: customerName.trim(),
          customer_whatsapp: customerWhatsapp.trim() || "-",
          customer_email: customerEmail.trim() || "-",
          shipping_address: shippingAddress.trim() || undefined,
          tracking_number: trackingNumber.trim() || null,
          admin_notes: adminNotes.trim() || null,
          payment_status: paymentStatus,
          order_status: orderStatus,
          item: {
            product_id: selectedProductId !== "custom" ? selectedProductId : null,
            product_name: productName.trim() || `${size} Pocket Zine ${pageCount} Hal`,
            size,
            page_count: pageCount,
            cover_color: coverColor,
            cover_image_style: coverImageStyle,
            layout_theme: layoutTheme,
            print_color_mode: printColorMode,
            cover_title: coverTitle.trim() || "Tanpa Judul",
            colophon_text: colophonText.trim() || null,
            photo_source: photoMode === "gdrive" ? "gdrive" : "upload",
            photo_urls: photoMode === "upload" ? uploadedPhotoUrls : [],
            gdrive_link: photoMode === "gdrive" ? gdriveLink.trim() || null : null,
            customer_notes: customerNotes.trim() || null,
            quantity: Math.max(1, quantity),
            unit_price: Math.floor(unitPrice),
          },
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.order) {
        throw new Error(data.error || "Gagal membuat pesanan manual.");
      }

      onCreated(data.order as Order, openStudioAfter);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal membuat pesanan manual."
      );
    } finally {
      setSubmitting(false);
      setSubmitTarget(null);
      setUploadProgress(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-charcoal/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-order-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-3xl max-h-[92vh] bg-offwhite border border-pine shadow-2xl flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="px-6 py-4 bg-ivory border-b border-pine/20 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 bg-turmeric text-pine border border-pine flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted">
                Input Pesanan Eksternal
              </p>
              <h2
                id="manual-order-modal-title"
                className="font-serif text-xl font-bold text-pine truncate"
              >
                Tambah Pesanan Marketplace / Manual
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-2 text-pine/70 hover:text-pine hover:bg-offwhite border border-transparent hover:border-pine/25 transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {errorMsg && (
            <div className="bg-red-50 border border-red-300 text-red-800 px-4 py-3 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {/* 1. Sumber & Identitas Pesanan */}
          <section className="space-y-3.5">
            <h3 className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-pine border-b border-pine/15 pb-1.5">
              1. Sumber &amp; Identitas Pesanan
            </h3>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-pine">
                Saluran Pesanan
              </label>
              <div className="flex flex-wrap gap-2">
                {MANUAL_ORDER_CHANNELS.map((ch) => {
                  const active = channel === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setChannel(ch.id)}
                      className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? "bg-pine text-turmeric border-pine"
                          : "bg-ivory text-pine border-pine/30 hover:border-pine"
                      }`}
                    >
                      {ch.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                  Nama Pemesan / Username <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: @dinda.k / Dinda Kartika"
                  className="w-full px-3 py-2 bg-ivory border border-pine/25 text-xs focus:border-pine focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                  No. Pesanan {channelMeta.shortLabel} (Opsional)
                </label>
                <input
                  type="text"
                  value={marketplaceOrderNo}
                  onChange={(e) => setMarketplaceOrderNo(e.target.value)}
                  placeholder={channelMeta.placeholderRef}
                  className="w-full px-3 py-2 bg-ivory border border-pine/25 font-mono text-xs focus:border-pine focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                  No. WhatsApp (Opsional)
                </label>
                <input
                  type="text"
                  value={customerWhatsapp}
                  onChange={(e) => setCustomerWhatsapp(e.target.value)}
                  placeholder="0812xxxxxxxx (kosongkan jika via chat marketplace)"
                  className="w-full px-3 py-2 bg-ivory border border-pine/25 font-mono text-xs focus:border-pine focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                  Nomor Resi (Opsional)
                </label>
                <input
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="Bisa diisi nanti setelah cetak resi"
                  className="w-full px-3 py-2 bg-ivory border border-pine/25 font-mono text-xs focus:border-pine focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                  Email (Opsional)
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Opsional"
                  className="w-full px-3 py-2 bg-ivory border border-pine/25 text-xs focus:border-pine focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    Pembayaran
                  </label>
                  <select
                    value={paymentStatus}
                    onChange={(e) => {
                      const next = e.target.value as PaymentStatus;
                      setPaymentStatus(next);
                      if (next === "paid" && orderStatus === "pending_payment") {
                        setOrderStatus("payment_received");
                      } else if (next === "pending_payment" && orderStatus === "payment_received") {
                        setOrderStatus("pending_payment");
                      }
                    }}
                    className="w-full px-2.5 py-2 bg-ivory border border-pine/25 text-xs focus:border-pine focus:outline-none"
                  >
                    <option value="paid">Lunas</option>
                    <option value="pending_payment">Menunggu Bayar</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    Status Awal
                  </label>
                  <select
                    value={orderStatus}
                    onChange={(e) => setOrderStatus(e.target.value as OrderStatus)}
                    className="w-full px-2.5 py-2 bg-ivory border border-pine/25 text-xs focus:border-pine focus:outline-none"
                  >
                    <option value="payment_received">Dibayar</option>
                    <option value="layout_design">Desain Layout</option>
                    <option value="pending_payment">Menunggu Bayar</option>
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                  Alamat Pengiriman (Opsional)
                </label>
                <input
                  type="text"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Kosongkan jika pengiriman memakai label resi otomatis marketplace"
                  className="w-full px-3 py-2 bg-ivory border border-pine/25 text-xs focus:border-pine focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* 2. Spesifikasi Photo Zine */}
          <section className="space-y-3.5">
            <h3 className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-pine border-b border-pine/15 pb-1.5">
              2. Spesifikasi Photo Zine
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {zineProducts.length > 0 && (
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    Paket Produk Katalog
                  </label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => handleSelectProductPreset(e.target.value)}
                    className="w-full px-3 py-2 bg-ivory border border-pine/25 text-xs focus:border-pine focus:outline-none"
                  >
                    {zineProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.size} · {p.page_count} Hal) — {formatIDR(p.price_idr)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                  Ukuran &amp; Halaman
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex border border-pine/25 bg-ivory">
                    {(["A6", "A5"] as ZineSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => handleSizeOrPageChange(sz, pageCount)}
                        className={`flex-1 py-2 text-xs font-bold cursor-pointer ${
                          size === sz
                            ? "bg-pine text-turmeric"
                            : "text-pine hover:bg-offwhite"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                  <div className="flex border border-pine/25 bg-ivory">
                    {([24, 32] as PageCount[]).map((pg) => (
                      <button
                        key={pg}
                        type="button"
                        onClick={() => handleSizeOrPageChange(size, pg)}
                        className={`flex-1 py-2 text-xs font-bold cursor-pointer ${
                          pageCount === pg
                            ? "bg-pine text-turmeric"
                            : "text-pine hover:bg-offwhite"
                        }`}
                      >
                        {pg} Hal
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    Qty
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={quantity}
                    onChange={(e) =>
                      setQuantity(Math.max(1, Math.min(100, Number(e.target.value) || 1)))
                    }
                    className="w-full px-2.5 py-2 bg-ivory border border-pine/25 font-mono text-xs focus:border-pine focus:outline-none"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    Harga Satuan (Rp)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={1000}
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 bg-ivory border border-pine/25 font-mono text-xs focus:border-pine focus:outline-none"
                  />
                </div>
              </div>

              {/* Warna Cover */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                  Warna Cover
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {COVER_COLORS.map((c) => {
                    const active = coverColor === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCoverColor(c.id)}
                        className={`flex items-center gap-2 px-2.5 py-1.5 text-xs border text-left cursor-pointer ${
                          active
                            ? "bg-pine text-ivory border-pine font-semibold"
                            : "bg-ivory text-charcoal border-pine/25 hover:border-pine"
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 border border-pine/50 shrink-0"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span className="truncate">{c.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Gaya Cover & Warna Cetak Isi */}
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    Gaya Cover Depan
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {COVER_IMAGE_STYLES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setCoverImageStyle(st.id)}
                        className={`px-2 py-1.5 text-[11px] font-semibold border cursor-pointer ${
                          coverImageStyle === st.id
                            ? "bg-pine text-turmeric border-pine"
                            : "bg-ivory text-pine border-pine/25 hover:border-pine"
                        }`}
                      >
                        {st.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    Warna Cetak Isi
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: "color", label: "Berwarna" },
                        { id: "bw", label: "Hitam Putih (B&W)" },
                      ] as Array<{ id: PrintColorMode; label: string }>
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setPrintColorMode(mode.id)}
                        className={`px-2.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                          printColorMode === mode.id
                            ? "bg-pine text-turmeric border-pine"
                            : "bg-ivory text-pine border-pine/25 hover:border-pine"
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                  Tema Layout
                </label>
                <select
                  value={layoutTheme}
                  onChange={(e) => setLayoutTheme(e.target.value as LayoutThemeId)}
                  className="w-full px-3 py-2 bg-ivory border border-pine/25 text-xs focus:border-pine focus:outline-none"
                >
                  {LAYOUT_THEMES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                  Judul Cover Depan
                </label>
                <input
                  type="text"
                  value={coverTitle}
                  onChange={(e) => setCoverTitle(e.target.value)}
                  placeholder="Contoh: Sore di Yogyakarta Vol. 1"
                  className="w-full px-3 py-2 bg-ivory border border-pine/25 text-xs focus:border-pine focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                  Teks Kolofon Belakang (Opsional)
                </label>
                <input
                  type="text"
                  value={colophonText}
                  onChange={(e) => setColophonText(e.target.value)}
                  placeholder="Catatan singkat di cover belakang"
                  className="w-full px-3 py-2 bg-ivory border border-pine/25 text-xs focus:border-pine focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                  Catatan Pelanggan / Bengkel (Opsional)
                </label>
                <input
                  type="text"
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Permintaan khusus dari chat marketplace..."
                  className="w-full px-3 py-2 bg-ivory border border-pine/25 text-xs focus:border-pine focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* 3. Foto Pelanggan (Opsional) */}
          <section className="space-y-3">
            <h3 className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-pine border-b border-pine/15 pb-1.5">
              3. Foto Pelanggan (Opsional)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  {
                    id: "later",
                    label: "Tambah di Studio Nanti",
                    desc: "Paling cepat — muat foto/ZIP lokal langsung di Studio",
                    icon: FolderOpen,
                  },
                  {
                    id: "upload",
                    label: "Unggah Foto / ZIP",
                    desc: "Simpan foto ke server agar bisa dibuka dari mana saja",
                    icon: Upload,
                  },
                  {
                    id: "gdrive",
                    label: "Link Google Drive",
                    desc: "Tempel tautan folder foto dari pelanggan",
                    icon: Link2,
                  },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = photoMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPhotoMode(opt.id)}
                    className={`p-3 border text-left transition-colors cursor-pointer space-y-1 ${
                      active
                        ? "bg-pine text-ivory border-pine"
                        : "bg-ivory text-charcoal border-pine/25 hover:border-pine"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <Icon className={`w-3.5 h-3.5 ${active ? "text-turmeric" : "text-pine"}`} />
                      <span>{opt.label}</span>
                    </div>
                    <p
                      className={`text-[11px] leading-snug ${
                        active ? "text-ivory/80" : "text-muted"
                      }`}
                    >
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {photoMode === "upload" && (
              <div className="bg-ivory border border-dashed border-pine/40 p-4 space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,.zip,application/zip"
                  onChange={(e) => {
                    handleFilesSelected(e.target.files);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted">
                    Pilih beberapa foto (JPG/PNG/WebP) atau 1 file arsip <strong>.ZIP</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Pilih File Foto / ZIP
                  </button>
                </div>

                {localFiles.length > 0 && (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {localFiles.map((file, idx) => (
                      <div
                        key={`${file.name}-${file.size}-${idx}`}
                        className="flex items-center justify-between gap-2 bg-offwhite border border-pine/20 px-2.5 py-1.5 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {isZipFile(file) && (
                            <FileArchive className="w-3.5 h-3.5 text-pine shrink-0" />
                          )}
                          <span className="truncate font-mono text-[11px]">{file.name}</span>
                          <span className="text-[10px] text-muted shrink-0">
                            ({(file.size / (1024 * 1024)).toFixed(1)} MB)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setLocalFiles((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-muted hover:text-red-700 cursor-pointer shrink-0"
                          aria-label={`Hapus ${file.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {photoMode === "gdrive" && (
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                  Tautan Folder Google Drive
                </label>
                <input
                  type="url"
                  value={gdriveLink}
                  onChange={(e) => setGdriveLink(e.target.value)}
                  placeholder="https://drive.google.com/drive/folders/..."
                  className="w-full px-3 py-2 bg-ivory border border-pine/25 font-mono text-xs focus:border-pine focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                Catatan Internal Bengkel (Opsional)
              </label>
              <input
                type="text"
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Mis. batas kirim Shopee besok jam 15.00..."
                className="w-full px-3 py-2 bg-ivory border border-pine/25 text-xs focus:border-pine focus:outline-none"
              />
            </div>
          </section>
        </div>

        {/* Sticky Footer */}
        <div className="px-6 py-4 bg-ivory border-t border-pine/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="text-xs">
            <span className="text-muted">Total Pesanan:</span>{" "}
            <strong className="font-serif text-lg text-pine ml-1">
              {formatIDR(subtotal)}
            </strong>
            {uploadProgress && (
              <p className="text-[11px] font-mono text-pine mt-0.5">{uploadProgress}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="editorial-btn-secondary px-4 py-2 text-xs rounded-sm cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => handleSubmit(false)}
              disabled={submitting}
              className="editorial-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-sm cursor-pointer disabled:opacity-60"
            >
              {submitting && submitTarget === "save" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Simpan Pesanan
            </button>
            <button
              type="button"
              onClick={() => handleSubmit(true)}
              disabled={submitting}
              className="editorial-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded-sm cursor-pointer disabled:opacity-60"
            >
              {submitting && submitTarget === "studio" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Printer className="w-3.5 h-3.5" />
              )}
              Simpan &amp; Buka Studio
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
