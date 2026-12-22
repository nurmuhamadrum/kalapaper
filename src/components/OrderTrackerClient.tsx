"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Package,
  Search,
  Truck,
  XCircle,
} from "lucide-react";
import {
  ORDER_STATUS_META,
  ORDER_STATUS_STEPS,
  PAYMENT_STATUS_META,
  formatIDR,
  getBindingTypeMeta,
  getCoverColorMeta,
  getCoverImageStyleMeta,
  getHardwareColorMeta,
  getLayoutThemeMeta,
  normalizeBindingType,
} from "@/lib/catalog";
import { useRecentOrders } from "@/lib/recent-orders";
import type { OrderStatus, OrderTrackingPayload } from "@/types/database";

function getStepIndex(status: OrderStatus): number {
  return ORDER_STATUS_STEPS.findIndex((s) => s.key === status);
}

export function OrderTrackerClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialCode = searchParams.get("code") || "";
  const recentOrders = useRecentOrders();

  const [inputCode, setInputCode] = useState(initialCode);
  const [order, setOrder] = useState<OrderTrackingPayload | null>(null);
  const [loading, setLoading] = useState(Boolean(initialCode));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [searchedCode, setSearchedCode] = useState<string | null>(
    initialCode ? initialCode.trim().toUpperCase() : null
  );

  const handleCopyTracking = async (trackingNumber: string) => {
    try {
      await navigator.clipboard.writeText(trackingNumber);
      setCopiedTracking(true);
      window.setTimeout(() => setCopiedTracking(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  };

  const performLookup = useCallback(async (codeToSearch: string) => {
    const clean = codeToSearch.trim().toUpperCase();
    if (!clean) return;

    setLoading(true);
    setErrorMsg(null);
    setSearchedCode(clean);

    try {
      const res = await fetch(
        `/api/orders/track?code=${encodeURIComponent(clean)}`,
        { cache: "no-store" }
      );
      const data = await res.json();

      if (!res.ok) {
        setOrder(null);
        setErrorMsg(data.error || "Pesanan tidak ditemukan.");
        return;
      }

      setOrder(data.order as OrderTrackingPayload);
    } catch {
      setOrder(null);
      setErrorMsg("Tidak dapat memuat status pesanan saat ini. Periksa koneksi internetmu lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialCode) return;
    const clean = initialCode.trim().toUpperCase();
    let active = true;

    (async () => {
      try {
        const res = await fetch(
          `/api/orders/track?code=${encodeURIComponent(clean)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!active) return;

        if (!res.ok) {
          setOrder(null);
          setErrorMsg(data.error || "Pesanan tidak ditemukan.");
          return;
        }
        setOrder(data.order as OrderTrackingPayload);
      } catch {
        if (active) {
          setOrder(null);
          setErrorMsg("Tidak dapat memuat status pesanan saat ini. Periksa koneksi internetmu lalu coba lagi.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [initialCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inputCode.trim().toUpperCase();
    if (!clean) return;
    router.replace(`/track?code=${encodeURIComponent(clean)}`, { scroll: false });
    performLookup(clean);
  };

  const currentStepIdx = order ? getStepIndex(order.order_status) : -1;
  const isCancelled = order?.order_status === "cancelled";

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Search Form Card */}
      <form onSubmit={handleSubmit} className="paper-card p-6 sm:p-8 space-y-4">
        <label
          htmlFor="orderCodeInput"
          className="block text-xs font-bold uppercase tracking-[0.2em] text-pine"
        >
          Masukkan Kode Pesanan Kalapaper
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            id="orderCodeInput"
            type="text"
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value.toUpperCase())}
            placeholder="Contoh: KLP-2026001"
            className="flex-1 px-4 py-3.5 bg-ivory border border-pine/30 focus:border-pine font-mono text-base font-bold tracking-wider text-pine placeholder:text-muted/50 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="editorial-btn-primary inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm rounded-sm disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            Cek Status
          </button>
        </div>
        <p className="text-xs text-muted">
          Kode pesanan dikirimkan setelah Anda mengisi formulir pemesanan di halaman{" "}
          <Link href="/order" className="text-pine font-semibold underline">
            /order
          </Link>
          .
        </p>

        {recentOrders.length > 0 && (
          <div className="pt-2 border-t border-pine/15 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-muted">Pesanan terakhir di perangkat ini:</span>
            {recentOrders.map((entry) => (
              <button
                key={entry.code}
                type="button"
                onClick={() => {
                  setInputCode(entry.code);
                  router.replace(`/track?code=${encodeURIComponent(entry.code)}`, {
                    scroll: false,
                  });
                  performLookup(entry.code);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-ivory border border-pine/30 hover:border-pine text-pine font-mono font-semibold text-[11px] cursor-pointer"
                title={entry.coverTitle ? `Judul: ${entry.coverTitle}` : entry.code}
              >
                <span>{entry.code}</span>
                {entry.coverTitle && (
                  <span className="font-sans font-normal text-muted truncate max-w-[140px]">
                    · {entry.coverTitle}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </form>

      {/* Error State */}
      {errorMsg && (
        <div className="paper-card-subtle bg-offwhite border-red-400 p-5 flex items-start gap-3 text-sm text-red-900">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-700" />
          <div className="space-y-1">
            <p className="font-bold">Pesanan tidak ditemukan ({searchedCode})</p>
            <p className="text-xs text-red-800/90 leading-relaxed">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Tracking Result */}
      {order && (
        <div className="paper-card p-6 sm:p-8 space-y-7">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-dashed border-pine/30">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.18em] text-muted">
                Kode Pesanan
              </p>
              <h2 className="font-mono text-2xl sm:text-3xl font-extrabold text-pine tracking-wider">
                {order.order_code}
              </h2>
              <p className="text-xs text-muted mt-1">
                Pemesan: <strong className="text-charcoal">{order.customer_name}</strong> • Dibuat{" "}
                {new Date(order.created_at).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span
                className={`text-xs font-bold px-3 py-1.5 border ${
                  PAYMENT_STATUS_META[order.payment_status].badgeClass
                }`}
              >
                {PAYMENT_STATUS_META[order.payment_status].label}
              </span>
              <span
                className={`text-xs font-bold px-3 py-1.5 border ${
                  ORDER_STATUS_META[order.order_status].badgeClass
                }`}
              >
                {ORDER_STATUS_META[order.order_status].label}
              </span>
            </div>
          </div>

          {/* Cancelled Banner OR 5-Step Progress Timeline */}
          {isCancelled ? (
            <div className="bg-red-50 border border-red-400 p-5 flex items-start gap-3">
              <XCircle className="w-6 h-6 text-red-700 shrink-0" />
              <div className="space-y-1">
                <h3 className="font-serif text-lg font-bold text-red-900">
                  Pesanan Dibatalkan / Pembayaran Kedaluwarsa
                </h3>
                <p className="text-xs text-red-800 leading-relaxed">
                  Pesanan ini tidak dilanjutkan karena pembayaran melewati batas waktu atau
                  dibatalkan. Anda dapat membuat pesanan baru kapan saja.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h3 className="font-serif text-lg font-bold text-pine">
                Progres Pengerjaan Bengkel
              </h3>
              <ol className="space-y-4">
                {ORDER_STATUS_STEPS.map((step, index) => {
                  const isCompletedFinal =
                    order.order_status === "completed" && step.key === "completed";
                  const isDone = currentStepIdx > index || isCompletedFinal;
                  const isCurrent = currentStepIdx === index && !isCompletedFinal;

                  return (
                    <li
                      key={step.key}
                      className={`flex items-start gap-4 p-4 rounded-[16px] border transition-colors ${
                        isCurrent || isCompletedFinal
                          ? "bg-canvas-mint/65 border-2 border-ink"
                          : isDone
                            ? "bg-surface-soft border-hairline"
                            : "bg-surface-soft/60 border-hairline opacity-60"
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center border font-mono text-xs font-semibold ${
                          isDone
                            ? "bg-ink text-on-dark border-ink"
                            : isCurrent
                              ? "bg-primary text-on-primary border-ink/40"
                              : "bg-canvas text-muted border-hairline"
                        }`}
                      >
                        {isDone ? <Check className="w-4 h-4" /> : index + 1}
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-display font-bold text-lg text-ink">
                            {step.label}
                          </p>
                          {isCompletedFinal && (
                            <span className="text-[10px] font-semibold uppercase tracking-wider bg-ink text-on-dark rounded-full px-2.5 py-0.5">
                              Pesanan Selesai
                            </span>
                          )}
                          {isCurrent && (
                            <span className="text-[10px] font-semibold uppercase tracking-wider bg-primary text-on-primary border border-ink/30 rounded-full px-2.5 py-0.5">
                              Tahap Saat Ini
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted leading-relaxed">
                          {step.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {/* Resi Pengiriman jika sudah dikirim */}
          {order.tracking_number && (
            <div className="bg-ink text-on-dark rounded-[20px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Truck className="w-6 h-6 text-accent-cream shrink-0" />
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-on-dark/70">
                    Nomor Resi Pengiriman
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
                    <p className="font-mono text-lg font-semibold tracking-wider text-on-dark">
                      {order.tracking_number}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopyTracking(order.tracking_number!)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold bg-on-dark/15 hover:bg-on-dark/25 text-on-dark border border-on-dark/25 rounded-full transition-colors cursor-pointer"
                      aria-label="Salin nomor resi pengiriman"
                    >
                      {copiedTracking ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-accent-cream" />
                          <span className="text-accent-cream">Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                    <a
                      href={`https://cekresi.com/?noresi=${encodeURIComponent(order.tracking_number)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="jr-btn-green inline-flex items-center gap-1.5 px-3.5 py-1 text-[11px]"
                    >
                      <span>Lacak di CekResi</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
              <span className="text-xs text-on-dark/70">
                {order.order_status === "completed"
                  ? "Paket telah diterima & pesanan selesai"
                  : order.order_status === "cancelled"
                    ? "Pengiriman dibatalkan"
                    : "Paket dalam perjalanan ke alamat Anda"}
              </span>
            </div>
          )}

          {/* Lanjutkan Pembayaran jika masih pending */}
          {order.payment_status === "pending_payment" && order.payment_url && (
            <div className="bg-canvas-mint border border-ink/20 rounded-[20px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="font-display text-lg font-bold text-ink">
                  Menunggu Pembayaran DOKU
                </p>
                <p className="text-xs text-ink/80">
                  Total {formatIDR(order.total_amount)} — selesaikan pembayaran agar pesanan segera
                  diproses.
                </p>
              </div>
              <a
                href={order.payment_url}
                target="_blank"
                rel="noopener noreferrer"
                className="jr-btn-green inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs shrink-0"
              >
                Bayar Sekarang
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Ringkasan Item Zine */}
          <div className="pt-4 border-t border-hairline space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink flex items-center gap-2">
              <Package className="w-4 h-4 text-ink" />
              Detail Buku Zine
            </h3>
            {order.items.map((item, idx) => {
              const bindingType = normalizeBindingType(item.binding_type);
              const bindingMeta = getBindingTypeMeta(bindingType);
              const isPostBound = bindingType === "post_bound_binder";
              const isRefillPack = bindingType === "refill_pack";
              const hardwareMeta =
                isPostBound && item.hardware_color
                  ? getHardwareColorMeta(item.hardware_color)
                  : null;
              return (
              <div
                key={idx}
                className="bg-ivory border border-pine/25 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"
              >
                <div>
                  <span className="text-muted block">Paket &amp; Jumlah</span>
                  <strong className="text-pine text-sm">
                    {item.product_name} ({item.quantity} buku)
                  </strong>
                </div>
                <div>
                  <span className="text-muted block">Jenis Jilid</span>
                  <strong className="text-charcoal text-sm">
                    {bindingMeta.shortLabel}
                    {hardwareMeta ? ` • Baut ${hardwareMeta.name}` : ""}
                  </strong>
                </div>
                <div>
                  <span className="text-muted block">
                    {isRefillPack ? "Label Referensi Refill" : "Judul Cover Depan"}
                  </span>
                  <strong className="text-charcoal text-sm">
                    &ldquo;{item.cover_title}&rdquo;
                  </strong>
                </div>
                <div>
                  <span className="text-muted block">
                    {isRefillPack
                      ? "Cover"
                      : isPostBound || bindingType === "ring_binder_6"
                        ? "Hardcover 220 gsm"
                        : "Cover 220 gsm"}
                  </span>
                  <span className="font-semibold text-charcoal">
                    {isRefillPack
                      ? "Tanpa Cover (Isi Ulang)"
                      : `${getCoverColorMeta(item.cover_color).name} · ${getCoverImageStyleMeta(item.cover_image_style).shortLabel}`}
                  </span>
                </div>
                <div>
                  <span className="text-muted block">Template Layout</span>
                  <span className="font-semibold text-charcoal">
                    {getLayoutThemeMeta(item.layout_theme).name}
                  </span>
                </div>
                <div>
                  <span className="text-muted block">Warna Cetak Isi</span>
                  {item.print_color_mode === "bw" ? (
                    <span className="inline-block mt-0.5 bg-charcoal text-ivory px-2 py-0.5 text-[11px] font-mono font-semibold">
                      Hitam Putih (B&amp;W)
                    </span>
                  ) : (
                    <span className="font-semibold text-charcoal">
                      Berwarna (Full Color)
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-muted block">Pengiriman</span>
                  <span className="font-bold text-pine">Gratis Ongkir (Seluruh Indonesia)</span>
                </div>
              </div>
              );
            })}
          </div>

          {/* Bantuan Pelanggan */}
          <div className="bg-ivory border border-pine/20 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="text-muted">
              Butuh bantuan terkait pesanan{" "}
              <strong className="font-mono text-pine">{order.order_code}</strong>?
            </span>
            <a
              href="https://instagram.com/kalapaperid"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-pine hover:underline underline-offset-4 shrink-0"
            >
              DM Instagram @kalapaperid
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
