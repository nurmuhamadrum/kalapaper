"use client";

import React from "react";
import { ArrowUpRight, Sparkles, Truck } from "lucide-react";
import { NavButton } from "@/components/NavButton";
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
        <span className="text-xs text-muted">Tersedia juga di:</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {MARKETPLACE_STORES.map((store) => (
            <a
              key={store.id}
              href={store.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleMarketplaceClick(store)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 bg-offwhite border text-xs font-semibold text-charcoal transition-colors ${store.badgeClass}`}
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${store.accentDotClass}`}
                aria-hidden="true"
              />
              <span>{store.name}</span>
              <ArrowUpRight className="w-3 h-3 text-muted" aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "footer") {
    return (
      <div className="pt-3 border-t border-ivory/15 space-y-2">
        <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-turmeric">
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
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-ivory/90 border border-ivory/25 hover:border-turmeric hover:text-turmeric transition-colors"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${store.accentDotClass}`}
                aria-hidden="true"
              />
              <span>{store.name}</span>
              <ArrowUpRight className="w-3 h-3 opacity-75" aria-hidden="true" />
            </a>
          ))}
        </div>
        <p className="text-[11px] text-ivory/65 leading-relaxed">
          Order langsung via website tetap <strong>gratis ongkir</strong> seluruh Indonesia.
        </p>
      </div>
    );
  }

  // variant === "banner": Strip khusus di bawah Katalog Produk
  return (
    <section
      aria-label="Pesan via Website atau Marketplace Resmi"
      className="pb-14 sm:pb-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="paper-card p-6 sm:p-8 space-y-6">
          {/* Top highlight: Gratis Ongkir khusus website */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-dashed border-pine/25">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 bg-turmeric/25 border border-pine/30 text-pine px-2.5 py-1 text-[11px] font-mono font-bold uppercase tracking-wider">
                <Truck className="w-3.5 h-3.5 shrink-0" />
                <span>Gratis Ongkir Khusus Order via Website</span>
              </div>
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-pine tracking-tight pt-0.5">
                Pesan langsung di sini, atau lewat marketplace favoritmu
              </h2>
              <p className="text-xs sm:text-sm text-muted leading-relaxed">
                Order langsung lewat website mendapatkan{" "}
                <strong className="text-pine">gratis ongkir ke seluruh Indonesia</strong> tanpa
                minimal belanja + pratinjau cover interaktif. Lebih nyaman pakai akun marketplace?
                Kunjungi toko resmi kami di bawah (ongkir mengikuti ketentuan marketplace).
              </p>
            </div>

            <div className="shrink-0">
              <NavButton
                href="/order"
                trackSource="bottom_cta"
                loadingLabel="Membuka form..."
                className="editorial-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm rounded-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Order via Website (Gratis Ongkir)
              </NavButton>
            </div>
          </div>

          {/* 3 Marketplace Entrypoint Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {MARKETPLACE_STORES.map((store) => (
              <a
                key={store.id}
                href={store.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleMarketplaceClick(store)}
                className={`group flex items-center justify-between gap-3 p-4 bg-ivory border transition-colors ${store.badgeClass}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-3 h-3 rounded-full shrink-0 ${store.accentDotClass}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="font-serif text-base font-bold text-pine leading-tight truncate">
                      {store.name}
                    </p>
                    <p className="text-[11px] text-muted truncate mt-0.5">
                      {store.tagline}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-pine group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0">
                  Buka
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>

          <p className="text-[11px] text-muted text-center sm:text-left">
            Pesan lewat marketplace tetap mudah — setelah checkout, kirimkan foto kenanganmu via
            chat toko atau link Google Drive dan tim bengkel kami siap menata layout-nya.
          </p>
        </div>
      </div>
    </section>
  );
}
