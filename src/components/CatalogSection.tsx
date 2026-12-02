import React from "react";
import { ArrowRight, BookOpen, Images, Layers, Sparkles } from "lucide-react";
import { NavButton } from "@/components/NavButton";
import { COVER_COLORS, formatIDR } from "@/lib/catalog";
import type { Product } from "@/types/database";

interface CatalogSectionProps {
  products: Product[];
}

export function CatalogSection({ products }: CatalogSectionProps) {
  return (
    <section id="katalog" className="py-20 sm:py-24 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-pine bg-turmeric/25 border border-pine/40 px-3 py-1">
              <BookOpen className="w-3.5 h-3.5" />
              Katalog Edisi Zine
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-pine tracking-tight">
              Pilih Format Buku Saku untuk Ceritamu
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Setiap paket sudah termasuk kurasi tata letak sesuai template pilihan, cetak dua sisi
              berkualitas tinggi, serta jilid jahit benang tangan yang bisa dibuka rata.
            </p>
          </div>
          <p className="text-xs font-mono uppercase tracking-wider text-pine/80 border-l-2 border-turmeric pl-3">
            Gratis Ongkir Seluruh Indonesia
            <br />
            Pre-Order 3–5 Hari Kerja • Sudah Termasuk Jasa Layout
          </p>
        </div>

        {/* Product Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((product) => {
            const isPopular = product.badge === "Paling Populer";
            const dimensionLabel =
              product.size === "A6"
                ? "10,5 × 14,8 cm (Saku)"
                : "14,8 × 21 cm (Editorial)";

            return (
              <article
                key={product.slug}
                className={`paper-card paper-card-hover flex flex-col justify-between p-5 sm:p-6 relative ${
                  isPopular ? "ring-2 ring-turmeric ring-offset-2 ring-offset-ivory" : ""
                }`}
              >
                <div>
                  {/* Badge */}
                  {product.badge && (
                    <div
                      className={`inline-flex items-center gap-1.5 self-start text-[11px] font-bold uppercase tracking-[0.16em] px-2.5 py-1 border border-pine mb-4 ${
                        isPopular
                          ? "bg-turmeric text-pine"
                          : "bg-ivory text-pine"
                      }`}
                    >
                      {isPopular && <Sparkles className="w-3 h-3" />}
                      {product.badge}
                    </div>
                  )}

                  <div className="space-y-3">
                    <span className="block font-mono text-xs font-bold uppercase tracking-widest text-pine/70">
                      Format {product.size} • {product.page_count} Hal
                    </span>

                    <h3 className="font-serif text-xl font-bold text-pine leading-snug">
                      {product.name}
                    </h3>

                    <p className="text-xs sm:text-sm text-muted leading-relaxed">
                      {product.description}
                    </p>

                    {/* Compact Differentiator Specs */}
                    <div className="pt-3 mt-3 border-t border-dashed border-pine/25 grid grid-cols-1 gap-2 text-xs">
                      <div className="flex items-center justify-between gap-2 bg-ivory/80 border border-pine/20 px-3 py-2">
                        <span className="text-muted flex items-center gap-1.5 shrink-0">
                          <Layers className="w-3.5 h-3.5 text-pine" />
                          Dimensi
                        </span>
                        <span className="font-semibold text-charcoal text-right">
                          {dimensionLabel}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 bg-ivory/80 border border-pine/20 px-3 py-2">
                        <span className="text-muted flex items-center gap-1.5 shrink-0">
                          <Images className="w-3.5 h-3.5 text-pine" />
                          Foto
                        </span>
                        <span className="font-semibold text-charcoal text-right">
                          {product.photo_slot_count}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Price & CTA */}
                <div className="pt-5 mt-5 border-t-[1.5px] border-pine/20 space-y-3.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[11px] uppercase tracking-wider font-semibold text-muted">
                      Mulai dari
                    </span>
                    <span className="font-serif text-xl xl:text-2xl font-extrabold text-pine">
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
                    Pilih Paket Ini
                    <ArrowRight className="w-4 h-4" />
                  </NavButton>
                </div>
              </article>
            );
          })}
        </div>

        {/* Shared Specs & Tactile Cover Swatches Strip */}
        <div className="mt-10 paper-card-subtle p-6 sm:p-7 space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pb-6 border-b border-dashed border-pine/25 text-xs">
            <div className="space-y-1">
              <p className="font-mono uppercase tracking-wider text-muted text-[10px]">
                Kertas Cover
              </p>
              <p className="font-semibold text-pine">Concorde / Linen 220 gsm</p>
            </div>
            <div className="space-y-1">
              <p className="font-mono uppercase tracking-wider text-muted text-[10px]">
                Kertas Isi
              </p>
              <p className="font-semibold text-pine">Matte Double Side 120 gsm</p>
            </div>
            <div className="space-y-1">
              <p className="font-mono uppercase tracking-wider text-muted text-[10px]">
                Teknik Jilid
              </p>
              <p className="font-semibold text-pine">Jahit Benang Manual</p>
            </div>
            <div className="space-y-1">
              <p className="font-mono uppercase tracking-wider text-muted text-[10px]">
                Layanan Termasuk
              </p>
              <p className="font-semibold text-pine">Jasa Layout &amp; Gratis Ongkir</p>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-pine">
                Pilihan Warna Cover Bertekstur (Concorde / Linen 220 gsm)
              </p>
              <p className="text-sm text-muted">
                Semua paket bebas memilih 1 dari 4 warna kertas cover bertekstur dengan benang jahit serasi.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {COVER_COLORS.map((swatch) => (
                <div
                  key={swatch.id}
                  className="flex items-center gap-2.5 bg-ivory border border-pine/30 px-3 py-2"
                >
                  <span
                    className="w-6 h-6 shrink-0 border border-pine/60 shadow-[1.5px_1.5px_0px_0px_#1E4D36]"
                    style={{ backgroundColor: swatch.hex }}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-charcoal leading-tight">
                    {swatch.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
