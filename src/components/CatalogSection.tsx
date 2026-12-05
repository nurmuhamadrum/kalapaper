"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Eye, Layers, Search, X } from "lucide-react";
import { BlurImage } from "@/components/BlurImage";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { NavButton } from "@/components/NavButton";
import {
  BUILT_IN_COVER_COLOR_IDS,
  formatIDR,
  getProductCategoryLabel,
  isProductEffectivelyOutOfStock,
  resolveProductColors,
  resolveProductKind,
} from "@/lib/catalog";
import type { CoverColorId, Product } from "@/types/database";

interface CatalogSectionProps {
  products: Product[];
  title?: string;
  subtitle?: string;
  showAllLink?: boolean;
  enableSearch?: boolean;
}

const DEFAULT_CARD_COLORS: CoverColorId[] = [
  "kuning",
  "biru",
  "hijau",
  "merah_muda",
];

function getCatalogBookImage(
  size: string,
  pageCount: number,
  color: CoverColorId,
  viewMode: "cover" | "open" | "full"
): string {
  const prefix = size === "A6" ? "zine-a6" : "zine";
  if (viewMode === "full") {
    return `/images/catalog/${prefix}-cover-full.jpg`;
  }
  const safeColor = BUILT_IN_COVER_COLOR_IDS.has(color) ? color : "kuning";
  if (viewMode === "open") {
    return `/images/catalog/${prefix}-open-${safeColor}.jpg`;
  }
  const thickness = pageCount >= 32 ? 32 : 24;
  return `/images/catalog/${prefix}-${thickness}-${safeColor}-v2.jpg`;
}

function getDimensionShort(product: Product): string {
  if (product.dimensions_label?.trim()) return product.dimensions_label.trim();
  if (product.size === "A6") return "10,5×14,8 cm";
  if (product.size === "A5") return "14,8×21 cm";
  return product.size;
}

