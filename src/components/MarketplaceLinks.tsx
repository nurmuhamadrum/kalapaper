"use client";

import React from "react";
import { ArrowRight, ChevronRight, Truck } from "lucide-react";
import { NavButton } from "@/components/NavButton";
import { MascotFigure } from "@/components/motion/MascotFigure";
import { sendAnalyticsEvent } from "@/lib/analytics";
import { MARKETPLACE_STORES, type MarketplaceStoreLink } from "@/lib/site";

interface MarketplaceLinksProps {
  variant: "hero" | "banner" | "footer";
}

function handleMarketplaceClick(store: MarketplaceStoreLink) {
  sendAnalyticsEvent({
    event_type: "order_cta_click",
    source: store.analyticsSource,
  });
}

export function MarketplaceLinks({ variant }: MarketplaceLinksProps) {
  if (variant === "hero") {
    return (
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <span className="text-xs font-medium text-ink/70">Tersedia juga di:</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {MARKETPLACE_STORES.map((store) => (
            <a
              key={store.id}
              href={store.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleMarketplaceClick(store)}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-canvas border border-hairline hover:border-ink text-xs font-semibold text-ink transition-colors"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${store.accentDotClass}`}
                aria-hidden="true"
              />
              <span>{store.name}</span>
              <ChevronRight className="w-3 h-3 text-muted" aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "footer") {
    return (
      <div className="pt-4 mt-2 border-t border-hairline space-y-2.5">
        <p className="text-xs font-semibold text-ink">
          Marketplace Resmi
        </p>
        <div className="flex flex-wrap gap-2">
          {MARKETPLACE_STORES.map((store) => (
            <a
              key={store.id}
              href={store.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleMarketplaceClick(store)}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-surface-soft hover:bg-canvas-mint border border-hairline hover:border-ink text-xs font-semibold text-ink transition-colors"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${store.accentDotClass}`}
                aria-hidden="true"
              />
              <span>{store.name}</span>
              <ChevronRight className="w-3 h-3 text-muted" aria-hidden="true" />
            </a>
          ))}
        </div>
        <p className="text-[11px] text-muted leading-relaxed">
          Order langsung via website tetap <strong className="text-ink">gratis ongkir</strong> seluruh Indonesia.
        </p>
      </div>
    );
  }

  // variant === "banner": Jobright rounded container on white canvas
  return (
    <section
      aria-label="Pesan via Website atau Marketplace Resmi"
      className="bg-canvas pb-20 sm:pb-24"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-surface-soft border border-hairline rounded-[28px] p-6 sm:p-10 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-hairline">
            <div className="flex flex-col sm:flex-row items-center sm:items-start lg:items-center gap-5 max-w-3xl">
              <MascotFigure
                src="/images/mascot/mascot-delivery-box.png"
                alt="Maskot Kalapaper memeluk paket amplop kraft gratis ongkir"
                width={525}
                height={720}
                variant="float"
                sizes="(max-width: 640px) 120px, 144px"
                className="w-[120px] sm:w-[132px] lg:w-[144px] shrink-0"
              />
              <div className="space-y-2.5 text-center sm:text-left">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary text-on-primary border border-ink/30 px-3 py-1 text-xs font-semibold">
                  <Truck className="w-3.5 h-3.5 shrink-0" />
                  <span>Gratis Ongkir Khusus Order via Website</span>
                </span>
                <h2 className="font-display text-[28px] sm:text-[34px] font-bold text-ink leading-[1.15]">
                  Pesan langsung di sini, atau lewat marketplace favoritmu
                </h2>
                <p className="text-sm text-muted leading-relaxed">
                  Order langsung lewat website mendapatkan{" "}
                  <strong className="text-ink font-semibold">gratis ongkir ke seluruh Indonesia</strong>{" "}
                  tanpa minimal belanja + pratinjau cover interaktif. Lebih nyaman pakai akun marketplace?
                  Kunjungi toko resmi kami di bawah (ongkir mengikuti ketentuan marketplace).
                </p>
              </div>
            </div>

            <div className="shrink-0 flex justify-center lg:justify-end">
              <NavButton
                href="/order"
                trackSource="bottom_cta"
                loadingLabel="Membuka form..."
                className="editorial-btn-primary inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm"
              >
                <span>Order via Website (Gratis Ongkir)</span>
                <ArrowRight className="w-4 h-4" />
              </NavButton>
            </div>
          </div>

          {/* 3 Rounded Jobright Marketplace Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {MARKETPLACE_STORES.map((store) => (
              <a
                key={store.id}
                href={store.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleMarketplaceClick(store)}
                className="group bg-canvas rounded-[20px] p-5 sm:p-6 flex items-center justify-between gap-3 border border-hairline hover:border-ink transition-all shadow-[0_6px_20px_rgba(0,0,0,0.03)]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${store.accentDotClass}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="font-display text-[20px] font-bold text-ink leading-tight truncate">
                      {store.name}
                    </p>
                    <p className="text-xs text-muted truncate mt-0.5">
                      {store.tagline}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-ink bg-surface-soft group-hover:bg-primary group-hover:text-on-primary group-hover:border-ink/40 border border-hairline rounded-full px-3 py-1.5 transition-colors shrink-0">
                  Buka
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>

          <p className="text-xs text-muted">
            Pesan lewat marketplace tetap mudah — setelah checkout, kirimkan foto kenanganmu via
            chat toko atau link Google Drive dan tim bengkel kami siap menata layout-nya.
          </p>
        </div>
      </div>
    </section>
  );
}
