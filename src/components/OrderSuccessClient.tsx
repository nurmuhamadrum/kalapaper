"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  RefreshCw,
  Search,
  ExternalLink,
} from "lucide-react";
import {
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  formatIDR,
  getBindingTypeMeta,
  getCoverColorMeta,
  getCoverImageStyleMeta,
  getHardwareColorMeta,
  getLayoutThemeMeta,
  normalizeBindingType,
} from "@/lib/catalog";
import { saveRecentOrder } from "@/lib/recent-orders";
import type { OrderTrackingPayload } from "@/types/database";

export function OrderSuccessClient() {
  const searchParams = useSearchParams();
  const orderCode =
    searchParams.get("order_id") || searchParams.get("order_code") || "";

  const [order, setOrder] = useState<OrderTrackingPayload | null>(null);
  const [loading, setLoading] = useState(Boolean(orderCode));
  const [copied, setCopied] = useState(false);

  const fetchOrder = useCallback(async () => {
    if (!orderCode) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders/track?code=${encodeURIComponent(orderCode)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        setOrder(data.order ?? null);
      }
    } catch {
      // Tetap tampilkan kode pesanan meski belum tersambung DB
    } finally {
      setLoading(false);
    }
  }, [orderCode]);

  useEffect(() => {
    if (!orderCode) return;
    let active = true;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const loadAndRetryIfPending = async (attempt = 0) => {
      try {
        const res = await fetch(
          `/api/orders/track?code=${encodeURIComponent(orderCode)}`,
          { cache: "no-store" }
        );
        if (active && res.ok) {
          const data = await res.json();
          const fetchedOrder = (data.order ?? null) as OrderTrackingPayload | null;
          setOrder(fetchedOrder);
          saveRecentOrder({
            code: orderCode,
            coverTitle: fetchedOrder?.items[0]?.cover_title,
          });

          // Jika baru kembali dari DOKU dan status masih pending_payment,
          // lakukan sinkronisasi ulang otomatis maksimal 2 kali (jeda 2.5 detik)
          if (fetchedOrder?.payment_status === "pending_payment" && attempt < 2) {
            retryTimer = setTimeout(() => {
              if (active) void loadAndRetryIfPending(attempt + 1);
            }, 2500);
          }
        }
      } catch {
        // Tetap tampilkan kode pesanan meski belum tersambung DB
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadAndRetryIfPending(0);

    return () => {
      active = false;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [orderCode]);

  const copyCode = async () => {
    if (!orderCode) return;
    try {
      await navigator.clipboard.writeText(orderCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const isPaid = order?.payment_status === "paid";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="paper-card p-7 sm:p-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div
            className={`w-14 h-14 border border-ink flex items-center justify-center shrink-0 rounded-full ${
              isPaid ? "bg-primary text-on-primary" : "bg-canvas-mint text-ink"
            }`}
          >
            {isPaid ? (
              <CheckCircle2 className="w-7 h-7" />
            ) : (
              <Clock className="w-7 h-7" />
            )}
          </div>
          <div className="space-y-1">
            <p className="text-xs font-mono uppercase tracking-[0.2em] font-bold text-pine">
              {isPaid
                ? "Pembayaran Terverifikasi • DOKU"
                : "Konfirmasi Pesanan Kalapaper"}
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-pine">
              {isPaid
                ? "Terima Kasih! Zine Kamu Masuk Antrean Cetak"
                : "Pesanan Diterima, Menunggu Konfirmasi Pembayaran"}
            </h1>
          </div>
        </div>

        <p className="text-sm text-charcoal/85 leading-relaxed">
          {isPaid
            ? "Pembayaran Anda melalui DOKU telah kami terima. Tim bengkel Kalapaper segera menata layout foto Anda dan memulai proses cetak serta jahit benang manual (PO 2–3 hari kerja)."
            : "Jika Anda baru saja menyelesaikan pembayaran di DOKU, status pembayaran akan diperbarui secara otomatis dalam beberapa detik. Simpan kode pesanan di bawah ini untuk memantau progres pengerjaan."}
        </p>

        {/* Order Code Card */}
        <div className="bg-ivory border border-pine/25 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Kode Pesanan Anda
            </p>
            <p className="font-mono text-2xl sm:text-3xl font-extrabold text-pine tracking-wider mt-0.5">
              {orderCode || "KLP-—"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {orderCode && (
              <button
                type="button"
                onClick={copyCode}
                className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs rounded-sm"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Tersalin" : "Salin"}
              </button>
            )}
            {orderCode && (
              <button
                type="button"
                onClick={fetchOrder}
                disabled={loading}
                className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs rounded-sm disabled:opacity-60"
                title="Perbarui status pembayaran"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                Cek Ulang
              </button>
            )}
          </div>
        </div>

        {/* Live Order Details if fetched */}
        {order && (
          <div className="border border-pine/30 bg-offwhite p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-dashed border-pine/25">
              <span className="text-xs font-bold uppercase tracking-wider text-pine">
                Status Saat Ini
              </span>
              <div className="flex flex-wrap gap-2">
                <span
                  className={`text-[11px] font-bold px-2.5 py-1 border ${
                    PAYMENT_STATUS_META[order.payment_status].badgeClass
                  }`}
                >
                  {PAYMENT_STATUS_META[order.payment_status].label}
                </span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-1 border ${
                    ORDER_STATUS_META[order.order_status].badgeClass
                  }`}
                >
                  {ORDER_STATUS_META[order.order_status].label}
                </span>
              </div>
            </div>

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
              <dl key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <dt className="text-muted">Produk</dt>
                  <dd className="font-bold text-pine">
                    {item.product_name} × {item.quantity}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Jenis Jilid</dt>
                  <dd className="font-semibold text-charcoal">
                    {bindingMeta.shortLabel}
                    {hardwareMeta ? ` • Baut ${hardwareMeta.name}` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">
                    {isRefillPack ? "Label Referensi" : "Judul Cover"}
                  </dt>
                  <dd className="font-semibold text-charcoal">&ldquo;{item.cover_title}&rdquo;</dd>
                </div>
                <div>
                  <dt className="text-muted">Cover &amp; Tema</dt>
                  <dd className="font-medium text-charcoal">
                    {isRefillPack
                      ? "Tanpa Cover (Refill)"
                      : `${getCoverColorMeta(item.cover_color).name} (${getCoverImageStyleMeta(item.cover_image_style).shortLabel})`}{" "}
                    • {getLayoutThemeMeta(item.layout_theme).name}
                  </dd>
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
                <div className="sm:col-span-2">
                  <dt className="text-muted">Total Pembayaran</dt>
                  <dd className="font-serif text-base font-bold text-pine">
                    {formatIDR(order.total_amount)}{" "}
                    <span className="font-sans text-[11px] font-semibold text-muted">
                      • Gratis Ongkir
                    </span>
                  </dd>
                </div>
              </dl>
              );
            })}

            {order.payment_status === "pending_payment" && order.payment_url && (
              <div className="pt-2">
                <a
                  href={order.payment_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="editorial-btn-primary w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-xs rounded-sm"
                >
                  Selesaikan Pembayaran di DOKU
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            href={orderCode ? `/track?code=${encodeURIComponent(orderCode)}` : "/track"}
            className="editorial-btn-primary flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm rounded-sm"
          >
            <Search className="w-4 h-4" />
            Lacak Progres Pesanan
          </Link>
          <Link
            href="/"
            className="editorial-btn-secondary inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm rounded-sm"
          >
            Kembali ke Beranda
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
