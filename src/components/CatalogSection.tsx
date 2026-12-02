"use client";

import React, { useState } from "react";
import { BookOpen, Eye, Layers, X } from "lucide-react";
import { BlurImage } from "@/components/BlurImage";
import { NavButton } from "@/components/NavButton";
import { COVER_COLORS, formatIDR } from "@/lib/catalog";
import type { CoverColorId, Product } from "@/types/database";

interface CatalogSectionProps {
  products: Product[];
}

const DEFAULT_CARD_COLORS: CoverColorId[] = [
  "kuning",
  "biru",
  "hijau",
  "merah_muda",
];

function getCatalogBookImage(
  pageCount: number,
  color: CoverColorId
): string {
  const thickness = pageCount >= 32 ? 32 : 24;
  return `/images/catalog/zine-${thickness}-${color}.jpg`;
}

function CatalogProductCard({
  product,
  index,
}: {
  product: Product;
  index: number;
}) {
  const [selectedColor, setSelectedColor] = useState<CoverColorId>(
    DEFAULT_CARD_COLORS[index % DEFAULT_CARD_COLORS.length]
  );
  const [isDescOpen, setIsDescOpen] = useState(false);

  const isPopular = product.badge === "Paling Populer";
  const isCompactA6 = product.size === "A6";
  const dimensionShort = isCompactA6 ? "10,5×14,8 cm" : "14,8×21 cm";
  const orderHref = `/order?size=${product.size}&pages=${product.page_count}&color=${selectedColor}`;
  const selectedColorObj =
    COVER_COLORS.find((c) => c.id === selectedColor) ?? COVER_COLORS[0];
  const bookImageSrc = getCatalogBookImage(product.page_count, selectedColor);

  return (
    <article className="flex flex-col">
      {/* Square Studio Visual Stage */}
      <div className="group relative aspect-square w-full rounded-2xl overflow-hidden bg-[#FAF8F3] border border-pine/15">
        {/* Scaled Book Photograph: A6 visibly more compact than A5 */}
        <div
          className={`w-full h-full flex items-center justify-center transition-transform duration-500 lg:group-hover:scale-[1.04] ${
            isCompactA6 ? "p-9 sm:p-10" : "p-1.5 sm:p-2"
          }`}
        >
          <div className="relative w-full h-full">
            <BlurImage
              src={bookImageSrc}
              alt={`${product.name} warna cover ${selectedColorObj.name} (${dimensionShort})`}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-contain"
            />
          </div>
        </div>

        {/* Top-left Size & Popular Pill */}
        <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
          {isPopular ? (
            <span className="rounded-full bg-charcoal/80 backdrop-blur-xs text-ivory px-3 py-1 text-[11px] font-medium tracking-wide">
              Favorit · {product.size}
            </span>
          ) : (
            <span className="rounded-full bg-offwhite/90 text-pine border border-pine/15 px-2.5 py-0.5 text-[11px] font-mono font-semibold">
              {product.size}
            </span>
          )}
        </div>

        {/* Top-right Quick-View / Description Toggle (essential for Mobile without hover) */}
        <button
          type="button"
          onClick={() => setIsDescOpen((prev) => !prev)}
          aria-expanded={isDescOpen}
          aria-label={
            isDescOpen
              ? `Tutup deskripsi ${product.name}`
              : `Lihat deskripsi ${product.name}`
          }
          title={isDescOpen ? "Tutup deskripsi" : "Lihat deskripsi"}
          className="absolute top-3 right-3 z-30 inline-flex items-center justify-center gap-1.5 h-9 px-3 lg:px-0 lg:w-9 rounded-full bg-offwhite/95 hover:bg-offwhite text-pine border border-pine/15 shadow-sm transition-colors cursor-pointer"
        >
          {isDescOpen ? (
            <>
              <X className="w-4 h-4" />
              <span className="lg:hidden text-[11px] font-semibold">Tutup</span>
            </>
          ) : (
            <>
              <Eye className="w-4 h-4" />
              <span className="lg:hidden text-[11px] font-semibold">Detail</span>
            </>
          )}
        </button>

        {/* Description Overlay: Desktop on Hover, Mobile on Tap */}
        <div
          className={`absolute inset-0 z-10 flex flex-col items-center justify-center p-5 pb-16 text-center bg-pine/82 backdrop-blur-[2px] text-ivory transition-opacity duration-300 ${
            isDescOpen
              ? "opacity-100 pointer-events-auto"
              : "opacity-0 pointer-events-none lg:group-hover:opacity-100 lg:group-hover:pointer-events-auto"
          }`}
        >
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-turmeric mb-2">
            {product.size} ({dimensionShort}) · {product.page_count} Hal
          </p>
          <p className="text-xs sm:text-sm leading-relaxed text-ivory/95 max-w-[24ch]">
            {product.description}
          </p>
          <p className="text-[11px] text-ivory/75 mt-3">
            {product.photo_slot_count} · Cover {selectedColorObj.name}
          </p>
        </div>

        {/* Bottom-centered Pill CTA: Always visible on mobile, revealed on hover on desktop */}
        <div
          className={`absolute inset-x-4 bottom-4 z-20 flex justify-center transition-all duration-300 ${
            isDescOpen
              ? "opacity-100 translate-y-0"
              : "opacity-100 translate-y-0 lg:opacity-0 lg:translate-y-2 lg:group-hover:opacity-100 lg:group-hover:translate-y-0"
          }`}
        >
          <NavButton
            href={orderHref}
            loadingLabel="Membuka..."
            className="inline-flex items-center justify-center gap-2 rounded-full bg-pine/92 hover:bg-pine-dark text-ivory px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] shadow-md backdrop-blur-xs transition-colors"
          >
            Pilih Paket
          </NavButton>
        </div>
      </div>

      {/* Centered Product Title, Price & Swatches */}
      <div className="pt-4 text-center space-y-1.5">
        <h3 className="text-sm sm:text-[15px] font-semibold uppercase tracking-[0.06em] text-charcoal leading-snug">
          <NavButton
            href={orderHref}
            loadingLabel="Membuka..."
            className="inline-flex items-center justify-center gap-1.5 hover:text-pine transition-colors"
          >
            {product.name}
          </NavButton>
        </h3>

        <p className="text-sm text-muted font-medium">
          {formatIDR(product.price_idr)}
        </p>

        {/* Interactive Cover Color Swatches */}
        <div
          className="flex items-center justify-center gap-2 pt-1.5"
          role="radiogroup"
          aria-label={`Pilih warna cover untuk ${product.name}`}
        >
          {COVER_COLORS.map((swatch) => {
            const active = selectedColor === swatch.id;
            return (
              <button
                key={swatch.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setSelectedColor(swatch.id);
                  setIsDescOpen(false);
                }}
                title={`Cover ${swatch.name}`}
                aria-label={`Cover ${swatch.name}`}
                className={`w-4 h-4 rounded-[4px] border transition-transform cursor-pointer ${
                  active
                    ? "border-pine ring-1 ring-pine ring-offset-2 ring-offset-ivory scale-110"
                    : "border-pine/25 hover:scale-105"
                }`}
                style={{ backgroundColor: swatch.hex }}
              />
            );
          })}
        </div>
      </div>

      {/* Compact Bottom Spec Strip */}
      <div className="mt-4 rounded-xl border border-pine/15 bg-offwhite/85 px-3 py-2.5 grid grid-cols-2 divide-x divide-pine/15 text-left">
        <div className="flex items-center gap-2 pr-2.5 min-w-0">
          <Layers className="w-3.5 h-3.5 text-muted shrink-0" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-charcoal leading-tight truncate">
              Ukuran {product.size}
            </p>
            <p className="text-[10px] text-muted leading-tight truncate mt-0.5">
              {dimensionShort}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 pl-2.5 min-w-0">
          <BookOpen className="w-3.5 h-3.5 text-muted shrink-0" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-charcoal leading-tight truncate">
              {product.page_count} Halaman
            </p>
            <p className="text-[10px] text-muted leading-tight truncate mt-0.5">
              {product.photo_slot_count}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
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
              Pilih warna cover untuk melihat pratinjau langsung, lalu arahkan kursor (atau ketuk Detail di ponsel) untuk ringkasan paket.
            </p>
          </div>
          <p className="text-xs font-mono text-muted shrink-0">
            Gratis ongkir · Pre-Order 3–5 hari kerja
          </p>
        </div>

        {/* 4-Column Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
          {products.map((product, index) => (
            <CatalogProductCard
              key={product.slug}
              product={product}
              index={index}
            />
          ))}
        </div>

        {/* Shared Material Note */}
        <p className="mt-8 pt-6 border-t border-pine/15 text-xs text-muted text-center">
          Semua paket memakai cover kertas bertekstur Concorde / Linen 220 gsm, isi kertas foto Matte dua sisi 120 gsm, jilid jahit benang manual, serta sudah termasuk jasa layout dan gratis ongkir seluruh Indonesia.
        </p>
      </div>
    </section>
  );
}
