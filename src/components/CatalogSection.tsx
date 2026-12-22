"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Eye,
  Layers,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { BlurImage } from "@/components/BlurImage";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { NavButton } from "@/components/NavButton";
import { CATALOG_SERIES_EVENT } from "@/components/Navbar";
import {
  BUILT_IN_COVER_COLOR_IDS,
  HARDWARE_COLORS,
  formatIDR,
  getBindingTypeMeta,
  getCatalogSeriesForProduct,
  getHardwareColorMeta,
  getProductCategoryLabel,
  isProductEffectivelyOutOfStock,
  normalizeBindingType,
  resolveProductColors,
  resolveProductKind,
} from "@/lib/catalog";
import type {
  BindingType,
  CatalogSeriesFilter,
  CoverColorId,
  HardwareColorId,
  Product,
} from "@/types/database";

interface CatalogSectionProps {
  products: Product[];
  title?: string;
  subtitle?: string;
  showAllLink?: boolean;
  enableSearch?: boolean;
  initialAllLimit?: number;
}

function pickFeaturedShowcaseProducts(
  products: Product[],
  limit: number
): Product[] {
  if (products.length <= limit) return products;

  const picked: Product[] = [];
  const usedSlugs = new Set<string>();

  const pickOne = (predicate: (p: Product) => boolean) => {
    const match = products.find((p) => !usedSlugs.has(p.slug) && predicate(p));
    if (match) {
      picked.push(match);
      usedSlugs.add(match.slug);
    }
  };

  // 1. Stitch Zine unggulan (prioritaskan A5 24 Hal)
  pickOne((p) => p.slug === "a5-pocket-zine-24");
  if (picked.length < 1) {
    pickOne((p) => normalizeBindingType(p.binding_type) === "saddle_stitch");
  }

  // 2. Post-Bound Archival Binder unggulan (prioritaskan A5 40 Hal)
  pickOne((p) => p.slug === "a5-post-bound-binder-40");
  if (picked.length < 2) {
    pickOne(
      (p) => normalizeBindingType(p.binding_type) === "post_bound_binder"
    );
  }

  // 3. 6-Ring Binder unggulan (prioritaskan A5 40 Hal)
  pickOne((p) => p.slug === "a5-ring-binder-40");
  if (picked.length < 3) {
    pickOne((p) => normalizeBindingType(p.binding_type) === "ring_binder_6");
  }

  // 4. Refill Pack unggulan (prioritaskan A5 20 Hal)
  pickOne((p) => p.slug === "a5-refill-pack-20");
  if (picked.length < 4) {
    pickOne((p) => normalizeBindingType(p.binding_type) === "refill_pack");
  }

  // Lengkapi hingga mencapai `limit` dari sisa produk jika ada lini yang kosong
  for (const p of products) {
    if (picked.length >= limit) break;
    if (!usedSlugs.has(p.slug)) {
      picked.push(p);
      usedSlugs.add(p.slug);
    }
  }

  return picked.slice(0, limit);
}

const DEFAULT_CARD_COLORS: CoverColorId[] = [
  "kuning",
  "biru",
  "hijau",
  "merah_muda",
];

const VALID_SERIES_FILTERS: CatalogSeriesFilter[] = [
  "all",
  "stitch_zine",
  "binder",
  "refill_pack",
];

function parseSeriesFilter(raw?: string | null): CatalogSeriesFilter {
  const clean = (raw ?? "").trim().toLowerCase() as CatalogSeriesFilter;
  return VALID_SERIES_FILTERS.includes(clean) ? clean : "all";
}

