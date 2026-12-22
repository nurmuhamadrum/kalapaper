"use client";

import React, { useState } from "react";
import { ImagePlus } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { getHardwareColorMeta, normalizeBindingType } from "@/lib/catalog";
import {
  getPhotoFilterCss,
  isLooseLeafBinding,
  type StudioPhoto,
} from "@/lib/studio/imposition";
import type {
  BindingType,
  HardwareColorId,
  LayoutThemeId,
  PageLayoutConfig,
  PhotoFitMode,
  PhotoSlotConfig,
  ZineSize,
} from "@/types/database";

interface ZinePageRendererProps {
  page: PageLayoutConfig;
  theme: LayoutThemeId;
  size: ZineSize;
  photoMap: Record<string, StudioPhoto>;
  side: "left" | "right";
  mode: "editor" | "print" | "thumb";
  bindingType?: BindingType | string | null;
  hardwareColor?: HardwareColorId | null;
  showGlobalPageNumbers?: boolean;
  showSafetyGuides?: boolean;
  showPrintPunchMarks?: boolean;
  isPageSelected?: boolean;
  selectedSlotIndex?: number | null;
  onSelectPage?: () => void;
  onSelectSlot?: (slotIndex: number) => void;
  onDropPhotoOnSlot?: (slotIndex: number, photoId: string) => void;
}

function getFilterStyle(filter: PhotoSlotConfig["filter"]): string | undefined {
  return getPhotoFilterCss(filter);
}

interface StudioSlotImageProps {
  src: string;
  alt: string;
  isPrint: boolean;
  className: string;
  style?: React.CSSProperties;
}

