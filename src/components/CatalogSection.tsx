"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Eye, Layers, Search, X } from "lucide-react";
import { motion } from "motion/react";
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
    return `/images/catalog/${prefix}-cover-full-v4.jpg`;
  }
  const safeColor = BUILT_IN_COVER_COLOR_IDS.has(color) ? color : "kuning";
  if (viewMode === "open") {
    return `/images/catalog/${prefix}-open-${safeColor}.jpg`;
  }
  const thickness = pageCount >= 32 ? 32 : 24;
  return `/images/catalog/${prefix}-${thickness}-${safeColor}-v4.jpg`;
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
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.48, delay: Math.min(index * 0.06, 0.24), ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
      className="flex flex-col w-[82vw] max-w-[320px] shrink-0 snap-center sm:w-auto sm:max-w-none sm:shrink bg-canvas border border-hairline rounded-[24px] p-3.5 shadow-[0_8px_28px_rgba(0,0,0,0.04)] hover:border-ink/30 hover:shadow-[0_14px_34px_rgba(0,0,0,0.07)] transition-[border-color,box-shadow]"
    >
      {/* Rounded Studio Visual Stage */}
      <div className="group relative aspect-square w-full overflow-hidden rounded-[16px] bg-surface-soft">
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

        {/* Top-left Size / Popular / Out of Stock Badges (fade out cleanly when overlay is visible) */}
        <div
          className={`absolute top-3 left-3 right-20 lg:right-3 z-20 flex flex-wrap items-center gap-1.5 transition-opacity duration-200 ${
            isDescOpen
              ? "opacity-0 pointer-events-none"
              : "opacity-100 lg:group-hover:opacity-0 lg:group-hover:pointer-events-none"
          }`}
        >
          {isOutOfStock ? (
            <span className="rounded-full bg-error text-on-dark px-3 py-1 text-[11px] font-semibold">
              Stok Habis
            </span>
          ) : (
            <span className="rounded-full bg-canvas/95 border border-ink/15 text-ink px-2.5 py-0.5 text-[11px] font-semibold">
              {product.size}
            </span>
          )}
          {!isOutOfStock && (isPopular || product.badge) && (
            <span className="rounded-full bg-primary text-on-primary border border-primary-hover px-2.5 py-0.5 text-[11px] font-semibold">
              {isPopular ? "Populer" : product.badge}
            </span>
          )}
          {!isOutOfStock && isCustomColorWithoutStudioAsset && selectedColorObj && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas/95 border border-hairline px-2.5 py-0.5 text-[11px] font-medium text-ink">
              <span
                className="w-2.5 h-2.5 rounded-full border border-ink/25 shrink-0"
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
          className="lg:hidden absolute top-3 right-3 z-30 inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-full bg-canvas/95 text-ink border border-hairline transition-colors cursor-pointer"
        >
          {isDescOpen ? (
            <>
              <X className="w-3.5 h-3.5" />
              <span className="text-[11px] font-semibold">Tutup</span>
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5" />
              <span className="text-[11px] font-semibold">Detail</span>
            </>
          )}
        </button>

        {/* Description & CTA Overlay: Desktop on Hover, Mobile on Tap */}
        <div
          className={`absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 px-5 pt-12 pb-5 lg:py-5 text-center bg-ink/88 backdrop-blur-[3px] text-on-dark transition-opacity duration-250 ${
            isDescOpen
              ? "opacity-100 pointer-events-auto"
              : "opacity-0 pointer-events-none lg:group-hover:opacity-100 lg:group-hover:pointer-events-auto"
          }`}
        >
          <span className="inline-flex items-center rounded-full bg-on-dark/10 border border-accent-cream/40 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent-cream">
            {product.size} · {dimensionShort}
            {product.page_count > 0 ? ` · ${product.page_count} Hal` : ""}
          </span>

          <p className="text-xs leading-relaxed text-on-dark/90 line-clamp-4 max-w-[26ch]">
            {product.description}
          </p>

          <p className="text-[11px] text-on-dark/65">
            {product.photo_slot_count}
            {kind !== "standard_goods" ? ` · Cover ${selectedColorObj.name}` : ""}
          </p>

          <div className="pt-1">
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
                className="inline-flex items-center justify-center h-9 px-5 rounded-full bg-canvas text-ink border border-ink hover:bg-surface-soft text-xs font-semibold transition-colors cursor-pointer"
              >
                {isOutOfStock ? "Stok Habis" : "Warna Tidak Tersedia"}
              </button>
            ) : (
              <NavButton
                href={orderHref}
                trackSource="catalog_card"
                loadingLabel="Membuka..."
                className="jr-btn-green inline-flex items-center justify-center gap-1.5 h-9 px-5 text-xs"
              >
                <span>{isZine ? "Pilih Paket" : "Pesan Produk"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </NavButton>
            )}
          </div>
        </div>

        {/* Persistent Out-of-Stock Pill (visible on image when overlay is closed) */}
        {(isOutOfStock || isActiveColorOut) && !isDescOpen && (
          <div className="absolute inset-x-4 bottom-3.5 z-10 flex justify-center lg:group-hover:opacity-0 transition-opacity duration-200">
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
              className="inline-flex items-center justify-center h-9 px-5 rounded-full bg-canvas/95 text-ink border border-ink hover:bg-surface-soft text-xs font-semibold transition-colors cursor-pointer shadow-sm"
            >
              {isOutOfStock ? "Stok Habis" : "Warna Tidak Tersedia"}
            </button>
          </div>
        )}
      </div>

      {/* Media Toggle Pill (Cover / Dibuka / Foto Full) with Motion layoutId */}
      {isZine && !hasCustomImage ? (
        <div className="flex justify-center mt-3.5 relative z-20">
          <div
            className="inline-flex items-center rounded-full bg-surface-soft border border-hairline p-0.5 text-xs font-semibold"
            role="tablist"
            aria-label={`Tampilan foto ${product.name}`}
          >
            {(
              [
                { id: "cover", label: "Cover" },
                { id: "open", label: "Dibuka" },
                { id: "full", label: "Foto Full" },
              ] as const
            ).map((tab) => {
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setViewMode(tab.id);
                    setIsDescOpen(false);
                  }}
                  className={`relative h-7 px-3 rounded-full transition-colors cursor-pointer ${
                    active ? "text-on-dark" : "text-muted hover:text-ink"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId={`catalog-view-pill-${product.slug}`}
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-ink"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex justify-center mt-3.5">
          <span className="text-[11px] font-semibold text-ink bg-surface-soft border border-hairline px-3 py-1 rounded-full">
            {getProductCategoryLabel(product.category)}
          </span>
        </div>
      )}

      {/* Centered Title, Price & Swatches */}
      <div className="pt-3.5 text-center space-y-1.5 flex-1 flex flex-col justify-between">
        <div className="space-y-1">
          <h3 className="font-display text-[20px] font-bold text-ink leading-snug">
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
                className="inline-flex items-center justify-center gap-1.5 text-muted hover:text-ink transition-colors cursor-pointer"
              >
                {product.name}
              </button>
            ) : (
              <NavButton
                href={orderHref}
                trackSource="catalog_card"
                loadingLabel="Membuka..."
                className="inline-flex items-center justify-center gap-1.5 hover:opacity-75 transition-opacity"
              >
                {product.name}
              </NavButton>
            )}
          </h3>

          <p className="text-[17px] text-ink font-semibold">
            {formatIDR(product.price_idr)}
          </p>

          {/* Interactive Cover Color Swatches */}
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
                    <motion.button
                      key={swatch.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      whileTap={{ scale: 0.88 }}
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
                      className={`relative w-4 h-4 rounded-full border transition-transform cursor-pointer ${
                        active
                          ? "border-ink ring-2 ring-ink ring-offset-2 ring-offset-canvas scale-110"
                          : colorOut
                            ? "opacity-55 border-hairline hover:opacity-85"
                            : "border-ink/25 hover:scale-105"
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {colorOut && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 flex items-center justify-center"
                        >
                          <span className="w-full h-[1.5px] bg-error -rotate-45 block" />
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
              {!isOutOfStock && isActiveColorOut && selectedColorObj && (
                <p className="text-[11px] font-medium text-error leading-snug px-1">
                  Stok warna <strong>{selectedColorObj.name}</strong> sedang tidak tersedia. Pilih
                  warna lain.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Compact Bottom Spec Strip + Primary Black Pill CTA */}
        <div className="pt-3 space-y-3">
          <div className="rounded-[12px] border border-hairline bg-surface-soft px-3 py-2.5 grid grid-cols-2 divide-x divide-hairline text-left">
            <div className="flex items-center gap-2 pr-2.5 min-w-0">
              <Layers className="w-3.5 h-3.5 text-ink shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-ink leading-tight truncate">
                  Ukuran {product.size}
                </p>
                <p className="text-[10px] text-muted leading-tight truncate mt-0.5">
                  {dimensionShort}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 pl-2.5 min-w-0">
              <BookOpen className="w-3.5 h-3.5 text-ink shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-ink leading-tight truncate">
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
              className="editorial-btn-secondary w-full py-2.5 px-4 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isOutOfStock ? "Info Stok Habis" : "Warna Sedang Habis"}
            </button>
          ) : (
            <NavButton
              href={orderHref}
              trackSource="catalog_card"
              loadingLabel="Membuka..."
              className="editorial-btn-primary w-full py-2.5 px-4 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <span>{isZine ? "Pesan Varian Ini" : "Pesan Produk"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </NavButton>
          )}
        </div>
      </div>
    </motion.article>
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
    <section id="katalog" className="bg-canvas py-20 sm:py-24 scroll-mt-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas-mint border border-ink/15 px-3 py-1 text-xs font-semibold text-ink">
              Katalog Produk
            </span>
            <h2 className="font-display text-[36px] sm:text-[48px] font-bold text-ink leading-[1.12]">
              {title}
            </h2>
            <p className="text-sm sm:text-base font-light text-muted max-w-2xl">
              {subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <p className="text-xs font-medium text-muted">
              Gratis ongkir · Pre-Order 2–3 hari kerja
            </p>
            {showAllLink && products.length > 4 && (
              <Link
                href="/katalog"
                className="editorial-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
              >
                Lihat Semua ({products.length})
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>

        {/* Filter Kategori (Jobright Pill Tabs) & Pencarian */}
        {(categories.length > 1 || enableSearch) && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            {categories.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "all", label: `Semua (${products.length})` },
                  ...categories.map((cat) => ({
                    id: cat.id,
                    label: `${cat.label} (${cat.count})`,
                  })),
                ].map((tab) => {
                  const active = selectedCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(tab.id);
                        setActiveSlide(0);
                      }}
                      className={`relative px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer border ${
                        active
                          ? "text-on-dark border-ink"
                          : "bg-surface-soft text-ink border-hairline hover:border-ink"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="catalog-category-pill"
                          transition={{ type: "spring", stiffness: 450, damping: 34 }}
                          className="absolute inset-0 rounded-full bg-ink"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {enableSearch && (
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari produk atau ukuran..."
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-hairline rounded-full focus:border-ink focus:outline-none text-xs text-ink"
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
            className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6 overflow-x-auto sm:overflow-visible snap-x snap-mandatory sm:snap-none pb-2 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
          <div className="sm:hidden mt-5 flex flex-col items-center gap-2">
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
                    activeSlide === idx ? "w-6 bg-ink" : "w-2 bg-hairline"
                  }`}
                />
              ))}
            </div>
            <p className="text-[11px] font-medium text-muted">
              Geser untuk lihat produk lain ({activeSlide + 1}/{displayedProducts.length})
            </p>
          </div>
        )}

        {/* Shared Material Note */}
        <p className="mt-10 pt-6 border-t border-hairline text-xs text-muted text-center">
          Seluruh produk kertas Kalapaper dikerjakan dengan standar kualitas bengkel kami, disertai
          pengemasan aman dan gratis ongkir ke seluruh Indonesia.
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