function getCatalogProductImage(
  bindingType: BindingType,
  size: string,
  pageCount: number,
  color: CoverColorId,
  viewMode: "cover" | "open" | "full"
): string {
  const isA6 = size.toUpperCase() === "A6";
  const safeColor = BUILT_IN_COVER_COLOR_IDS.has(color) ? color : "kuning";

  if (bindingType === "post_bound_binder") {
    if (viewMode === "open") {
      return "/images/catalog/binder-post-open.jpg";
    }
    const a6Prefix = isA6 ? "a6-" : "";
    const thickness = pageCount >= 60 ? 60 : 40;
    return `/images/catalog/binder-post-${a6Prefix}${thickness}-${safeColor}.jpg`;
  }

  if (bindingType === "ring_binder_6") {
    if (viewMode === "open") {
      return "/images/catalog/binder-ring-open.jpg";
    }
    const a6Prefix = isA6 ? "a6-" : "";
    return `/images/catalog/binder-ring-${a6Prefix}40-${safeColor}.jpg`;
  }

  if (bindingType === "refill_pack") {
    return isA6
      ? "/images/catalog/refill-a6-20.jpg"
      : "/images/catalog/refill-20.jpg";
  }

  const prefix = isA6 ? "zine-a6" : "zine";
  if (viewMode === "full") {
    return `/images/catalog/${prefix}-cover-full-v5.jpg`;
  }
  if (viewMode === "open") {
    return `/images/catalog/${prefix}-open-${safeColor}.jpg`;
  }
  const thickness = pageCount >= 32 ? 32 : 24;
  return `/images/catalog/${prefix}-${thickness}-${safeColor}-v5.jpg`;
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

  const bindingType = normalizeBindingType(product.binding_type);
  const bindingMeta = getBindingTypeMeta(bindingType);
  const isSaddleStitch = bindingType === "saddle_stitch";
  const isPostBound = bindingType === "post_bound_binder";
  const isBinder =
    bindingType === "post_bound_binder" || bindingType === "ring_binder_6";
  const isRefillPack = bindingType === "refill_pack";

  const [selectedColor, setSelectedColor] = useState<CoverColorId>(() => {
    const preferred = DEFAULT_CARD_COLORS[index % DEFAULT_CARD_COLORS.length];
    const matchedPreferred = productColors.find(
      (c) => c.id === preferred && c.in_stock !== false
    );
    if (matchedPreferred) return matchedPreferred.id;
    const firstAvailable = productColors.find((c) => c.in_stock !== false);
    return firstAvailable?.id ?? productColors[0]?.id ?? "kuning";
  });
  const [selectedHardware, setSelectedHardware] =
    useState<HardwareColorId>("brass");
  const [viewMode, setViewMode] = useState<"cover" | "open" | "full">("cover");
  const [isDescOpen, setIsDescOpen] = useState(false);

  const kind = resolveProductKind(product);
  const isZineLike = kind === "custom_photo_zine";
  const hasCoverColors = kind !== "standard_goods" && bindingMeta.hasCover;
  const isPopular = product.badge === "Paling Populer";
  const dimensionShort = getDimensionShort(product);

  const selectedColorObj =
    productColors.find((c) => c.id === selectedColor) ?? productColors[0];
  const activeColorId = selectedColorObj?.id ?? "kuning";
  const isActiveColorOut =
    hasCoverColors && selectedColorObj?.in_stock === false;
  const isCustomColorWithoutStudioAsset =
    hasCoverColors &&
    !BUILT_IN_COVER_COLOR_IDS.has(activeColorId) &&
    !selectedColorObj?.image_url?.trim();

  const orderHref = useMemo(() => {
    const params = new URLSearchParams();
    params.set("product", product.slug);
    params.set("binding", bindingType);
    if (isZineLike) {
      params.set("size", product.size);
      params.set("pages", String(product.page_count));
    }
    if (hasCoverColors) {
      params.set("color", activeColorId);
    }
    if (isSaddleStitch && viewMode === "full") {
      params.set("coverStyle", "full");
    }
    if (isPostBound) {
      params.set("hardware", selectedHardware);
    }
    return `/order?${params.toString()}`;
  }, [
    activeColorId,
    bindingType,
    hasCoverColors,
    isPostBound,
    isSaddleStitch,
    isZineLike,
    product.page_count,
    product.size,
    product.slug,
    selectedHardware,
    viewMode,
  ]);

  const colorCustomSrc = hasCoverColors
    ? selectedColorObj?.image_url?.trim() || ""
    : "";
  const productCustomSrc = product.image_url?.trim() || "";
  const customSrc = colorCustomSrc || productCustomSrc;
  const hasCustomImage = Boolean(customSrc);
  const isLocalCustomSrc = customSrc.startsWith("/");
  const bookImageSrc = hasCustomImage
    ? customSrc
    : getCatalogProductImage(
        bindingType,
        product.size,
        product.page_count,
        activeColorId,
        viewMode
      );

  const selectedHardwareMeta = getHardwareColorMeta(selectedHardware);

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.48,
        delay: Math.min(index * 0.05, 0.22),
        ease: [0.22, 1, 0.36, 1],
      }}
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
              isRefillPack
                ? `${product.name} lembar isi matte 120 gsm (${dimensionShort})`
                : viewMode === "full"
                  ? `${product.name} contoh cover foto penuh (full bleed) (${dimensionShort})`
                  : `${product.name} ${viewMode === "open" ? "tampilan halaman terbuka" : "cover depan"} warna ${selectedColorObj.name} (${dimensionShort})`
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

        {/* Top-left Size / Series Badges */}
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

          {!isOutOfStock && isBinder && (
            <span className="rounded-full bg-ink text-on-dark px-2.5 py-0.5 text-[10px] font-semibold">
              Hardcover · Refillable
            </span>
          )}

          {!isOutOfStock && isRefillPack && (
            <span className="rounded-full bg-primary text-on-primary border border-ink/30 px-2.5 py-0.5 text-[10px] font-semibold">
              Isi Ulang
            </span>
          )}

          {!isOutOfStock &&
            !isRefillPack &&
            !isBinder &&
            (isPopular || product.badge) && (
              <span className="rounded-full bg-primary text-on-primary border border-ink/30 px-2.5 py-0.5 text-[11px] font-semibold">
                {isPopular ? "Populer" : product.badge}
              </span>
            )}

          {!isOutOfStock &&
            isCustomColorWithoutStudioAsset &&
            selectedColorObj && (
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

          <p className="text-[11px] text-on-dark/70">
            {product.photo_slot_count}
            {hasCoverColors ? ` · Cover ${selectedColorObj.name}` : ""}
            {isPostBound ? ` · Baut ${selectedHardwareMeta.shortName}` : ""}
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
                <span>{isRefillPack ? "Pesan Refill" : "Pilih Paket"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </NavButton>
            )}
          </div>
        </div>

        {/* Persistent Out-of-Stock Pill */}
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

      {/* Media Toggle Pill: Zine (Cover / Dibuka / Foto Full), Binder (Cover / Dibuka), Refill (Badge) */}
      {(isSaddleStitch || isBinder) && isZineLike && !hasCustomImage ? (
        <div className="flex justify-center mt-3 relative z-20">
          <div
            className="inline-flex items-center rounded-full bg-surface-soft border border-hairline p-0.5 text-xs font-semibold"
            role="tablist"
            aria-label={`Tampilan foto ${product.name}`}
          >
            {(isSaddleStitch
              ? ([
                  { id: "cover", label: "Cover" },
                  { id: "open", label: "Dibuka" },
                  { id: "full", label: "Foto Full" },
                ] as const)
              : ([
                  { id: "cover", label: "Cover" },
                  { id: "open", label: "Dibuka" },
                ] as const)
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
                      transition={{
                        type: "spring",
                        stiffness: 460,
                        damping: 34,
                      }}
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
        <div className="flex justify-center mt-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink bg-surface-soft border border-hairline px-3 py-1 rounded-full">
            {isRefillPack
              ? "Tanpa Cover · Siap Pasang"
              : getProductCategoryLabel(product.category)}
          </span>
        </div>
      )}

      {/* Centered Title, Price & Swatches */}
      <div className="pt-3 text-center space-y-1.5 flex-1 flex flex-col justify-between">
        <div className="space-y-1.5">
          <h3 className="font-display text-[18px] sm:text-[19px] font-bold text-ink leading-snug">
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

          <p className="text-[16px] text-ink font-semibold">
            {formatIDR(product.price_idr)}
          </p>

          {/* Interactive Cover Color Swatches */}
          {hasCoverColors && productColors.length > 0 && (
            <div className="space-y-1.5 pt-1">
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
                  Stok warna <strong>{selectedColorObj.name}</strong> sedang
                  tidak tersedia. Pilih warna lain.
                </p>
              )}
            </div>
          )}

          {/* Compact Hardware Swatches khusus Post-Bound Binder */}
          {isPostBound && (
            <div className="pt-1 flex items-center justify-center gap-2">
              <span className="text-[10px] font-medium text-muted">
                Baut {selectedHardwareMeta.shortName}:
              </span>
              <div
                className="inline-flex items-center gap-1.5"
                role="radiogroup"
                aria-label={`Pilih warna baut untuk ${product.name}`}
              >
                {HARDWARE_COLORS.map((hw) => {
                  const active = selectedHardware === hw.id;
                  return (
                    <button
                      key={hw.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setSelectedHardware(hw.id)}
                      title={`Baut ${hw.name}`}
                      aria-label={`Baut ${hw.name}`}
                      className={`w-3.5 h-3.5 rounded-full border transition-transform cursor-pointer ${
                        active
                          ? "ring-2 ring-ink ring-offset-1 ring-offset-canvas scale-110"
                          : "opacity-75 hover:opacity-100 hover:scale-105"
                      }`}
                      style={{
                        backgroundColor: hw.hex,
                        borderColor: hw.ringHex,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Compact Bottom Spec Strip + Primary Pill CTA */}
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
              <span>
                {isRefillPack
                  ? "Pesan Refill Pack"
                  : isBinder
                    ? "Pesan Binder Ini"
                    : "Pesan Varian Ini"}
              </span>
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
  title = "Pilih paket photo zine & archival binder",
  subtitle = "Tersedia dua seri utama: Stitch Zine yang ringkas dijahit benang, serta Archival Binder hardcover yang refillable lengkap dengan Refill Pack.",
  showAllLink = true,
  enableSearch = false,
  initialAllLimit,
}: CatalogSectionProps) {
  const searchParams = useSearchParams();
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isAllExpanded, setIsAllExpanded] = useState(false);
  const effectiveAllLimit = initialAllLimit ?? (showAllLink ? 4 : undefined);
  const urlSeriesParam = searchParams.get("series");
  const [trackedUrlSeries, setTrackedUrlSeries] = useState<string | null>(
    urlSeriesParam
  );
  const [overrideSeries, setOverrideSeries] =
    useState<CatalogSeriesFilter | null>(null);

  if (urlSeriesParam !== trackedUrlSeries) {
    setTrackedUrlSeries(urlSeriesParam);
    setOverrideSeries(null);
    setActiveSlide(0);
  }

  const selectedSeries: CatalogSeriesFilter =
    overrideSeries ?? parseSeriesFilter(urlSeriesParam);

  const [searchQuery, setSearchQuery] = useState("");
  const [outOfStockNotice, setOutOfStockNotice] = useState<{
    productName: string;
    colorName?: string;
  } | null>(null);

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<{ series?: CatalogSeriesFilter }>;
      if (custom.detail?.series) {
        setOverrideSeries(parseSeriesFilter(custom.detail.series));
        setActiveSlide(0);
      }
    };
    window.addEventListener(CATALOG_SERIES_EVENT, handler);
    return () => window.removeEventListener(CATALOG_SERIES_EVENT, handler);
  }, []);

  const seriesCounts = useMemo(() => {
    const counts: Record<CatalogSeriesFilter, number> = {
      all: products.length,
      stitch_zine: 0,
      binder: 0,
      refill_pack: 0,
    };
    for (const p of products) {
      const series = getCatalogSeriesForProduct(p);
      counts[series] += 1;
    }
    return counts;
  }, [products]);

  const seriesTabs: Array<{
    id: CatalogSeriesFilter;
    label: string;
    count: number;
  }> = [
    { id: "all", label: "Semua", count: seriesCounts.all },
    { id: "stitch_zine", label: "Stitch Zine", count: seriesCounts.stitch_zine },
    { id: "binder", label: "Binder", count: seriesCounts.binder },
    { id: "refill_pack", label: "Refill Pack", count: seriesCounts.refill_pack },
  ];

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const series = getCatalogSeriesForProduct(p);
      if (selectedSeries !== "all" && series !== selectedSeries) {
        return false;
      }
      if (enableSearch && searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const bindingMeta = getBindingTypeMeta(p.binding_type);
        return (
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.size.toLowerCase().includes(q) ||
          bindingMeta.label.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [enableSearch, products, searchQuery, selectedSeries]);

  const canLimitAllTab =
    selectedSeries === "all" &&
    !(enableSearch && searchQuery.trim()) &&
    typeof effectiveAllLimit === "number" &&
    filteredProducts.length > effectiveAllLimit;

  const displayedProducts = useMemo(() => {
    if (canLimitAllTab && !isAllExpanded && effectiveAllLimit) {
      return pickFeaturedShowcaseProducts(filteredProducts, effectiveAllLimit);
    }
    return filteredProducts;
  }, [canLimitAllTab, effectiveAllLimit, filteredProducts, isAllExpanded]);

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
    card.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
    setActiveSlide(index);
  };

  return (
    <section id="katalog" className="bg-canvas py-16 sm:py-20 scroll-mt-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas-mint border border-ink/15 px-3 py-1 text-xs font-semibold text-ink">
              Katalog Produk
            </span>
            <h2 className="font-display text-[32px] sm:text-[44px] font-bold text-ink leading-[1.12]">
              {title}
            </h2>
            <p className="text-sm font-light text-muted max-w-xl">
              {subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <p className="text-xs font-medium text-muted">
              Gratis ongkir · PO 2–3 hari kerja
            </p>
            {showAllLink && (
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

        {/* Responsive Tab Switcher / Segmented Control & Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-7">
          <div
            role="tablist"
            aria-label="Filter seri katalog Kalapaper"
            className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-soft border border-hairline overflow-x-auto max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {seriesTabs.map((tab) => {
              const active = selectedSeries === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setOverrideSeries(tab.id);
                    setActiveSlide(0);
                  }}
                  className={`relative px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active ? "text-on-dark" : "text-ink hover:text-ink/70"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="catalog-series-segmented-pill"
                      transition={{
                        type: "spring",
                        stiffness: 450,
                        damping: 34,
                      }}
                      className="absolute inset-0 rounded-full bg-ink"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <span>{tab.label}</span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                        active
                          ? "bg-on-dark/15 text-on-dark"
                          : "bg-canvas text-muted"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {enableSearch && (
            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari zine, binder, refill, atau ukuran..."
                className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-hairline rounded-full focus:border-ink focus:outline-none text-xs text-ink"
              />
            </div>
          )}
        </div>

        {/* Compact Contextual Info Strip (only shown on Binder / Refill tab for cross-navigation) */}
        {(selectedSeries === "binder" || selectedSeries === "refill_pack") && (
          <div className="mb-6 rounded-[14px] bg-surface-soft border border-hairline px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-ink">
            {selectedSeries === "binder" ? (
              <>
                <p className="leading-relaxed">
                  <strong>Archival Binder</strong> — Sampul keras (hardcover) yang bisa tambah &amp;
                  susun ulang halaman kapan saja.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOverrideSeries("refill_pack");
                    setActiveSlide(0);
                  }}
                  className="inline-flex items-center gap-1.5 font-semibold text-ink hover:underline underline-offset-4 shrink-0 cursor-pointer self-start sm:self-auto"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Pesan Refill Pack →</span>
                </button>
              </>
            ) : (
              <>
                <p className="leading-relaxed">
                  <strong>Refill Pack</strong> — Halaman isi tambahan tanpa cover, siap pasang ke
                  Binder A6 atau A5.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOverrideSeries("binder");
                    setActiveSlide(0);
                  }}
                  className="inline-flex items-center gap-1.5 font-semibold text-ink hover:underline underline-offset-4 shrink-0 cursor-pointer self-start sm:self-auto"
                >
                  <span>Lihat Seri Binder →</span>
                </button>
              </>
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
            <div
              className="flex items-center gap-2"
              role="tablist"
              aria-label="Pilih slide produk"
            >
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
              Geser untuk lihat produk lain ({activeSlide + 1}/
              {displayedProducts.length})
            </p>
          </div>
        )}

        {/* Expand / Collapse All Products Toggle on "Semua" Tab */}
        {canLimitAllTab && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setIsAllExpanded((prev) => !prev);
                setActiveSlide(0);
              }}
              className="editorial-btn-secondary inline-flex items-center gap-2 px-5 py-2.5 text-xs cursor-pointer"
            >
              <span>
                {isAllExpanded
                  ? `Ringkas Tampilan (${effectiveAllLimit} Produk Unggulan)`
                  : `Tampilkan Semua (${filteredProducts.length} Produk)`}
              </span>
            </button>
            {showAllLink && (
              <Link
                href="/katalog"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink hover:underline underline-offset-4 px-3 py-2"
              >
                <span>Buka Halaman Katalog Lengkap</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        )}

        {/* Shared Material Note */}
        <p className="mt-10 pt-6 border-t border-hairline text-xs text-muted text-center">
          Seluruh varian Stitch Zine &amp; Archival Binder menggunakan 4 warna
          cover pastel Concorde/Linen 220 gsm (berlapis papan hardcover khusus
          Binder) serta kertas foto matte dua sisi 120 gsm, gratis ongkir
          se-Indonesia.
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
              <strong>{outOfStockNotice.productName}</strong> sedang tidak
              tersedia saat ini. Silakan pilih warna cover lain yang masih
              tersedia atau hubungi kami untuk jadwal <em>restock</em>.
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
