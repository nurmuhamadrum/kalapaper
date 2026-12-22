"use client";

import React, { useState } from "react";
import { ImagePlus } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import {
  getCoverColorMeta,
  getHardwareColorMeta,
  normalizeBindingType,
} from "@/lib/catalog";
import { getPhotoFilterCss, type StudioPhoto } from "@/lib/studio/imposition";
import type {
  BindingType,
  CoverImageOverlay,
  CoverImageStyle,
  CoverLayoutConfig,
  HardwareColorId,
  ZineSize,
} from "@/types/database";

interface ZineCoverRendererProps {
  cover: CoverLayoutConfig;
  size: ZineSize;
  mode: "editor" | "print" | "thumb";
  bindingType?: BindingType | string | null;
  hardwareColor?: HardwareColorId | null;
  orderCode?: string;
  photoMap?: Record<string, StudioPhoto>;
  onDropCoverPhoto?: (photoId: string) => void;
}

function getFullOverlayClass(overlay: CoverImageOverlay): string {
  if (overlay === "none") return "";
  if (overlay === "medium") {
    return "bg-gradient-to-b from-charcoal/55 via-charcoal/35 to-charcoal/65";
  }
  return "bg-gradient-to-b from-charcoal/35 via-charcoal/15 to-charcoal/45";
}

