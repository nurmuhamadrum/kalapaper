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
  Sparkles,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { BlurImage } from "@/components/BlurImage";
import { BrandEmblem } from "@/components/BrandLogo";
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

function getCatalogBookImage(
  size: string,
  pageCount: number,
  color: CoverColorId,
  viewMode: "cover" | "open" | "full"
): string {
  const prefix = size === "A6" ? "zine-a6" : "zine";
  if (viewMode === "full") {
    return `/images/catalog/${prefix}-cover-full-v5.jpg`;
  }
  const safeColor = BUILT_IN_COVER_COLOR_IDS.has(color) ? color : "kuning";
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

/**
 * Visual mockup editorial untuk seri Archival Binder (Post-Bound / 6-Ring)
 * & Refill Pack ketika foto studio (`image_url`) belum diunggah di Admin Panel.
 */
function BinderCardMockup({
  bindingType,
  size,
  pageCount,
  coverHex,
  hardwareColor,
  isOutOfStock,
}: {
  bindingType: BindingType;
  size: string;
  pageCount: number;
  coverHex: string;
  hardwareColor: HardwareColorId;
  isOutOfStock: boolean;
}) {
  const hardwareMeta = getHardwareColorMeta(hardwareColor);
  const isA6 = size === "A6";

  if (bindingType === "refill_pack") {
    return (
      <div
        className={`w-full h-full flex items-center justify-center bg-canvas-mint/75 p-6 transition-transform duration-500 ${
          isOutOfStock ? "grayscale-[45%] opacity-75" : "lg:group-hover:scale-[1.03]"
        }`}
      >
        <div
          className={`relative ${isA6 ? "w-[138px] h-[184px]" : "w-[158px] h-[210px]"}`}
        >
          {/* Back stacked sheets */}
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-2.5 translate-y-2 rounded-[6px] bg-canvas border border-hairline shadow-xs"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-1.5 translate-y-1 rounded-[6px] bg-surface-soft border border-hairline"
          />
          {/* Front matte sheet with binder punch holes */}
          <div className="relative w-full h-full rounded-[6px] bg-canvas border border-ink/25 shadow-[0_12px_26px_rgba(30,77,54,0.12)] flex flex-col justify-between p-4 pl-7">
            {/* Punch holes on left margin */}
            <div
              aria-hidden="true"
              className="absolute left-2.5 top-5 bottom-5 flex flex-col justify-between items-center"
            >
              {[0, 1, 2, 3, 4, 5].map((hole) => (
                <span
                  key={hole}
                  className="w-2 h-2 rounded-full bg-canvas-mint border border-ink/25"
                />
              ))}
            </div>

            <div className="space-y-1">
              <span className="inline-block rounded-full bg-surface-soft border border-hairline px-2 py-0.5 text-[9px] font-mono font-semibold uppercase tracking-wider text-ink">
                Refill Pack
              </span>
              <p className="font-display text-sm font-bold text-ink leading-tight">
                {size} · {pageCount} Hal
              </p>
              <p className="text-[10px] text-muted leading-snug">
                Matte 120 gsm · Siap pasang ke Binder
              </p>
            </div>

            {/* Subtle editorial photo grid illustration */}
            <div className="grid grid-cols-2 gap-1.5 my-1">
              <div className="aspect-[4/3] rounded-[3px] bg-canvas-mint border border-hairline" />
              <div className="aspect-[4/3] rounded-[3px] bg-surface-soft border border-hairline" />
              <div className="col-span-2 aspect-[16/7] rounded-[3px] bg-canvas-mint/80 border border-hairline" />
            </div>

            <div className="flex items-center justify-between text-[9px] font-mono text-muted">
              <span>TANPA COVER</span>
              <BrandEmblem className="w-3.5 h-3.5 opacity-80" theme="print" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isPostBound = bindingType === "post_bound_binder";

  return (
    <div
      className={`w-full h-full flex items-center justify-center bg-canvas-mint/65 p-6 transition-transform duration-500 ${
        isOutOfStock ? "grayscale-[45%] opacity-75" : "lg:group-hover:scale-[1.03]"
      }`}
    >
      <div
        className={`relative ${isA6 ? "w-[144px] h-[192px]" : "w-[166px] h-[218px]"}`}
      >
        {/* Hardcover thick page block shadow */}
        <div
          aria-hidden="true"
          className="absolute inset-y-1.5 -right-2 left-3 rounded-r-[6px] bg-canvas border border-ink/20 shadow-sm"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-0.5 -right-1 left-2 rounded-r-[7px] bg-surface-soft border border-ink/20"
        />

        {/* Hardcover front board */}
        <div
          className="relative w-full h-full rounded-[6px] border border-ink/30 shadow-[0_14px_28px_rgba(30,77,54,0.16)] flex flex-col justify-between overflow-hidden"
          style={{ backgroundColor: coverHex }}
        >
          {/* Spine hinge & binding hardware */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-7 bg-ink/[0.07] border-r border-ink/15 flex flex-col justify-between items-center py-6"
          >
            {isPostBound ? (
              <>
                <span
                  className="w-3.5 h-3.5 rounded-full border shadow-xs flex items-center justify-center"
                  style={{
                    backgroundColor: hardwareMeta.hex,
                    borderColor: hardwareMeta.ringHex,
                  }}
                >
                  <span className="w-2 h-[1px] bg-canvas/70 rotate-45 block" />
                </span>
                <span
                  className="w-3.5 h-3.5 rounded-full border shadow-xs flex items-center justify-center"
                  style={{
                    backgroundColor: hardwareMeta.hex,
                    borderColor: hardwareMeta.ringHex,
                  }}
                >
                  <span className="w-2 h-[1px] bg-canvas/70 rotate-45 block" />
                </span>
              </>
            ) : (
              <div className="flex flex-col justify-between h-full py-0.5">
                {[0, 1, 2, 3, 4, 5].map((ring) => (
                  <span
                    key={ring}
                    className="w-4 h-2 -ml-3 rounded-full border-[1.5px] border-ink/60 bg-canvas/85 shadow-2xs"
                  />
                ))}
              </div>
            )}
          </div>

          {/* Front cover typography preview */}
          <div className="pl-10 pr-4 pt-5 space-y-1.5 text-left">
            <span className="inline-block text-[9px] font-mono uppercase tracking-[0.14em] text-ink/75">
              {isPostBound ? "Post-Bound Archival" : "6-Ring Archival"}
            </span>
            <p className="font-display text-base font-bold text-ink leading-tight">
              Archival Album
            </p>
            <p className="text-[10px] text-ink/75 leading-snug">
              Hardcover · {pageCount} Hal · Refillable
            </p>
          </div>

          {/* Bottom emblem */}
          <div className="pl-10 pr-4 pb-4 flex items-center justify-between">
            <span className="text-[9px] font-mono text-ink/70 uppercase">
              {size} · 220 gsm
            </span>
            <BrandEmblem className="w-4 h-4 opacity-90" theme="print" />
          </div>
        </div>
      </div>
    </div>
  );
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
    isSaddleStitch &&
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
  const useBinderMockup = !hasCustomImage && !isSaddleStitch;
  const bookImageSrc = hasCustomImage
    ? customSrc
    : getCatalogBookImage(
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
        {useBinderMockup ? (
          <BinderCardMockup
            bindingType={bindingType}
            size={product.size}
            pageCount={product.page_count}
            coverHex={selectedColorObj?.hex || "#D4D49E"}
            hardwareColor={selectedHardware}
            isOutOfStock={isOutOfStock}
          />
        ) : hasCustomImage && !isLocalCustomSrc ? (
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
              isSaddleStitch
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
            <>
              <span className="rounded-full bg-ink text-on-dark px-2.5 py-0.5 text-[10px] font-semibold">
                Hardcover
              </span>
              <span className="rounded-full bg-canvas/95 border border-ink/25 text-ink px-2.5 py-0.5 text-[10px] font-semibold">
                Refillable
              </span>
            </>
          )}

          {!isOutOfStock && isRefillPack && (
            <span className="rounded-full bg-primary text-on-primary border border-ink/30 px-2.5 py-0.5 text-[10px] font-semibold">
              Isi Ulang · Tanpa Cover
            </span>
          )}

          {!isOutOfStock &&
            !isRefillPack &&
            (isPopular ||
              (product.badge &&
                product.badge !== "Hardcover" &&
                product.badge !== "Refillable")) && (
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

      {/* Media Toggle Pill (for Saddle-Stitch Zine) OR Series Pill (for Binder / Refill) */}
      {isSaddleStitch && isZineLike && !hasCustomImage ? (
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
        <div className="flex justify-center mt-3.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink bg-surface-soft border border-hairline px-3 py-1 rounded-full">
            {isPostBound && "Chicago Screw · Baut Buku"}
            {bindingType === "ring_binder_6" && "Mekanisme 6-Ring Logam"}
            {isRefillPack && "Halaman Isi Matte 120 gsm"}
            {isSaddleStitch && getProductCategoryLabel(product.category)}
          </span>
        </div>
      )}

      {/* Centered Title, Price, Spec Summary & Swatches */}
      <div className="pt-3.5 text-center space-y-1.5 flex-1 flex flex-col justify-between">
        <div className="space-y-1.5">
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

          {/* Ringkasan keunggulan singkat khusus seri Binder & Refill */}
          {(isBinder || isRefillPack) && (
            <p className="text-[11px] text-muted leading-relaxed px-1">
              {bindingMeta.specSummary}
            </p>
          )}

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

          {/* Hardware (Chicago Screw) Swatches khusus Post-Bound Binder */}
          {isPostBound && (
            <div className="pt-1 flex items-center justify-center gap-2">
              <span className="text-[10px] font-semibold text-muted">
                Baut:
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
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border transition-colors cursor-pointer ${
                        active
                          ? "bg-canvas-mint border-ink text-ink"
                          : "bg-surface-soft border-hairline text-muted hover:border-ink/40"
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border shrink-0"
                        style={{
                          backgroundColor: hw.hex,
                          borderColor: hw.ringHex,
                        }}
                      />
                      <span>{hw.shortName}</span>
                    </button>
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
    <section id="katalog" className="bg-canvas py-20 sm:py-24 scroll-mt-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas-mint border border-ink/15 px-3 py-1 text-xs font-semibold text-ink">
              Katalog Produk · 2 Seri Utama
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
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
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

        {/* Contextual Series Info Strip */}
        <div className="mb-8 rounded-[18px] bg-surface-soft border border-hairline px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {selectedSeries === "stitch_zine" && (
            <div className="flex items-start sm:items-center gap-2.5 text-xs text-ink">
              <Sparkles className="w-4 h-4 text-ink shrink-0 mt-0.5 sm:mt-0" />
              <p className="leading-relaxed">
                <strong>Seri Stitch Zine (Jilid Jahit Benang)</strong> — Buku
                saku ringkas 24/32 halaman, softcover Concorde/Linen 220 gsm,
                sekali jadi untuk perjalanan singkat atau kado personal.
              </p>
            </div>
          )}

          {selectedSeries === "binder" && (
            <>
              <div className="flex items-start sm:items-center gap-2.5 text-xs text-ink">
                <Sparkles className="w-4 h-4 text-ink shrink-0 mt-0.5 sm:mt-0" />
                <p className="leading-relaxed">
                  <strong>Seri Archival Binder (Post-Bound &amp; 6-Ring)</strong>{" "}
                  — Kapasitas besar 40–60 halaman, <strong>hardcover</strong>{" "}
                  Concorde/Linen 220 gsm, bebas <em>paper creep</em>, buka rata,
                  dan <strong>refillable</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOverrideSeries("refill_pack");
                  setActiveSlide(0);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-canvas border border-ink/25 hover:border-ink px-3.5 py-1.5 text-[11px] font-semibold text-ink transition-colors shrink-0 cursor-pointer self-start sm:self-auto"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Sudah punya Binder? Pesan Refill Pack</span>
              </button>
            </>
          )}

          {selectedSeries === "refill_pack" && (
            <>
              <div className="flex items-start sm:items-center gap-2.5 text-xs text-ink">
                <RefreshCw className="w-4 h-4 text-ink shrink-0 mt-0.5 sm:mt-0" />
                <p className="leading-relaxed">
                  <strong>Refill Pack (Khusus Pengguna Binder)</strong> — Cetak
                  20 halaman foto tambahan tanpa cover pada kertas foto matte
                  dua sisi 120 gsm. Sudah dilubangi siap pasang untuk A6 maupun
                  A5.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOverrideSeries("binder");
                  setActiveSlide(0);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-canvas border border-ink/25 hover:border-ink px-3.5 py-1.5 text-[11px] font-semibold text-ink transition-colors shrink-0 cursor-pointer self-start sm:self-auto"
              >
                <span>Belum punya Binder? Lihat Seri Binder</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </>
          )}

          {selectedSeries === "all" && (
            <>
              <div className="flex items-start sm:items-center gap-2.5 text-xs text-ink">
                <BookOpen className="w-4 h-4 text-ink shrink-0 mt-0.5 sm:mt-0" />
                <p className="leading-relaxed">
                  {canLimitAllTab && !isAllExpanded ? (
                    <>
                      Menampilkan <strong>{displayedProducts.length} produk unggulan</strong>{" "}
                      perwakilan tiap lini (Stitch Zine, Post-Bound, 6-Ring &amp; Refill). Klik
                      tab seri di atas untuk melihat semua ukuran &amp; halaman.
                    </>
                  ) : (
                    <>
                      Pilih <strong>Stitch Zine</strong> (24/32 Hal, jahit benang) untuk format
                      ringkas, atau <strong>Archival Binder</strong> (40–60 Hal, hardcover) yang
                      bisa ditambah halaman kapan saja dengan <strong>Refill Pack</strong>.
                    </>
                  )}
                </p>
              </div>
              <a
                href="#perbandingan-seri"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink hover:underline underline-offset-4 shrink-0 self-start sm:self-auto"
              >
                <span>Bandingkan Seri</span>
                <ArrowRight className="w-3 h-3" />
              </a>
            </>
          )}
        </div>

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