function StudioSlotImage({
  src,
  alt,
  isPrint,
  className,
  style,
}: StudioSlotImageProps) {
  const [loaded, setLoaded] = useState(isPrint);

  return (
    <>
      {!isPrint && !loaded && (
        <div className="absolute inset-0 bg-ivory/90 animate-pulse pointer-events-none" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        draggable={false}
        loading={isPrint ? "eager" : "lazy"}
        decoding={isPrint ? "sync" : "async"}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`${className} ${
          isPrint
            ? ""
            : `transition-opacity duration-200 ${loaded ? "opacity-100" : "opacity-0"}`
        }`}
        style={style}
      />
    </>
  );
}

function FilmSprocketBars() {
  return (
    <>
      <div className="absolute left-[2.6%] top-[4%] bottom-[4%] w-[3.2%] flex flex-col justify-between pointer-events-none">
        {Array.from({ length: 9 }).map((_, idx) => (
          <span key={idx} className="w-full h-[5%] bg-white rounded-[1px]" />
        ))}
      </div>
      <div className="absolute right-[2.6%] top-[4%] bottom-[4%] w-[3.2%] flex flex-col justify-between pointer-events-none">
        {Array.from({ length: 9 }).map((_, idx) => (
          <span key={idx} className="w-full h-[5%] bg-white rounded-[1px]" />
        ))}
      </div>
    </>
  );
}

export function ZinePageRenderer({
  page,
  theme,
  size,
  photoMap,
  side,
  mode,
  bindingType,
  hardwareColor,
  showGlobalPageNumbers = true,
  showSafetyGuides = false,
  showPrintPunchMarks = false,
  isPageSelected = false,
  selectedSlotIndex = null,
  onSelectPage,
  onSelectSlot,
  onDropPhotoOnSlot,
}: ZinePageRendererProps) {
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);

  const isPrint = mode === "print";
  const isThumb = mode === "thumb";
  const isInteractive = mode === "editor";
  const compactScale = size === "A6";
  const normalizedBinding = normalizeBindingType(bindingType);
  const isLooseLeaf = isLooseLeafBinding(normalizedBinding);
  const isPostBound = normalizedBinding === "post_bound_binder";
  const isRingBinder = normalizedBinding === "ring_binder_6";
  const hardwareMeta = getHardwareColorMeta(hardwareColor);

  const isFilmThemeInnerPage =
    theme === "film_strip" &&
    (page.template === "single_editorial" ||
      page.template === "landscape_editorial" ||
      page.template === "two_stack" ||
      page.template === "two_grid");

  // Gutter padding: Saddle-Stitch 7.5%, sedangkan Binder & Refill Pack 13% untuk zona aman lubang baut/ring
  const isFullEdgeTemplate =
    page.template === "full_bleed" ||
    page.template === "film_strip" ||
    page.template === "panorama_left" ||
    page.template === "panorama_right" ||
    isFilmThemeInnerPage;

  const innerBindingPadding = isLooseLeaf ? "13%" : "7.5%";
  const marginXStyle: React.CSSProperties = isFullEdgeTemplate
    ? {}
    : {
        paddingLeft: side === "right" ? innerBindingPadding : "6%",
        paddingRight: side === "left" ? innerBindingPadding : "6%",
        paddingTop: "6.5%",
        paddingBottom: "7%",
      };

  const renderSlot = (
    slotIndex: number,
    frameClassName: string,
    frameStyle?: React.CSSProperties,
    isDarkFrame = false
  ) => {
    const slot: PhotoSlotConfig = page.slots[slotIndex] ?? {
      photoId: null,
      zoom: 100,
      posX: 50,
      posY: 50,
      rotation: 0,
      filter: "none",
    };

    const photo = slot.photoId ? photoMap[slot.photoId] : undefined;
    const isSlotSelected = isInteractive && isPageSelected && selectedSlotIndex === slotIndex;
    const isDragTarget = isInteractive && dragOverSlot === slotIndex;

    const fitMode: PhotoFitMode =
      slot.fit ?? (page.template === "landscape_editorial" ? "contain" : "cover");
    const isQuarterTurn = slot.rotation === 90 || slot.rotation === 270;
    const fitClass = fitMode === "contain" ? "object-contain" : "object-cover";

    const slotBgClass = !photo
      ? ""
      : fitMode === "contain"
        ? isDarkFrame
          ? "bg-neutral-900"
          : "bg-transparent"
        : isDarkFrame
          ? "bg-neutral-900"
          : "bg-neutral-100";

    return (
      <div
        key={slotIndex}
        role={isInteractive ? "button" : undefined}
        tabIndex={isInteractive ? 0 : undefined}
        style={{ ...frameStyle, containerType: "size" }}
        onClick={(e) => {
          if (!isInteractive) return;
          e.stopPropagation();
          onSelectPage?.();
          onSelectSlot?.(slotIndex);
        }}
        onKeyDown={(e) => {
          if (!isInteractive) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelectPage?.();
            onSelectSlot?.(slotIndex);
          }
        }}
        onDragOver={(e) => {
          if (!isInteractive) return;
          e.preventDefault();
          setDragOverSlot(slotIndex);
        }}
        onDragLeave={() => {
          if (!isInteractive) return;
          setDragOverSlot((prev) => (prev === slotIndex ? null : prev));
        }}
        onDrop={(e) => {
          if (!isInteractive) return;
          e.preventDefault();
          setDragOverSlot(null);
          const droppedPhotoId = e.dataTransfer.getData("text/kalapaper-photo-id");
          if (droppedPhotoId) {
            onSelectPage?.();
            onSelectSlot?.(slotIndex);
            onDropPhotoOnSlot?.(slotIndex, droppedPhotoId);
          }
        }}
        className={`relative overflow-hidden transition-all ${frameClassName} ${slotBgClass} ${
          isInteractive ? "cursor-pointer" : ""
        } ${
          isDragTarget
            ? "ring-2 ring-turmeric ring-offset-1"
            : isSlotSelected
              ? "ring-2 ring-pine ring-offset-1"
              : isInteractive
                ? "hover:ring-1 hover:ring-pine/50"
                : ""
        }`}
      >
        {photo ? (
          isQuarterTurn ? (
            <StudioSlotImage
              key={photo.url}
              src={photo.url}
              alt={photo.name}
              isPrint={isPrint}
              className={`${fitClass} select-none pointer-events-none`}
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                width: "100cqh",
                height: "100cqw",
                maxWidth: "none",
                maxHeight: "none",
                objectPosition: `${slot.posX}% ${slot.posY}%`,
                transform: `translate(-50%, -50%) rotate(${slot.rotation}deg) scale(${slot.zoom / 100})`,
                filter: getFilterStyle(slot.filter),
              }}
            />
          ) : (
            <StudioSlotImage
              key={photo.url}
              src={photo.url}
              alt={photo.name}
              isPrint={isPrint}
              className={`w-full h-full ${fitClass} select-none pointer-events-none`}
              style={{
                objectPosition: `${slot.posX}% ${slot.posY}%`,
                transform: `scale(${slot.zoom / 100}) rotate(${slot.rotation}deg)`,
                filter: getFilterStyle(slot.filter),
              }}
            />
          )
        ) : (
          <div
            className={`w-full h-full flex flex-col items-center justify-center text-center p-2 ${
              isPrint
                ? "bg-transparent"
                : "bg-ivory/80 border border-dashed border-pine/30 text-pine/60"
            }`}
          >
            {!isPrint && !isThumb && (
              <>
                <ImagePlus className="w-5 h-5 mb-1 opacity-70" />
                <span className="text-[10px] font-medium leading-tight">
                  Klik / tarik foto ke Slot {slotIndex + 1}
                </span>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderPanoramaHalf = (half: "left" | "right") => {
    const slot: PhotoSlotConfig = page.slots[0] ?? {
      photoId: null,
      zoom: 100,
      posX: 50,
      posY: 50,
      rotation: 0,
      filter: "none",
    };
    const photo = slot.photoId ? photoMap[slot.photoId] : undefined;
    const isSlotSelected = isInteractive && isPageSelected && selectedSlotIndex === 0;
    const isDragTarget = isInteractive && dragOverSlot === 0;

    return (
      <div
        role={isInteractive ? "button" : undefined}
        tabIndex={isInteractive ? 0 : undefined}
        onClick={(e) => {
          if (!isInteractive) return;
          e.stopPropagation();
          onSelectPage?.();
          onSelectSlot?.(0);
        }}
        onKeyDown={(e) => {
          if (!isInteractive) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelectPage?.();
            onSelectSlot?.(0);
          }
        }}
        onDragOver={(e) => {
          if (!isInteractive) return;
          e.preventDefault();
          setDragOverSlot(0);
        }}
        onDragLeave={() => {
          if (!isInteractive) return;
          setDragOverSlot((prev) => (prev === 0 ? null : prev));
        }}
        onDrop={(e) => {
          if (!isInteractive) return;
          e.preventDefault();
          setDragOverSlot(null);
          const droppedPhotoId = e.dataTransfer.getData("text/kalapaper-photo-id");
          if (droppedPhotoId) {
            onSelectPage?.();
            onSelectSlot?.(0);
            onDropPhotoOnSlot?.(0, droppedPhotoId);
          }
        }}
        className={`relative w-full h-full overflow-hidden ${
          isInteractive ? "cursor-pointer" : ""
        } ${
          isDragTarget
            ? "ring-2 ring-inset ring-turmeric"
            : isSlotSelected
              ? "ring-2 ring-inset ring-pine"
              : ""
        }`}
      >
        {photo ? (
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: half === "left" ? "0%" : "-100%",
              width: "200%",
              overflow: "hidden",
            }}
          >
            <StudioSlotImage
              key={photo.url}
              src={photo.url}
              alt={photo.name}
              isPrint={isPrint}
              className="w-full h-full object-cover select-none pointer-events-none"
              style={{
                objectPosition: `${slot.posX}% ${slot.posY}%`,
                transform: `scale(${slot.zoom / 100})`,
                filter: getFilterStyle(slot.filter),
              }}
            />
          </div>
        ) : (
          <div
            className={`w-full h-full flex flex-col items-center justify-center text-center p-3 ${
              isPrint
                ? "bg-transparent"
                : "bg-ivory/80 border border-dashed border-pine/30 text-pine/65"
            }`}
          >
            {!isPrint && !isThumb && (
              <>
                <ImagePlus className="w-5 h-5 mb-1 opacity-70" />
                <span className="text-[10px] font-medium">
                  Panorama ({half === "left" ? "Paruh Kiri" : "Paruh Kanan"}) — tarik
                  foto horizontal ke sini
                </span>
              </>
            )}
          </div>
        )}

        {page.caption?.trim() && !isThumb && (
          <div
            className={`pointer-events-none absolute bottom-[4%] ${
              half === "left" ? "left-[6%]" : "right-[6%]"
            }`}
          >
            <span
              className={`bg-white/90 text-[#1E4D36] px-2.5 py-1 font-serif italic shadow-xs ${
                compactScale ? "text-[7px]" : "text-[8.5px]"
              }`}
            >
              {page.caption}
            </span>
          </div>
        )}
      </div>
    );
  };

  const renderPageNumber = () => {
    if (
      !showGlobalPageNumbers ||
      !page.showPageNumber ||
      page.template === "full_bleed" ||
      page.template === "panorama_left" ||
      page.template === "panorama_right" ||
      page.template === "title_page" ||
      page.template === "closing_note" ||
      page.template === "blank" ||
      isThumb
    ) {
      return null;
    }

    const isFilm = page.template === "film_strip" || isFilmThemeInnerPage;

    return (
      <span
        className={`absolute bottom-[3.2%] font-mono tracking-widest pointer-events-none ${
          compactScale ? "text-[7px]" : "text-[8.5px]"
        } ${
          side === "left" ? "left-[7%]" : "right-[7%]"
        } ${isFilm ? "text-[#E5A91A]/85" : "text-[#2B2B2B]/55"}`}
      >
        {String(page.pageNumber).padStart(2, "0")}
      </span>
    );
  };

  const renderCaption = (extraClass = "") => {
    if (!page.caption?.trim() || isThumb) return null;
    return (
      <p
        className={`font-serif italic text-[#2B2B2B]/80 leading-snug text-center ${
          compactScale ? "text-[7.5px]" : "text-[9px]"
        } ${extraClass}`}
      >
        {page.caption}
      </p>
    );
  };

  const renderBody = () => {
    switch (page.template) {
      case "title_page":
        return (
          <div className="w-full h-full flex flex-col justify-between items-center text-center px-[8%] py-[10%]">
            <div className="flex-1" />
            <div className="space-y-2.5 max-w-[90%]">
              <h2
                className={`font-serif font-bold text-[#1E4D36] leading-tight break-words ${
                  compactScale ? "text-[14px]" : "text-[19px]"
                }`}
              >
                {page.heading || "Untitled Edition"}
              </h2>
              {page.caption?.trim() && (
                <>
                  <div className="w-8 h-px bg-[#1E4D36]/30 mx-auto" />
                  <p
                    className={`font-serif italic text-[#2B2B2B]/75 max-w-[90%] mx-auto leading-relaxed ${
                      compactScale ? "text-[8px]" : "text-[10px]"
                    }`}
                  >
                    {page.caption}
                  </p>
                </>
              )}
            </div>
            <div className="flex-1 flex flex-col justify-end items-center pb-[2%]">
              {!isThumb && (
                <div
                  className={
                    compactScale
                      ? "scale-[0.5] origin-bottom opacity-90"
                      : "scale-[0.6] origin-bottom opacity-90"
                  }
                >
                  <BrandLogo variant="horizontal" showSubtext={false} size="sm" theme="print" />
                </div>
              )}
            </div>
          </div>
        );

      case "quote_page": {
        const quoteText =
          page.caption ||
          "Hal-hal kecil yang sempat kita lihat, lalu kita simpan pelan-pelan di atas kertas.";

        if (theme === "couple_anniversary") {
          return (
            <div className="w-full h-full flex items-center justify-center px-[6%] py-[8%]">
              <div className="w-full h-full border border-[#1E4D36]/20 flex flex-col items-center justify-center text-center px-[10%] py-[8%] relative">
                <div className="pointer-events-none absolute inset-[4px] border border-[#1E4D36]/10" />
                <span
                  className={`uppercase tracking-[0.24em] text-[#1E4D36]/60 ${
                    compactScale ? "text-[6px] mb-2" : "text-[7.5px] mb-3"
                  }`}
                >
                  {page.heading || "Untuk Kita"}
                </span>
                <p
                  className={`font-serif italic text-[#1E4D36] leading-relaxed max-w-[92%] ${
                    compactScale ? "text-[8.5px]" : "text-[11px]"
                  }`}
                >
                  &ldquo;{quoteText}&rdquo;
                </p>
                <span className="w-5 h-px bg-[#E5A91A] mt-3" />
              </div>
            </div>
          );
        }

        if (theme === "film_strip") {
          return (
            <div className="w-full h-full flex flex-col items-center justify-center text-center px-[10%]">
              <span
                className={`font-mono uppercase tracking-[0.22em] text-[#1E4D36]/75 bg-[#E5A91A]/25 px-2 py-0.5 ${
                  compactScale ? "text-[6px] mb-2.5" : "text-[7px] mb-3"
                }`}
              >
                {page.heading || "ROLL NOTE // 35MM"}
              </span>
              <p
                className={`font-serif italic text-[#2B2B2B] leading-relaxed max-w-[88%] ${
                  compactScale ? "text-[8.5px]" : "text-[10.5px]"
                }`}
              >
                &ldquo;{quoteText}&rdquo;
              </p>
              <div className="w-8 h-[1.5px] bg-[#E5A91A] mt-3" />
            </div>
          );
        }

        if (theme === "photo_walk") {
          return (
            <div className="w-full h-full flex flex-col items-center justify-center text-center px-[10%]">
              <span
                className={`font-sans font-semibold uppercase tracking-[0.24em] text-[#1E4D36]/65 ${
                  compactScale ? "text-[6px] mb-2" : "text-[7.5px] mb-2.5"
                }`}
              >
                {page.heading || "Jeda Perjalanan"}
              </span>
              <div className="w-10 border-t border-dashed border-[#1E4D36]/35 mb-3" />
              <p
                className={`font-serif italic text-[#1E4D36] leading-relaxed max-w-[90%] ${
                  compactScale ? "text-[8.5px]" : "text-[11px]"
                }`}
              >
                &ldquo;{quoteText}&rdquo;
              </p>
              <div className="w-10 border-t border-dashed border-[#1E4D36]/35 mt-3" />
            </div>
          );
        }

        return (
          <div className="w-full h-full flex flex-col items-center justify-center text-center px-[11%]">
            <span
              className={`uppercase tracking-[0.24em] text-[#1E4D36]/55 ${
                compactScale ? "text-[6px] mb-2" : "text-[7.5px] mb-2.5"
              }`}
            >
              {page.heading || "Catatan Jeda"}
            </span>
            <div className="w-6 h-px bg-[#1E4D36]/30 mb-3" />
            <p
              className={`font-serif italic text-[#1E4D36]/90 leading-relaxed max-w-[90%] ${
                compactScale ? "text-[8.5px]" : "text-[11px]"
              }`}
            >
              &ldquo;{quoteText}&rdquo;
            </p>
            <span className="w-1 h-1 rounded-full bg-[#E5A91A] mt-3" />
          </div>
        );
      }

      case "closing_note":
        return (
          <div className="w-full h-full flex flex-col justify-between items-center text-center px-[8%] py-[10%]">
            <div className="flex-1" />
            <div className="space-y-2.5 max-w-[88%]">
              {page.heading?.trim() && (
                <p
                  className={`font-serif font-semibold text-[#1E4D36] ${
                    compactScale ? "text-[10px]" : "text-[12.5px]"
                  }`}
                >
                  {page.heading}
                </p>
              )}
              {page.caption?.trim() && (
                <>
                  {page.heading?.trim() && (
                    <div className="w-6 h-px bg-[#1E4D36]/25 mx-auto" />
                  )}
                  <p
                    className={`font-serif italic text-[#2B2B2B]/80 leading-relaxed ${
                      compactScale ? "text-[7.5px]" : "text-[9.5px]"
                    }`}
                  >
                    {page.caption}
                  </p>
                </>
              )}
            </div>
            <div className="flex-1 flex flex-col justify-end items-center pb-[2%]">
              {!isThumb && (
                <div
                  className={
                    compactScale
                      ? "scale-[0.5] origin-bottom opacity-90"
                      : "scale-[0.6] origin-bottom opacity-90"
                  }
                >
                  <BrandLogo variant="horizontal" showSubtext={false} size="sm" theme="print" />
                </div>
              )}
            </div>
          </div>
        );

      case "blank":
        return isInteractive ? (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-[10px] font-mono uppercase tracking-widest text-pine/35 border border-dashed border-pine/20 px-2.5 py-1">
              Halaman Kosong
            </span>
          </div>
        ) : null;

      case "full_bleed":
        return (
          <div className="relative w-full h-full">
            {renderSlot(0, "w-full h-full")}
            {theme === "film_strip" && !isThumb && (
              <span
                className={`pointer-events-none absolute bottom-[3.5%] right-[5%] font-mono tracking-widest text-[#E5A91A]/90 bg-[#1F1F1F]/70 px-1.5 py-0.5 ${
                  compactScale ? "text-[6px]" : "text-[7.5px]"
                }`}
              >
                KALA 400 · {String(page.pageNumber).padStart(2, "0")}A
              </span>
            )}
            {theme === "photo_walk" && !page.caption?.trim() && !isThumb && (
              <span
                className={`pointer-events-none absolute top-[4%] left-[5%] font-mono uppercase tracking-[0.18em] bg-white/85 text-[#1E4D36] px-1.5 py-0.5 ${
                  compactScale ? "text-[5.5px]" : "text-[6.5px]"
                }`}
              >
                LOG {String(page.pageNumber).padStart(2, "0")}
              </span>
            )}
            {page.caption?.trim() && !isThumb && (
              <div className="absolute bottom-[4%] left-[6%] right-[6%] pointer-events-none flex justify-center">
                <span
                  className={`bg-white/90 text-[#1E4D36] px-2.5 py-1 font-serif italic shadow-xs ${
                    compactScale ? "text-[7px]" : "text-[8.5px]"
                  }`}
                >
                  {page.caption}
                </span>
              </div>
            )}
          </div>
        );

      case "single_editorial":
        if (theme === "film_strip") {
          const frameLabel = `${String(page.pageNumber).padStart(2, "0")}A`;
          return (
            <div className="w-full h-full bg-[#1F1F1F] px-[9%] py-[6%] flex flex-col justify-between relative">
              <FilmSprocketBars />
              <div className="flex items-center justify-between text-[#E5A91A] font-mono text-[6.5px] tracking-widest opacity-85">
                <span>KODAK / KALA 400</span>
                <span>{frameLabel}</span>
              </div>
              {renderSlot(0, "w-full flex-1 min-h-0 my-[3%]", undefined, true)}
              {page.caption?.trim() && !isThumb ? (
                <p className="font-serif italic text-white/85 text-[7.5px] text-center truncate">
                  {page.caption}
                </p>
              ) : (
                <div className="h-[2%]" />
              )}
            </div>
          );
        }

        if (theme === "photo_walk") {
          return (
            <div className="w-full h-full flex flex-col justify-between gap-[2.5%]">
              {!isThumb && (
                <div className="flex items-center justify-between text-[#1E4D36]/60 font-mono text-[6.5px] tracking-[0.2em] border-b border-dashed border-[#1E4D36]/25 pb-1 shrink-0">
                  <span>WALK LOG</span>
                  <span>#{String(page.pageNumber).padStart(2, "0")}</span>
                </div>
              )}
              {renderSlot(0, "w-full flex-1 min-h-0")}
              {renderCaption("shrink-0 pt-0.5")}
            </div>
          );
        }

        if (theme === "couple_anniversary") {
          return (
            <div className="w-full h-full flex flex-col justify-center">
              <div className="w-full h-full border border-[#1E4D36]/18 bg-white p-[4%] flex flex-col gap-[3%]">
                {renderSlot(0, "w-full flex-1 min-h-0")}
                <div className="w-6 h-px bg-[#E5A91A]/75 mx-auto shrink-0" />
                {renderCaption("shrink-0")}
              </div>
            </div>
          );
        }

        return (
          <div className="w-full h-full flex flex-col justify-center gap-[3.5%]">
            {renderSlot(0, "w-full flex-1 min-h-0")}
            {renderCaption("shrink-0 pt-0.5")}
          </div>
        );

      case "landscape_editorial": {
        const slot0 = page.slots[0];
        const photo0 = slot0?.photoId ? photoMap[slot0.photoId] : undefined;
        const landscapeRatio =
          photo0?.aspectRatio && photo0.aspectRatio > 1.08
            ? Math.min(1.85, Math.max(1.25, photo0.aspectRatio))
            : 1.5;

        if (theme === "film_strip") {
          const frameLabel = `${String(page.pageNumber).padStart(2, "0")}A`;
          return (
            <div className="w-full h-full bg-[#1F1F1F] px-[9%] py-[6%] flex flex-col justify-between relative">
              <FilmSprocketBars />
              <div className="flex items-center justify-between text-[#E5A91A] font-mono text-[6.5px] tracking-widest opacity-85">
                <span>KALA 400 · WIDE</span>
                <span>{frameLabel}</span>
              </div>
              <div className="my-auto flex flex-col justify-center gap-[3%]">
                {renderSlot(
                  0,
                  "w-full shrink-0",
                  { aspectRatio: String(landscapeRatio) },
                  true
                )}
              </div>
              {page.caption?.trim() && !isThumb ? (
                <p className="font-serif italic text-white/85 text-[7.5px] text-center truncate">
                  {page.caption}
                </p>
              ) : (
                <div className="h-[2%]" />
              )}
            </div>
          );
        }

        if (theme === "photo_walk") {
          return (
            <div className="w-full h-full flex flex-col justify-center gap-[3.5%]">
              {!isThumb && (
                <div className="flex items-center justify-between text-[#1E4D36]/60 font-mono text-[6.5px] tracking-[0.2em] border-b border-dashed border-[#1E4D36]/25 pb-1 shrink-0">
                  <span>WALK LOG · WIDE</span>
                  <span>#{String(page.pageNumber).padStart(2, "0")}</span>
                </div>
              )}
              {renderSlot(0, "w-full shrink-0", {
                aspectRatio: String(landscapeRatio),
              })}
              <div className="w-10 border-t border-dashed border-[#1E4D36]/25 mx-auto shrink-0" />
              {renderCaption("shrink-0")}
            </div>
          );
        }

        if (theme === "couple_anniversary") {
          return (
            <div className="w-full h-full flex flex-col items-center justify-center">
              <div className="w-full border border-[#1E4D36]/18 bg-white p-[4.5%] flex flex-col items-center gap-[4%]">
                {renderSlot(0, "w-full shrink-0", {
                  aspectRatio: String(landscapeRatio),
                })}
                <div className="w-6 h-px bg-[#E5A91A]/75 shrink-0" />
                {renderCaption("shrink-0")}
              </div>
            </div>
          );
        }

        return (
          <div className="w-full h-full flex flex-col items-center justify-center gap-[4%]">
            {renderSlot(0, "w-full shrink-0", {
              aspectRatio: String(landscapeRatio),
            })}
            <div className="h-[1px] w-8 bg-[#1E4D36]/20 shrink-0" />
            {renderCaption("shrink-0")}
          </div>
        );
      }

      case "panorama_left":
        return renderPanoramaHalf("left");

      case "panorama_right":
        return renderPanoramaHalf("right");

      case "polaroid_note": {
        const slot0 = page.slots[0];
        const photo0 = slot0?.photoId ? photoMap[slot0.photoId] : undefined;
        const isLandscapePolaroid =
          photo0?.orientation === "landscape" &&
          (slot0?.rotation === 0 || slot0?.rotation === 180 || slot0?.rotation === undefined);

        if (isLandscapePolaroid) {
          const ratio =
            photo0?.aspectRatio && photo0.aspectRatio > 1.08
              ? Math.min(1.85, Math.max(1.25, photo0.aspectRatio))
              : 1.5;
          return (
            <div className="w-full h-full flex flex-col items-center justify-center">
              <div className="w-full bg-white border border-[#1E4D36]/15 p-[4.5%] pb-[9%] flex flex-col shadow-xs">
                {renderSlot(0, "w-full shrink-0", {
                  aspectRatio: String(ratio),
                })}
                <div className="pt-[8%] min-h-[14%] flex items-center justify-center">
                  {page.caption?.trim() ? (
                    renderCaption()
                  ) : isInteractive && !isThumb ? (
                    <span className="text-[9px] italic text-muted/45">
                      Catatan momen...
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          );
        }

        return (
          <div className="w-full h-full flex flex-col items-center justify-center">
            <div className="w-full h-[88%] bg-white border border-[#1E4D36]/15 p-[4.5%] pb-[14%] flex flex-col shadow-xs">
              {renderSlot(0, "w-full flex-1 min-h-0")}
              <div className="pt-[6%] min-h-[14%] flex items-center justify-center">
                {page.caption?.trim() ? (
                  renderCaption()
                ) : isInteractive && !isThumb ? (
                  <span className="text-[9px] italic text-muted/45">
                    Catatan momen...
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        );
      }

      case "two_stack":
        if (theme === "film_strip") {
          const frameA = `${String(page.pageNumber * 2 - 1).padStart(2, "0")}A`;
          const frameB = `${String(page.pageNumber * 2).padStart(2, "0")}A`;
          return (
            <div className="w-full h-full bg-[#1F1F1F] px-[9%] py-[6%] flex flex-col justify-between relative">
              <FilmSprocketBars />
              <div className="flex items-center justify-between text-[#E5A91A] font-mono text-[6.5px] tracking-widest opacity-85">
                <span>KODAK / KALA 400</span>
                <span>{frameA}</span>
              </div>
              {renderSlot(0, "w-full flex-1 min-h-0 my-[3%]", undefined, true)}
              <div className="flex items-center justify-between text-[#E5A91A] font-mono text-[6.5px] tracking-widest opacity-85">
                <span>KALAPAPER 35MM</span>
                <span>{frameB}</span>
              </div>
              {renderSlot(1, "w-full flex-1 min-h-0 my-[3%]", undefined, true)}
              {page.caption?.trim() && !isThumb ? (
                <p className="font-serif italic text-white/85 text-[7.5px] text-center truncate">
                  {page.caption}
                </p>
              ) : (
                <div className="h-[2%]" />
              )}
            </div>
          );
        }

        if (theme === "couple_anniversary") {
          return (
            <div className="w-full h-full border border-[#1E4D36]/18 bg-white p-[4%] flex flex-col gap-[3%]">
              {renderSlot(0, "w-full flex-1 min-h-0")}
              {renderSlot(1, "w-full flex-1 min-h-0")}
              {renderCaption("shrink-0")}
            </div>
          );
        }

        if (theme === "photo_walk") {
          return (
            <div className="w-full h-full flex flex-col gap-[2.5%]">
              {!isThumb && (
                <div className="flex items-center justify-between text-[#1E4D36]/60 font-mono text-[6.5px] tracking-[0.2em] border-b border-dashed border-[#1E4D36]/25 pb-1 shrink-0">
                  <span>WALK LOG · PAIR</span>
                  <span>#{String(page.pageNumber).padStart(2, "0")}</span>
                </div>
              )}
              {renderSlot(0, "w-full flex-1 min-h-0")}
              {renderSlot(1, "w-full flex-1 min-h-0")}
              {renderCaption("shrink-0")}
            </div>
          );
        }

        return (
          <div className="w-full h-full flex flex-col gap-[3%]">
            {renderSlot(0, "w-full flex-1 min-h-0")}
            {renderSlot(1, "w-full flex-1 min-h-0")}
            {renderCaption("shrink-0")}
          </div>
        );

      case "two_grid":
        if (theme === "photo_walk") {
          return (
            <div className="w-full h-full flex flex-col gap-[2.5%]">
              {!isThumb && (
                <div className="flex items-center justify-between text-[#1E4D36]/60 font-mono text-[6.5px] tracking-[0.2em] border-b border-dashed border-[#1E4D36]/25 pb-1 shrink-0">
                  <span>WALK LOG · DUO</span>
                  <span>#{String(page.pageNumber).padStart(2, "0")}</span>
                </div>
              )}
              <div className="w-full flex-1 min-h-0 grid grid-cols-2 gap-[3%]">
                {renderSlot(0, "w-full h-full")}
                {renderSlot(1, "w-full h-full")}
              </div>
              {renderCaption("shrink-0")}
            </div>
          );
        }

        return (
          <div className="w-full h-full flex flex-col gap-[3%]">
            <div className="w-full flex-1 min-h-0 grid grid-cols-2 gap-[3%]">
              {renderSlot(0, "w-full h-full")}
              {renderSlot(1, "w-full h-full")}
            </div>
            {renderCaption("shrink-0")}
          </div>
        );

      case "film_strip": {
        const frameA = `${String(page.pageNumber * 2 - 1).padStart(2, "0")}A`;
        const frameB = `${String(page.pageNumber * 2).padStart(2, "0")}A`;
        return (
          <div className="w-full h-full bg-[#1F1F1F] px-[9%] py-[6%] flex flex-col justify-between relative">
            <FilmSprocketBars />

            <div className="flex items-center justify-between text-[#E5A91A] font-mono text-[6.5px] tracking-widest opacity-85">
              <span>KODAK / KALA 400</span>
              <span>{frameA}</span>
            </div>

            {renderSlot(0, "w-full flex-1 min-h-0 my-[3%]", undefined, true)}

            <div className="flex items-center justify-between text-[#E5A91A] font-mono text-[6.5px] tracking-widest opacity-85">
              <span>KALAPAPER 35MM</span>
              <span>{frameB}</span>
            </div>

            {renderSlot(1, "w-full flex-1 min-h-0 my-[3%]", undefined, true)}

            {page.caption?.trim() && !isThumb ? (
              <p className="font-serif italic text-white/85 text-[7.5px] text-center truncate">
                {page.caption}
              </p>
            ) : (
              <div className="h-[2%]" />
            )}
          </div>
        );
      }
    }
  };

  return (
    <div
      onClick={isInteractive ? onSelectPage : undefined}
      style={marginXStyle}
      className={`relative w-full h-full overflow-hidden select-none ${
        isPrint ? "bg-white" : "bg-[#FDFCF9]"
      } ${isInteractive ? "cursor-pointer" : ""} ${
        isInteractive && isPageSelected
          ? "ring-2 ring-inset ring-pine/70"
          : ""
      }`}
    >
      {renderBody()}
      {renderPageNumber()}

      {/* Garis bantu margin aman & zona lubang jilid di editor */}
      {isInteractive && showSafetyGuides && (
        <>
          <div
            className={`pointer-events-none absolute top-[5.5%] bottom-[5.5%] border border-dashed ${
              side === "left"
                ? isLooseLeaf
                  ? "left-[5.5%] right-[12%] border-pine/20 border-r-turmeric/75"
                  : "inset-x-[5.5%] border-pine/20 border-r-turmeric/50"
                : isLooseLeaf
                  ? "left-[12%] right-[5.5%] border-pine/20 border-l-turmeric/75"
                  : "inset-x-[5.5%] border-pine/20 border-l-turmeric/50"
            }`}
          />

          {isLooseLeaf && (
            <div
              className={`pointer-events-none absolute top-0 bottom-0 w-[11%] bg-ink/[0.04] flex flex-col items-center justify-between py-[16%] z-10 ${
                side === "left"
                  ? "right-0 border-l border-dashed border-ink/25"
                  : "left-0 border-r border-dashed border-ink/25"
              }`}
              aria-hidden="true"
            >
              {isPostBound ? (
                <>
                  <span
                    className="w-2.5 h-2.5 rounded-full border shadow-2xs"
                    style={{
                      backgroundColor: hardwareMeta.hex,
                      borderColor: hardwareMeta.ringHex,
                    }}
                  />
                  <span
                    className="w-2.5 h-2.5 rounded-full border shadow-2xs"
                    style={{
                      backgroundColor: hardwareMeta.hex,
                      borderColor: hardwareMeta.ringHex,
                    }}
                  />
                </>
              ) : (
                <div className="flex flex-col justify-between h-full items-center">
                  <div className="flex flex-col gap-2.5">
                    {[0, 1, 2].map((h) => (
                      <span
                        key={h}
                        className={`w-2 h-2 rounded-full border ${
                          isRingBinder
                            ? "bg-canvas border-ink/65"
                            : "bg-canvas/70 border-ink/35"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex flex-col gap-2.5">
                    {[3, 4, 5].map((h) => (
                      <span
                        key={h}
                        className={`w-2 h-2 rounded-full border ${
                          isRingBinder
                            ? "bg-canvas border-ink/65"
                            : "bg-canvas/70 border-ink/35"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Tanda titik pelubangan halus saat mode cetak untuk Binder (Post-Bound 2 lubang / 6-Ring) */}
      {isPrint && isLooseLeaf && showPrintPunchMarks && (isPostBound || isRingBinder) && (
        <div
          className={`pointer-events-none absolute top-0 bottom-0 w-[8mm] flex flex-col items-center justify-between py-[16%] z-20 ${
            side === "left" ? "right-0" : "left-0"
          }`}
          aria-hidden="true"
        >
          {isPostBound ? (
            <>
              <span className="w-[1.2mm] h-[1.2mm] rounded-full border border-[#1E4D36]/45" />
              <span className="w-[1.2mm] h-[1.2mm] rounded-full border border-[#1E4D36]/45" />
            </>
          ) : (
            <div className="flex flex-col justify-between h-full items-center">
              <div className="flex flex-col gap-[16mm]">
                {[0, 1, 2].map((h) => (
                  <span
                    key={h}
                    className="w-[1.1mm] h-[1.1mm] rounded-full border border-[#1E4D36]/45"
                  />
                ))}
              </div>
              <div className="flex flex-col gap-[16mm]">
                {[3, 4, 5].map((h) => (
                  <span
                    key={h}
                    className="w-[1.1mm] h-[1.1mm] rounded-full border border-[#1E4D36]/45"
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