export function ZineCoverRenderer({
  cover,
  size,
  mode,
  bindingType,
  hardwareColor,
  photoMap,
  onDropCoverPhoto,
}: ZineCoverRendererProps) {
  const [dragOver, setDragOver] = useState(false);

  const colorMeta = getCoverColorMeta(cover.coverColor);
  const normalizedBinding = normalizeBindingType(bindingType);
  const isPostBound = normalizedBinding === "post_bound_binder";
  const isRingBinder = normalizedBinding === "ring_binder_6";
  const isBinder = isPostBound || isRingBinder;
  const hardwareMeta = getHardwareColorMeta(hardwareColor);
  const isPrint = mode === "print";
  const isEditor = mode === "editor";
  const useInkOnly = isPrint && cover.inkOnlyPrint;
  const isA6 = size === "A6";

  const imageStyle: CoverImageStyle = cover.imageStyle ?? "none";
  const coverPhoto =
    imageStyle !== "none" && cover.photoId && photoMap
      ? photoMap[cover.photoId] ?? null
      : null;

  const isFullPhotoActive = imageStyle === "full" && Boolean(coverPhoto);
  const isLightText =
    isFullPhotoActive && (cover.imageTextTone ?? "light") === "light";

  const backgroundColor = useInkOnly ? "#FFFFFF" : colorMeta.hex;
  const baseTextColor = colorMeta.textHex || "#1E4D36";
  const frontTextColor = isFullPhotoActive
    ? isLightText
      ? "#FAF8F3"
      : "#1E4D36"
    : baseTextColor;

  const zoom = cover.imageZoom ?? 100;
  const posX = cover.imagePosX ?? 50;
  const posY = cover.imagePosY ?? 50;
  const filterCss = getPhotoFilterCss(cover.imageFilter);
  const overlayLevel: CoverImageOverlay = cover.imageOverlay ?? "soft";

  const titleSizeClass =
    cover.titleSize === "lg"
      ? isA6
        ? "text-[18px]"
        : "text-[24px]"
      : cover.titleSize === "sm"
        ? isA6
          ? "text-[13px]"
          : "text-[17px]"
        : isA6
          ? "text-[15.5px]"
          : "text-[20px]";

  const subtitleSizeClass = isA6 ? "text-[7.5px]" : "text-[9px]";
  const colophonSizeClass = isA6 ? "text-[8px]" : "text-[9.5px]";

  const handleDragOver = (e: React.DragEvent) => {
    if (!isEditor || !onDropCoverPhoto) return;
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    if (dragOver) setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!isEditor || !onDropCoverPhoto) return;
    e.preventDefault();
    setDragOver(false);
    const droppedPhotoId = e.dataTransfer.getData("text/kalapaper-photo-id");
    if (droppedPhotoId) {
      onDropCoverPhoto(droppedPhotoId);
    }
  };

  const imgStyle: React.CSSProperties = {
    objectPosition: `${posX}% ${posY}%`,
    transform: zoom !== 100 ? `scale(${zoom / 100})` : undefined,
    transformOrigin: `${posX}% ${posY}%`,
    filter: filterCss,
  };

  return (
    <div
      style={{ backgroundColor, color: baseTextColor }}
      className="relative w-full h-full grid grid-cols-2 overflow-hidden select-none"
    >
      {/* SISI KIRI: COVER BELAKANG (BACK COVER) */}
      <div
        className={`relative h-full flex flex-col justify-between py-[10%] text-center ${
          isBinder ? "pl-[10%] pr-[15%]" : "px-[10%]"
        }`}
      >
        {/* Strip engsel/baut hardcover pada tepi kanan Back Cover (editor preview) */}
        {isEditor && isBinder && (
          <div
            className="pointer-events-none absolute right-0 top-0 bottom-0 w-[9%] bg-ink/[0.06] border-l border-dashed border-ink/25 flex flex-col items-center justify-between py-[18%] z-10"
            aria-hidden="true"
          >
            {isPostBound ? (
              <>
                <span
                  className="w-2.5 h-2.5 rounded-full border"
                  style={{
                    backgroundColor: hardwareMeta.hex,
                    borderColor: hardwareMeta.ringHex,
                  }}
                />
                <span
                  className="w-2.5 h-2.5 rounded-full border"
                  style={{
                    backgroundColor: hardwareMeta.hex,
                    borderColor: hardwareMeta.ringHex,
                  }}
                />
              </>
            ) : (
              [0, 1, 2, 3, 4, 5].map((r) => (
                <span
                  key={r}
                  className="w-2 h-2 rounded-full border border-ink/50 bg-canvas/80"
                />
              ))
            )}
          </div>
        )}
        <div className="flex-1" />

        <div className="px-2">
          {cover.colophon?.trim() && (
            <p
              className={`font-serif italic leading-relaxed opacity-85 whitespace-pre-line ${colophonSizeClass}`}
            >
              {cover.colophon}
            </p>
          )}
        </div>

        <div className="flex-1 flex flex-col justify-end items-center pb-[2%]">
          {cover.showLogo && (
            <div
              className={
                isA6
                  ? "scale-[0.5] origin-bottom opacity-90"
                  : "scale-[0.6] origin-bottom opacity-90"
              }
            >
              <BrandLogo variant="horizontal" showSubtext={false} size="sm" theme="print" />
            </div>
          )}
        </div>
      </div>

      {/* SISI KANAN: COVER DEPAN (FRONT COVER) */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        style={{ color: frontTextColor }}
        className={`relative h-full flex flex-col justify-between py-[10%] text-center overflow-hidden ${
          isBinder ? "pl-[16%] pr-[10%]" : "px-[11%]"
        } ${dragOver ? "ring-2 ring-inset ring-turmeric" : ""}`}
      >
        {/* LAYER FOTO FULL BLEED */}
        {isFullPhotoActive && coverPhoto && (
          <>
            <div className="absolute inset-0 overflow-hidden z-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverPhoto.url}
                alt={cover.title || "Foto cover depan"}
                loading={isPrint ? "eager" : "lazy"}
                decoding={isPrint ? "sync" : "async"}
                className="w-full h-full object-cover"
                style={imgStyle}
              />
            </div>
            {overlayLevel !== "none" && (
              <div
                className={`pointer-events-none absolute inset-0 z-0 ${getFullOverlayClass(
                  overlayLevel
                )}`}
              />
            )}
          </>
        )}

        {/* Garis bantu punggung: Saddle-Stitch (3 titik jahit) vs Binder (garis potong + engsel baut/6-ring) */}
        {cover.showFoldAndStitchMarks && !isBinder && (
          <div className="pointer-events-none absolute left-0 top-0 bottom-0 -translate-x-1/2 flex flex-col items-center justify-between z-20">
            <span className="w-[1px] h-[3.5mm] bg-[#1E4D36]/55" />
            <div className="flex-1 flex flex-col items-center justify-evenly py-[18%]">
              <span className="w-[1.3mm] h-[1.3mm] rounded-full border border-[#1E4D36]/60 bg-white/70" />
              <span className="w-[1.3mm] h-[1.3mm] rounded-full border border-[#1E4D36]/60 bg-white/70" />
              <span className="w-[1.3mm] h-[1.3mm] rounded-full border border-[#1E4D36]/60 bg-white/70" />
            </div>
            <span className="w-[1px] h-[3.5mm] bg-[#1E4D36]/55" />
          </div>
        )}

        {cover.showFoldAndStitchMarks && isBinder && (
          <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-0 border-l border-dashed border-[#1E4D36]/55 z-20" />
        )}

        {/* Strip engsel/baut hardcover pada tepi kiri Cover Depan */}
        {isBinder && (isEditor || cover.showFoldAndStitchMarks) && (
          <div
            className={`pointer-events-none absolute left-0 top-0 bottom-0 flex flex-col items-center justify-between py-[18%] z-20 ${
              isEditor
                ? "w-[9%] bg-ink/[0.06] border-r border-dashed border-ink/25"
                : "w-[9mm]"
            }`}
            aria-hidden="true"
          >
            {isPostBound ? (
              <>
                <span
                  className={
                    isEditor
                      ? "w-2.5 h-2.5 rounded-full border shadow-2xs"
                      : "w-[1.4mm] h-[1.4mm] rounded-full border border-[#1E4D36]/55 bg-white/70"
                  }
                  style={
                    isEditor
                      ? {
                          backgroundColor: hardwareMeta.hex,
                          borderColor: hardwareMeta.ringHex,
                        }
                      : undefined
                  }
                />
                <span
                  className={
                    isEditor
                      ? "w-2.5 h-2.5 rounded-full border shadow-2xs"
                      : "w-[1.4mm] h-[1.4mm] rounded-full border border-[#1E4D36]/55 bg-white/70"
                  }
                  style={
                    isEditor
                      ? {
                          backgroundColor: hardwareMeta.hex,
                          borderColor: hardwareMeta.ringHex,
                        }
                      : undefined
                  }
                />
              </>
            ) : (
              [0, 1, 2, 3, 4, 5].map((r) => (
                <span
                  key={r}
                  className={
                    isEditor
                      ? "w-2 h-2 rounded-full border border-ink/55 bg-canvas/85"
                      : "w-[1.2mm] h-[1.2mm] rounded-full border border-[#1E4D36]/50 bg-white/70"
                  }
                />
              ))
            )}
          </div>
        )}

        {/* Garis bantu lipat/potong tipis di editor */}
        {isEditor && (
          <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-px border-l border-dashed border-[#1E4D36]/35 z-20" />
        )}

        {/* KONTEN COVER DEPAN */}
        {imageStyle === "framed" ? (
          /* MODE FOTO BERBINGKAI (TIDAK FULL) */
          <>
            <div
              className={`relative z-10 space-y-1 ${
                cover.titleAlign === "top" ? "pt-[1%]" : "pt-[3%]"
              }`}
            >
              <h1
                className={`font-serif font-bold leading-tight tracking-tight break-words ${titleSizeClass}`}
              >
                {cover.title || "Untitled Story"}
              </h1>
              {cover.subtitle?.trim() && (
                <p
                  className={`font-sans uppercase tracking-[0.2em] font-semibold opacity-75 ${subtitleSizeClass}`}
                >
                  {cover.subtitle}
                </p>
              )}
            </div>

            <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center py-[6%]">
              <div className="w-full h-full max-h-full bg-white p-[3%] border border-[#1E4D36]/25 shadow-xs overflow-hidden flex items-center justify-center">
                {coverPhoto ? (
                  <div className="w-full h-full overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={coverPhoto.url}
                      alt={cover.title || "Foto cover berbingkai"}
                      loading={isPrint ? "eager" : "lazy"}
                      decoding={isPrint ? "sync" : "async"}
                      className="w-full h-full object-cover"
                      style={imgStyle}
                    />
                  </div>
                ) : (
                  <div className="w-full h-full bg-ivory/80 border border-dashed border-pine/30 flex flex-col items-center justify-center p-3 gap-1.5 text-pine/70">
                    <ImagePlus className="w-5 h-5" />
                    {isEditor && (
                      <span className="text-[10px] font-mono leading-snug">
                        Klik atau tarik foto dari Bank Foto untuk Cover
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="relative z-10 flex flex-col justify-end items-center pb-[1%]">
              {cover.showLogo && (
                <div
                  className={
                    isA6
                      ? "scale-[0.48] origin-bottom opacity-90"
                      : "scale-[0.58] origin-bottom opacity-90"
                  }
                >
                  <BrandLogo variant="horizontal" showSubtext={false} size="sm" theme="print" />
                </div>
              )}
            </div>
          </>
        ) : (
          /* MODE POLOS ATAU FOTO FULL BLEED */
          <>
            <div className={cover.titleAlign === "top" ? "pt-[8%]" : "flex-1"} />

            <div className="relative z-10 space-y-2">
              <h1
                className={`font-serif font-bold leading-tight tracking-tight break-words ${titleSizeClass} ${
                  isLightText ? "drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]" : ""
                }`}
              >
                {cover.title || "Untitled Story"}
              </h1>
              {cover.subtitle?.trim() && (
                <p
                  className={`font-sans uppercase tracking-[0.2em] font-semibold ${
                    isLightText
                      ? "opacity-90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)]"
                      : "opacity-75"
                  } ${subtitleSizeClass}`}
                >
                  {cover.subtitle}
                </p>
              )}

              {imageStyle === "full" && !coverPhoto && isEditor && (
                <div className="mt-4 mx-auto max-w-[180px] border border-dashed border-pine/40 bg-ivory/75 p-2.5 text-[10px] font-mono text-pine/80 flex flex-col items-center gap-1">
                  <ImagePlus className="w-4 h-4" />
                  <span>Klik / tarik foto dari Bank Foto untuk Cover Full</span>
                </div>
              )}
            </div>

            <div className="relative z-10 flex-1 flex flex-col justify-end items-center pb-[2%]">
              {cover.showLogo && (
                <div
                  className={`${
                    isA6
                      ? "scale-[0.52] origin-bottom opacity-90"
                      : "scale-[0.62] origin-bottom opacity-90"
                  } ${isLightText ? "brightness-0 invert opacity-95" : ""}`}
                >
                  <BrandLogo variant="horizontal" showSubtext={false} size="sm" theme="print" />
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
