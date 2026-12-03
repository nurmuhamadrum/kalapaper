"use client";

import React, { useRef, useState } from "react";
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
  size: Product["size"],
  pageCount: number,
  color: CoverColorId,
  viewMode: "cover" | "open"
): string {
  const prefix = size === "A6" ? "zine-a6" : "zine";
  if (viewMode === "open") {
    return `/images/catalog/${prefix}-open-${color}.jpg`;
  }
  const thickness = pageCount >= 32 ? 32 : 24;
  return `/images/catalog/${prefix}-${thickness}-${color}-v2.jpg`;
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
  const [viewMode, setViewMode] = useState<"cover" | "open">("cover");
  const [isDescOpen, setIsDescOpen] = useState(false);

  const isPopular = product.badge === "Paling Populer";
  const isCompactA6 = product.size === "A6";
  const dimensionShort = isCompactA6 ? "10,5×14,8 cm" : "14,8×21 cm";
  const orderHref = `/order?size=${product.size}&pages=${product.page_count}&color=${selectedColor}`;
  const selectedColorObj =
    COVER_COLORS.find((c) => c.id === selectedColor) ?? COVER_COLORS[0];
  const bookImageSrc = getCatalogBookImage(
    product.size,
    product.page_count,
    selectedColor,
    viewMode
  );

  return (
    <article className="flex flex-col w-[82vw] max-w-[320px] shrink-0 snap-center sm:w-auto sm:max-w-none sm:shrink">
      {/* Square Studio Visual Stage (full-bleed edge-to-edge for both A6 and A5) */}
      <div className="group relative aspect-square w-full rounded-2xl overflow-hidden bg-[#FAF8F3] border border-pine/15">
        <BlurImage
          src={bookImageSrc}
          alt={`${product.name} ${viewMode === "open" ? "tampilan halaman terbuka" : "cover depan"} warna ${selectedColorObj.name} (${dimensionShort})`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-500 lg:group-hover:scale-[1.04]"
        />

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

        {/* Top-right Quick-View / Description Toggle (mobile/tablet only, hidden on desktop hover) */}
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
          className="lg:hidden absolute top-3 right-3 z-30 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-full bg-offwhite/95 hover:bg-offwhite text-pine border border-pine/15 shadow-sm transition-colors cursor-pointer"
        >
          {isDescOpen ? (
            <>
              <X className="w-4 h-4" />
              <span className="text-[11px] font-semibold">Tutup</span>
            </>
          ) : (
            <>
              <Eye className="w-4 h-4" />
              <span className="text-[11px] font-semibold">Detail</span>
            </>
          )}
        </button>

        {/* Description Overlay: Desktop on Hover, Mobile on Tap */}
        <div
          className={`absolute inset-0 z-10 flex flex-col items-center justify-center p-5 pb-20 text-center bg-pine/85 backdrop-blur-[2px] text-ivory transition-opacity duration-300 ${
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
          className={`absolute inset-x-4 bottom-5 z-20 flex justify-center transition-all duration-300 ${
            isDescOpen
              ? "opacity-100 translate-y-0"
              : "opacity-100 translate-y-0 lg:opacity-0 lg:translate-y-2 lg:group-hover:opacity-100 lg:group-hover:translate-y-0"
          }`}
        >
          <NavButton
            href={orderHref}
            loadingLabel="Membuka..."
            className="inline-flex items-center justify-center gap-2 rounded-full bg-turmeric hover:bg-ivory text-pine px-6 py-2.5 text-xs font-bold uppercase tracking-[0.14em] shadow-md transition-colors"
          >
            Pilih Paket
          </NavButton>
        </div>
      </div>

      {/* Cover / Dibuka Switcher Pill (cleanly spaced below image, outside hover group) */}
      <div className="flex justify-center mt-3 relative z-20">
        <div
          className="inline-flex items-center rounded-full bg-offwhite border border-pine/20 p-0.5 shadow-xs text-[11px] font-medium"
          role="tablist"
          aria-label={`Tampilan foto ${product.name}`}
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "cover"}
            onClick={() => {
              setViewMode("cover");
              setIsDescOpen(false);
            }}
            className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
              viewMode === "cover"
                ? "bg-pine text-ivory"
                : "text-muted hover:text-pine"
            }`}
          >
            Cover
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "open"}
            onClick={() => {
              setViewMode("open");
              setIsDescOpen(false);
            }}
            className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
              viewMode === "open"
                ? "bg-pine text-ivory"
                : "text-muted hover:text-pine"
            }`}
          >
            Dibuka
          </button>
        </div>
      </div>

      {/* Centered Product Title, Price & Swatches */}
      <div className="pt-3 text-center space-y-1.5">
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
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const handleSliderScroll = () => {
    const el = sliderRef.current;
    if (!el || products.length <= 1) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) return;
    const ratio = el.scrollLeft / maxScroll;
    const nextIdx = Math.round(ratio * (products.length - 1));
    setActiveSlide(Math.max(0, Math.min(products.length - 1, nextIdx)));
  };

  const scrollToSlide = (index: number) => {
    const el = sliderRef.current;
    if (!el) return;
    const card = el.children[index] as HTMLElement | undefined;
    if (!card) return;
    card.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    setActiveSlide(index);
  };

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
            Gratis ongkir · Pre-Order 2–3 hari kerja
          </p>
        </div>

        {/* Mobile Horizontal Snap-Slider / Tablet 2x2 / Desktop 4-Column Grid */}
        <div
          ref={sliderRef}
          onScroll={handleSliderScroll}
          className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-7 overflow-x-auto sm:overflow-visible snap-x snap-mandatory sm:snap-none pb-2 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {products.map((product, index) => (
            <CatalogProductCard
              key={product.slug}
              product={product}
              index={index}
            />
          ))}
        </div>

        {/* Mobile Slide Dots & Hint */}
        {products.length > 1 && (
          <div className="sm:hidden mt-4 flex flex-col items-center gap-2">
            <div className="flex items-center gap-2" role="tablist" aria-label="Pilih slide produk">
              {products.map((product, idx) => (
                <button
                  key={product.slug}
                  type="button"
                  role="tab"
                  aria-selected={activeSlide === idx}
                  aria-label={`Lihat ${product.name}`}
                  onClick={() => scrollToSlide(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    activeSlide === idx ? "w-6 bg-pine" : "w-2 bg-pine/25"
                  }`}
                />
              ))}
            </div>
            <p className="text-[11px] font-mono text-muted">
              Geser untuk lihat paket lain ({activeSlide + 1}/{products.length})
            </p>
          </div>
        )}

        {/* Shared Material Note */}
        <p className="mt-8 pt-6 border-t border-pine/15 text-xs text-muted text-center">
          Semua paket memakai cover kertas bertekstur Concorde / Linen 220 gsm, isi kertas foto Matte dua sisi 120 gsm, jilid jahit benang manual, serta sudah termasuk jasa layout dan gratis ongkir seluruh Indonesia.
        </p>
      </div>
    </section>
  );
}
