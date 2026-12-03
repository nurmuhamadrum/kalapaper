"use client";

import React, { useState } from "react";
import { ImagePlus } from "lucide-react";
import { BrandEmblem } from "@/components/BrandLogo";
import type { StudioPhoto } from "@/lib/studio/imposition";
import type {
  LayoutThemeId,
  PageLayoutConfig,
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
  showGlobalPageNumbers?: boolean;
  showSafetyGuides?: boolean;
  isPageSelected?: boolean;
  selectedSlotIndex?: number | null;
  onSelectPage?: () => void;
  onSelectSlot?: (slotIndex: number) => void;
  onDropPhotoOnSlot?: (slotIndex: number, photoId: string) => void;
}

function getFilterStyle(filter: PhotoSlotConfig["filter"]): string | undefined {
  if (filter === "bw") return "grayscale(100%) contrast(1.08)";
  if (filter === "warm") return "sepia(18%) saturate(1.12) contrast(1.03)";
  return undefined;
}

export function ZinePageRenderer({
  page,
  theme,
  size,
  photoMap,
  side,
  mode,
  showGlobalPageNumbers = true,
  showSafetyGuides = false,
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

  // Gutter padding: sedikit lebih lega di sisi lipatan tengah (kanan untuk hal kiri, kiri untuk hal kanan)
  const marginXStyle: React.CSSProperties =
    page.template === "full_bleed" || page.template === "film_strip"
      ? {}
      : {
          paddingLeft: side === "right" ? "7.5%" : "6%",
          paddingRight: side === "left" ? "7.5%" : "6%",
          paddingTop: "6.5%",
          paddingBottom: "7%",
        };

  const renderSlot = (slotIndex: number, frameClassName: string) => {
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

    return (
      <div
        key={slotIndex}
        role={isInteractive ? "button" : undefined}
        tabIndex={isInteractive ? 0 : undefined}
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
        className={`relative overflow-hidden transition-all ${frameClassName} ${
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
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.url}
            alt={photo.name}
            draggable={false}
            className="w-full h-full object-cover select-none pointer-events-none"
            style={{
              objectPosition: `${slot.posX}% ${slot.posY}%`,
              transform: `scale(${slot.zoom / 100}) rotate(${slot.rotation}deg)`,
              filter: getFilterStyle(slot.filter),
            }}
          />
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

  const renderPageNumber = () => {
    if (
      !showGlobalPageNumbers ||
      !page.showPageNumber ||
      page.template === "full_bleed" ||
      page.template === "title_page" ||
      page.template === "closing_note" ||
      page.template === "blank" ||
      isThumb
    ) {
      return null;
    }

    const isFilm = page.template === "film_strip";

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
          <div className="w-full h-full flex flex-col items-center justify-center text-center px-[8%]">
            <p
              className={`uppercase tracking-[0.26em] font-semibold text-[#1E4D36]/65 ${
                compactScale ? "text-[6.5px] mb-2" : "text-[8px] mb-3"
              }`}
            >
              Kalapaper Photo Zine
            </p>
            <h2
              className={`font-serif font-bold text-[#1E4D36] leading-tight break-words ${
                compactScale ? "text-[14px]" : "text-[19px]"
              }`}
            >
              {page.heading || "Untitled Edition"}
            </h2>
            <div className="w-8 h-px bg-[#1E4D36]/35 my-3" />
            {page.caption && (
              <p
                className={`font-serif italic text-[#2B2B2B]/75 max-w-[85%] leading-relaxed ${
                  compactScale ? "text-[8px]" : "text-[10px]"
                }`}
              >
                {page.caption}
              </p>
            )}
          </div>
        );

      case "closing_note":
        return (
          <div className="w-full h-full flex flex-col items-center justify-between py-[12%] px-[8%] text-center">
            <span
              className={`uppercase tracking-[0.24em] text-[#1E4D36]/55 ${
                compactScale ? "text-[6.5px]" : "text-[8px]"
              }`}
            >
              Kolofon Edisi
            </span>
            <div className="space-y-2.5 max-w-[88%]">
              {page.heading && (
                <p
                  className={`font-serif font-semibold text-[#1E4D36] ${
                    compactScale ? "text-[10px]" : "text-[12.5px]"
                  }`}
                >
                  {page.heading}
                </p>
              )}
              <p
                className={`font-serif italic text-[#2B2B2B]/80 leading-relaxed ${
                  compactScale ? "text-[7.5px]" : "text-[9.5px]"
                }`}
              >
                {page.caption ||
                  "Dicetak pada kertas matte 120 gsm & dijilid benang secara manual."}
              </p>
            </div>
            <div className="flex flex-col items-center gap-1 opacity-75">
              <BrandEmblem className={compactScale ? "w-5 h-5" : "w-6 h-6"} />
              <span
                className={`font-mono uppercase tracking-[0.2em] text-[#1E4D36]/75 ${
                  compactScale ? "text-[5.5px]" : "text-[7px]"
                }`}
              >
                kalapaper.id
              </span>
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
            {renderSlot(0, "w-full h-full bg-neutral-100")}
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
        return (
          <div className="w-full h-full flex flex-col justify-center gap-[3.5%]">
            {renderSlot(0, "w-full flex-1 min-h-0 bg-neutral-100")}
            {theme === "photo_walk" && !page.caption?.trim() && !isThumb && (
              <div className="h-[1px] bg-[#1E4D36]/15 w-10 mx-auto" />
            )}
            {renderCaption("shrink-0 pt-0.5")}
          </div>
        );

      case "polaroid_note":
        return (
          <div className="w-full h-full flex flex-col items-center justify-center">
            <div className="w-full h-[88%] bg-white border border-[#1E4D36]/15 p-[4.5%] pb-[14%] flex flex-col shadow-xs">
              {renderSlot(0, "w-full flex-1 min-h-0 bg-neutral-100")}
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

      case "two_stack":
        return (
          <div className="w-full h-full flex flex-col gap-[3%]">
            {renderSlot(0, "w-full flex-1 min-h-0 bg-neutral-100")}
            {renderSlot(1, "w-full flex-1 min-h-0 bg-neutral-100")}
            {renderCaption("shrink-0")}
          </div>
        );

      case "two_grid":
        return (
          <div className="w-full h-full flex flex-col gap-[3%]">
            <div className="w-full flex-1 min-h-0 grid grid-cols-2 gap-[3%]">
              {renderSlot(0, "w-full h-full bg-neutral-100")}
              {renderSlot(1, "w-full h-full bg-neutral-100")}
            </div>
            {renderCaption("shrink-0")}
          </div>
        );

      case "film_strip": {
        const frameA = `${String(page.pageNumber * 2 - 1).padStart(2, "0")}A`;
        const frameB = `${String(page.pageNumber * 2).padStart(2, "0")}A`;
        return (
          <div className="w-full h-full bg-[#1F1F1F] px-[9%] py-[6%] flex flex-col justify-between relative">
            {/* Perforasi sprocket kiri & kanan */}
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

            <div className="flex items-center justify-between text-[#E5A91A] font-mono text-[6.5px] tracking-widest opacity-85">
              <span>KODAK / KALA 400</span>
              <span>{frameA}</span>
            </div>

            {renderSlot(0, "w-full flex-1 min-h-0 bg-neutral-900 my-[3%]")}

            <div className="flex items-center justify-between text-[#E5A91A] font-mono text-[6.5px] tracking-widest opacity-85">
              <span>KALAPAPER 35MM</span>
              <span>{frameB}</span>
            </div>

            {renderSlot(1, "w-full flex-1 min-h-0 bg-neutral-900 my-[3%]")}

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

      {/* Garis bantu margin aman lipatan & potong hanya saat di editor */}
      {isInteractive && showSafetyGuides && (
        <div
          className={`pointer-events-none absolute inset-[5.5%] border border-dashed ${
            side === "left"
              ? "border-pine/20 border-r-turmeric/50"
              : "border-pine/20 border-l-turmeric/50"
          }`}
        />
      )}
    </div>
  );
}
