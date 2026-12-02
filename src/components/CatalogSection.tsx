import React from "react";
import { ArrowRight } from "lucide-react";
import { NavButton } from "@/components/NavButton";
import { COVER_COLORS, formatIDR } from "@/lib/catalog";
import type { Product } from "@/types/database";

interface CatalogSectionProps {
  products: Product[];
}

export function CatalogSection({ products }: CatalogSectionProps) {
  return (
    <section id="katalog" className="py-16 sm:py-20 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-pine tracking-tight">
              Pilih paket photo zine
            </h2>
            <p className="text-sm sm:text-base text-muted">
              Harga sudah termasuk tata letak foto, cetak matte dua sisi, jilid jahit tangan, dan gratis ongkir ke seluruh Indonesia.
            </p>
          </div>
          <p className="text-xs font-mono text-muted shrink-0">
            Pre-Order 3–5 hari kerja
          </p>
        </div>

        {/* Product Cards Grid — 4 cards in 1 row on desktop */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((product) => {
            const isPopular = product.badge === "Paling Populer";
            const dimensionLabel =
              product.size === "A6" ? "10,5 × 14,8 cm" : "14,8 × 21 cm";

            return (
              <article
                key={product.slug}
                className={`paper-card paper-card-hover flex flex-col justify-between p-6 relative ${
                  isPopular ? "border-pine bg-offwhite ring-1 ring-pine/30" : ""
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-muted">
                      {product.size} · {product.page_count} halaman
                    </span>
                    {isPopular && (
                      <span className="font-semibold text-pine bg-turmeric/35 px-2 py-0.5 text-[11px]">
                        Favorit
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-serif text-xl font-semibold text-pine leading-snug">
                      {product.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-muted leading-relaxed mt-2">
                      {product.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-pine/15 space-y-1.5 text-xs text-charcoal/85">
                    <div className="flex items-center justify-between">
                      <span className="text-muted">Ukuran</span>
                      <span className="font-medium">{dimensionLabel}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted">Kapasitas</span>
                      <span className="font-medium">{product.photo_slot_count}</span>
                    </div>
                  </div>
                </div>

                {/* Price & CTA */}
                <div className="pt-6 mt-6 border-t border-pine/15 space-y-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-muted">Harga</span>
                    <span className="font-serif text-2xl font-bold text-pine">
                      {formatIDR(product.price_idr)}
                    </span>
                  </div>

                  <NavButton
                    href={`/order?size=${product.size}&pages=${product.page_count}`}
                    loadingLabel="Membuka form..."
                    className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm rounded-sm ${
                      isPopular ? "editorial-btn-primary" : "editorial-btn-secondary"
                    }`}
                  >
                    Pesan Paket Ini
                    <ArrowRight className="w-4 h-4" />
                  </NavButton>
                </div>
              </article>
            );
          })}
        </div>

        {/* Shared Specs & Cover Swatches */}
        <div className="mt-8 pt-6 border-t border-pine/15 flex flex-col lg:flex-row lg:items-center justify-between gap-5 text-xs text-muted">
          <p className="leading-relaxed">
            <strong className="font-semibold text-charcoal">Bahan standar semua paket:</strong>{" "}
            Cover Concorde / Linen 220 gsm · Isi kertas foto Matte 120 gsm · Jahit benang manual · Gratis ongkir.
          </p>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <span className="text-charcoal font-medium">Pilihan cover:</span>
            {COVER_COLORS.map((swatch) => (
              <span
                key={swatch.id}
                className="inline-flex items-center gap-1.5 text-charcoal/90"
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-pine/30 shrink-0"
                  style={{ backgroundColor: swatch.hex }}
                  aria-hidden="true"
                />
                {swatch.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