function CatalogProductCard({
  product,
  index,
  onNotifyOutOfStock,
}: {
  product: Product;
  index: number;
  onNotifyOutOfStock: (info: { productName: string; colorName?: string }) => void;
}) {
  const productColors = useMemo(() => resolveProductColors(product), [product]);
  const isOutOfStock = useMemo(
    () => isProductEffectivelyOutOfStock(product),
    [product]
  );

  const [selectedColor, setSelectedColor] = useState<CoverColorId>(() => {
    const preferred = DEFAULT_CARD_COLORS[index % DEFAULT_CARD_COLORS.length];
    const matchedPreferred = productColors.find(
      (c) => c.id === preferred && c.in_stock !== false
    );
    if (matchedPreferred) return matchedPreferred.id;
    const firstAvailable = productColors.find((c) => c.in_stock !== false);
    return firstAvailable?.id ?? productColors[0]?.id ?? "kuning";
  });
  const [viewMode, setViewMode] = useState<"cover" | "open" | "full">("cover");
  const [isDescOpen, setIsDescOpen] = useState(false);

  const kind = resolveProductKind(product);
  const isZine = kind === "custom_photo_zine";
  const isPopular = product.badge === "Paling Populer";
  const dimensionShort = getDimensionShort(product);

  const selectedColorObj =
    productColors.find((c) => c.id === selectedColor) ?? productColors[0];
  const activeColorId = selectedColorObj?.id ?? "kuning";
  const isActiveColorOut =
    kind !== "standard_goods" && selectedColorObj?.in_stock === false;
  const isCustomColorWithoutStudioAsset =
    !BUILT_IN_COVER_COLOR_IDS.has(activeColorId) &&
    !selectedColorObj?.image_url?.trim();

  const orderHref = isZine
    ? `/order?product=${encodeURIComponent(product.slug)}&size=${encodeURIComponent(
        product.size
      )}&pages=${product.page_count}&color=${encodeURIComponent(activeColorId)}${
        viewMode === "full" ? "&coverStyle=full" : ""
      }`
    : `/order?product=${encodeURIComponent(product.slug)}${
        kind !== "standard_goods"
          ? `&color=${encodeURIComponent(activeColorId)}`
          : ""
      }`;

  const colorCustomSrc = selectedColorObj?.image_url?.trim() || "";
  const productCustomSrc = product.image_url?.trim() || "";
  const customSrc = colorCustomSrc || productCustomSrc;
  const hasCustomImage = Boolean(customSrc);
  const isLocalCustomSrc = customSrc.startsWith("/");
  const bookImageSrc = hasCustomImage
    ? customSrc
    : getCatalogBookImage(product.size, product.page_count, activeColorId, viewMode);

  return (
    <article className="flex flex-col w-[82vw] max-w-[320px] shrink-0 snap-center sm:w-auto sm:max-w-none sm:shrink">
      {/* Square Studio Visual Stage */}
      <div className="group relative aspect-square w-full rounded-2xl overflow-hidden bg-[#FAF8F3] border border-pine/15">
        {hasCustomImage && !isLocalCustomSrc ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={bookImageSrc}
            alt={product.name}
            className={`w-full h-full object-cover transition-transform duration-500 ${
              isOutOfStock
                ? "grayscale-[45%] opacity-75"
                : "lg:group-hover:scale-[1.04]"
            }`}
          />
        ) : (
          <BlurImage
            src={bookImageSrc}
            alt={
              isZine
                ? viewMode === "full"
                  ? `${product.name} contoh cover foto penuh (full bleed) (${dimensionShort})`
                  : `${product.name} ${viewMode === "open" ? "tampilan halaman terbuka" : "cover depan"} warna ${selectedColorObj.name} (${dimensionShort})`
                : product.name
            }
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className={`object-cover transition-transform duration-500 ${
              isOutOfStock
                ? "grayscale-[45%] opacity-75"
                : "lg:group-hover:scale-[1.04]"
            }`}
          />
        )}

        {/* Top-left Size, Popular, & Out of Stock Pill */}
        <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5">
          {isOutOfStock ? (
            <span className="rounded-full bg-charcoal/90 text-ivory px-3 py-1 text-[11px] font-mono font-bold uppercase tracking-wider">
              Stok Habis
            </span>
          ) : isPopular ? (
            <span className="rounded-full bg-charcoal/80 backdrop-blur-xs text-ivory px-3 py-1 text-[11px] font-medium tracking-wide">
              Favorit · {product.size}
            </span>
          ) : product.badge ? (
            <span className="rounded-full bg-offwhite/90 text-pine border border-pine/15 px-2.5 py-0.5 text-[11px] font-mono font-semibold">
              {product.size} · {product.badge}
            </span>
          ) : (
            <span className="rounded-full bg-offwhite/90 text-pine border border-pine/15 px-2.5 py-0.5 text-[11px] font-mono font-semibold">
              {product.size}
            </span>
          )}
          {!isOutOfStock && isCustomColorWithoutStudioAsset && selectedColorObj && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-offwhite/95 border border-pine/20 px-2.5 py-0.5 text-[10px] font-semibold text-charcoal shadow-xs">
              <span
                className="w-2.5 h-2.5 rounded-full border border-pine/30 shrink-0"
                style={{ backgroundColor: selectedColorObj.hex }}
              />
              {selectedColorObj.name}
            </span>
          )}
        </div>

        {/* Top-right Quick-View Toggle (mobile/tablet only) */}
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
            {product.size} ({dimensionShort})
            {product.page_count > 0 ? ` · ${product.page_count} Hal` : ""}
          </p>
          <p className="text-xs sm:text-sm leading-relaxed text-ivory/95 max-w-[24ch]">
            {product.description}
          </p>
          <p className="text-[11px] text-ivory/75 mt-3">
            {product.photo_slot_count}
            {kind !== "standard_goods" ? ` · Cover ${selectedColorObj.name}` : ""}
          </p>
        </div>

        {/* Bottom-centered Pill CTA */}
        <div
          className={`absolute inset-x-4 bottom-5 z-20 flex justify-center transition-all duration-300 ${
            isOutOfStock || isActiveColorOut
              ? "opacity-100 translate-y-0"
              : isDescOpen
                ? "opacity-100 translate-y-0"
                : "opacity-100 translate-y-0 lg:opacity-0 lg:translate-y-2 lg:group-hover:opacity-100 lg:group-hover:translate-y-0"
          }`}
        >
          {isOutOfStock || isActiveColorOut ? (
            <button
              type="button"
              onClick={() =>
                onNotifyOutOfStock({
                  productName: product.name,
                  colorName:
                    !isOutOfStock && isActiveColorOut
                      ? selectedColorObj?.name
                      : undefined,
                })
              }
              className="inline-flex items-center justify-center rounded-full bg-charcoal/90 hover:bg-charcoal text-ivory px-6 py-2.5 text-xs font-bold uppercase tracking-[0.14em] shadow-md transition-colors cursor-pointer"
            >
              {isOutOfStock ? "Stok Habis" : "Warna Tidak Tersedia"}
            </button>
          ) : (
            <NavButton
              href={orderHref}
              trackSource="catalog_card"
              loadingLabel="Membuka..."
              className="inline-flex items-center justify-center gap-2 rounded-full bg-turmeric hover:bg-ivory text-pine px-6 py-2.5 text-xs font-bold uppercase tracking-[0.14em] shadow-md transition-colors"
            >
              {isZine ? "Pilih Paket" : "Pesan Produk"}
            </NavButton>
          )}
        </div>
      </div>

      {/* Cover / Dibuka Switcher Pill (hanya untuk Zine tanpa gambar kustom) */}
      {isZine && !hasCustomImage ? (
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
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "full"}
              onClick={() => {
                setViewMode("full");
                setIsDescOpen(false);
              }}
              className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                viewMode === "full"
                  ? "bg-pine text-ivory"
                  : "text-muted hover:text-pine"
              }`}
            >
              Foto Full
            </button>
          </div>
        </div>
      ) : (
        <div className="flex justify-center mt-3">
          <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted border border-pine/15 bg-offwhite px-2.5 py-0.5 rounded-full">
            {getProductCategoryLabel(product.category)}
          </span>
        </div>
      )}

      {/* Centered Product Title, Price & Swatches */}
      <div className="pt-3 text-center space-y-1.5">
        <h3 className="text-sm sm:text-[15px] font-semibold uppercase tracking-[0.06em] text-charcoal leading-snug">
          {isOutOfStock || isActiveColorOut ? (
            <button
              type="button"
              onClick={() =>
                onNotifyOutOfStock({
                  productName: product.name,
                  colorName:
                    !isOutOfStock && isActiveColorOut
                      ? selectedColorObj?.name
                      : undefined,
                })
              }
              className="inline-flex items-center justify-center gap-1.5 text-muted hover:text-pine transition-colors cursor-pointer"
            >
              {product.name}
            </button>
          ) : (
            <NavButton
              href={orderHref}
              trackSource="catalog_card"
              loadingLabel="Membuka..."
              className="inline-flex items-center justify-center gap-1.5 hover:text-pine transition-colors"
            >
              {product.name}
            </NavButton>
          )}
        </h3>

        <p className="text-sm text-muted font-medium">
          {formatIDR(product.price_idr)}
        </p>

        {/* Interactive Cover Color Swatches (dinamis per produk) */}
        {kind !== "standard_goods" && productColors.length > 0 && (
          <div className="space-y-1.5 pt-1.5">
            <div
              className="flex flex-wrap items-center justify-center gap-2"
              role="radiogroup"
              aria-label={`Pilih warna cover untuk ${product.name}`}
            >
              {productColors.map((swatch) => {
                const colorOut = swatch.in_stock === false;
                const active = activeColorId === swatch.id;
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
                    title={
                      colorOut
                        ? `Cover ${swatch.name} (Stok tidak tersedia)`
                        : `Cover ${swatch.name}`
                    }
                    aria-label={
                      colorOut
                        ? `Cover ${swatch.name} stok tidak tersedia`
                        : `Cover ${swatch.name}`
                    }
                    className={`relative w-4 h-4 rounded-[4px] border transition-transform cursor-pointer ${
                      active
                        ? "border-pine ring-1 ring-pine ring-offset-2 ring-offset-ivory scale-110"
                        : colorOut
                          ? "opacity-55 border-charcoal/40 hover:opacity-85"
                          : "border-pine/25 hover:scale-105"
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {colorOut && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        <span className="w-full h-[1.5px] bg-charcoal/80 -rotate-45 block" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {!isOutOfStock && isActiveColorOut && selectedColorObj && (
              <p className="text-[11px] font-medium text-red-700 leading-snug px-1">
                Stok warna <strong>{selectedColorObj.name}</strong> sedang tidak tersedia. Pilih
                warna lain.
              </p>
            )}
          </div>
        )}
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
              {product.page_count > 0
                ? `${product.page_count} Halaman`
                : getProductCategoryLabel(product.category)}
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

export function CatalogSection({
  products,
  title = "Pilih paket photo zine",
  subtitle = "Pilih warna cover untuk melihat pratinjau langsung, lalu arahkan kursor (atau ketuk Detail di ponsel) untuk ringkasan paket.",
  showAllLink = true,
  enableSearch = false,
}: CatalogSectionProps) {
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [outOfStockNotice, setOutOfStockNotice] = useState<{
    productName: string;
    colorName?: string;
  } | null>(null);

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      const cat = (p.category || "photo_zine").trim();
      map.set(cat, (map.get(cat) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([id, count]) => ({
      id,
      label: getProductCategoryLabel(id),
      count,
    }));
  }, [products]);

  const displayedProducts = useMemo(() => {
    return products.filter((p) => {
      const cat = (p.category || "photo_zine").trim();
      if (selectedCategory !== "all" && cat !== selectedCategory) {
        return false;
      }
      if (enableSearch && searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.size.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [enableSearch, products, searchQuery, selectedCategory]);

  const handleSliderScroll = () => {
    const el = sliderRef.current;
    if (!el || displayedProducts.length <= 1) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) return;
    const ratio = el.scrollLeft / maxScroll;
    const nextIdx = Math.round(ratio * (displayedProducts.length - 1));
    setActiveSlide(Math.max(0, Math.min(displayedProducts.length - 1, nextIdx)));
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
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="space-y-2">
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-pine tracking-tight">
              {title}
            </h2>
            <p className="text-sm sm:text-base text-muted">{subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <p className="text-xs font-mono text-muted">
              Gratis ongkir · Pre-Order 2–3 hari kerja
            </p>
            {showAllLink && products.length > 4 && (
              <Link
                href="/katalog"
                className="inline-flex items-center gap-1 text-xs font-semibold text-pine hover:underline underline-offset-4"
              >
                Lihat Semua ({products.length})
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>

        {/* Filter Kategori (muncul otomatis jika sudah ada > 1 kategori produk) & Pencarian */}
        {(categories.length > 1 || enableSearch) && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8">
            {categories.length > 1 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all");
                    setActiveSlide(0);
                  }}
                  className={`px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                    selectedCategory === "all"
                      ? "bg-pine text-turmeric border-pine"
                      : "bg-offwhite text-pine border-pine/30 hover:border-pine"
                  }`}
                >
                  Semua ({products.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setActiveSlide(0);
                    }}
                    className={`px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                      selectedCategory === cat.id
                        ? "bg-pine text-turmeric border-pine"
                        : "bg-offwhite text-pine border-pine/30 hover:border-pine"
                    }`}
                  >
                    {cat.label} ({cat.count})
                  </button>
                ))}
              </div>
            )}

            {enableSearch && (
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari produk atau ukuran..."
                  className="w-full pl-9 pr-3 py-2 bg-offwhite border border-pine/25 focus:border-pine focus:outline-none text-xs"
                />
              </div>
            )}
          </div>
        )}

        {/* Mobile Horizontal Snap-Slider / Tablet 2x2 / Desktop 4-Column Grid */}
        {displayedProducts.length === 0 ? (
          <div className="paper-card-subtle p-10 text-center text-sm text-muted">
            Belum ada produk yang cocok dengan filter tersebut.
          </div>
        ) : (
          <div
            ref={sliderRef}
            onScroll={handleSliderScroll}
            className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-7 overflow-x-auto sm:overflow-visible snap-x snap-mandatory sm:snap-none pb-2 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {displayedProducts.map((product, index) => (
              <CatalogProductCard
                key={product.slug}
                product={product}
                index={index}
                onNotifyOutOfStock={setOutOfStockNotice}
              />
            ))}
          </div>
        )}

        {/* Mobile Slide Dots & Hint */}
        {displayedProducts.length > 1 && (
          <div className="sm:hidden mt-4 flex flex-col items-center gap-2">
            <div className="flex items-center gap-2" role="tablist" aria-label="Pilih slide produk">
              {displayedProducts.map((product, idx) => (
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
              Geser untuk lihat produk lain ({activeSlide + 1}/{displayedProducts.length})
            </p>
          </div>
        )}

        {/* Shared Material Note */}
        <p className="mt-8 pt-6 border-t border-pine/15 text-xs text-muted text-center">
          Seluruh produk kertas Kalapaper dikerjakan dengan standar kualitas bengkel kami, disertai pengemasan aman dan gratis ongkir ke seluruh Indonesia.
        </p>
      </div>

      <ConfirmDialog
        open={Boolean(outOfStockNotice)}
        eyebrow="Informasi Ketersediaan Stok"
        title={
          outOfStockNotice?.colorName
            ? `Warna ${outOfStockNotice.colorName} Sedang Tidak Tersedia`
            : `Stok ${outOfStockNotice?.productName ?? "Produk"} Sedang Habis`
        }
        description={
          outOfStockNotice?.colorName ? (
            <>
              Maaf, stok kertas cover warna{" "}
              <strong>{outOfStockNotice.colorName}</strong> untuk{" "}
              <strong>{outOfStockNotice.productName}</strong> sedang tidak tersedia
              saat ini. Silakan pilih warna cover lain yang masih tersedia atau
              hubungi kami untuk jadwal <em>restock</em>.
            </>
          ) : (
            <>
              Maaf, stok <strong>{outOfStockNotice?.productName}</strong> sedang
              habis / tidak tersedia untuk sementara waktu. Kamu dapat memilih
              paket lain yang masih tersedia atau hubungi kami di Instagram{" "}
              <strong>@kalapaperid</strong> untuk informasi <em>restock</em>.
            </>
          )
        }
        confirmLabel="Tanya Restock di Instagram"
        cancelLabel="Tutup"
        variant="warning"
        onCancel={() => setOutOfStockNotice(null)}
        onConfirm={() => {
          window.open(
            "https://instagram.com/kalapaperid",
            "_blank",
            "noopener,noreferrer"
          );
          setOutOfStockNotice(null);
        }}
      />
    </section>
  );
}
