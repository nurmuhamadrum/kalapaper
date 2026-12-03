"use client";

import React from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { getCoverColorMeta } from "@/lib/catalog";
import type { CoverLayoutConfig, ZineSize } from "@/types/database";

interface ZineCoverRendererProps {
  cover: CoverLayoutConfig;
  size: ZineSize;
  mode: "editor" | "print" | "thumb";
  orderCode?: string;
}

export function ZineCoverRenderer({
  cover,
  size,
  mode,
  orderCode,
}: ZineCoverRendererProps) {
  const colorMeta = getCoverColorMeta(cover.coverColor);
  const isPrint = mode === "print";
  const useInkOnly = isPrint && cover.inkOnlyPrint;
  const isA6 = size === "A6";

  const backgroundColor = useInkOnly ? "#FFFFFF" : colorMeta.hex;
  const textColor = colorMeta.textHex || "#1E4D36";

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

  return (
    <div
      style={{ backgroundColor, color: textColor }}
      className="relative w-full h-full grid grid-cols-2 overflow-hidden select-none"
    >
      {/* SISI KIRI: COVER BELAKANG (BACK COVER) */}
      <div className="relative h-full flex flex-col justify-between px-[10%] py-[10%] text-center">
        <div className="flex justify-center">
          <span
            className={`font-mono uppercase tracking-[0.22em] opacity-55 ${
              isA6 ? "text-[6px]" : "text-[7px]"
            }`}
          >
            {orderCode ? `Edisi · ${orderCode}` : "Kalapaper Pocket Press"}
          </span>
        </div>

        <div className="my-auto px-2">
          {cover.colophon?.trim() && (
            <p
              className={`font-serif italic leading-relaxed opacity-85 whitespace-pre-line ${colophonSizeClass}`}
            >
              {cover.colophon}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <div className="w-8 h-px mx-auto bg-current opacity-30" />
          <p
            className={`font-mono uppercase tracking-[0.2em] opacity-60 ${
              isA6 ? "text-[5.5px]" : "text-[6.5px]"
            }`}
          >
            Hand-Stitched · Concorde 220 gsm
          </p>
        </div>
      </div>

      {/* SISI KANAN: COVER DEPAN (FRONT COVER) */}
      <div className="relative h-full flex flex-col justify-between px-[11%] py-[10%] text-center">
        {/* Garis bantu punggung / lipatan + 3 titik tusuk jahit */}
        {cover.showFoldAndStitchMarks && (
          <div className="pointer-events-none absolute left-0 top-0 bottom-0 -translate-x-1/2 flex flex-col items-center justify-between z-10">
            {/* Tanda lipat atas */}
            <span className="w-[1px] h-[3.5mm] bg-[#1E4D36]/55" />

            {/* 3 titik lubang jarum jahit sadel (25%, 50%, 75%) */}
            <div className="flex-1 flex flex-col items-center justify-evenly py-[18%]">
              <span className="w-[1.3mm] h-[1.3mm] rounded-full border border-[#1E4D36]/60 bg-white/70" />
              <span className="w-[1.3mm] h-[1.3mm] rounded-full border border-[#1E4D36]/60 bg-white/70" />
              <span className="w-[1.3mm] h-[1.3mm] rounded-full border border-[#1E4D36]/60 bg-white/70" />
            </div>

            {/* Tanda lipat bawah */}
            <span className="w-[1px] h-[3.5mm] bg-[#1E4D36]/55" />
          </div>
        )}

        {/* Garis bantu lipat tipis di editor */}
        {mode === "editor" && (
          <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-px border-l border-dashed border-[#1E4D36]/35" />
        )}

        {/* Spacer atas */}
        <div className={cover.titleAlign === "top" ? "pt-[8%]" : "flex-1"} />

        {/* Judul & Subjudul Utama */}
        <div className="space-y-2">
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

        {/* Spacer bawah + Logo Horizontal Kalapaper di bawah tengah */}
        <div className="flex-1 flex flex-col justify-end items-center pb-[2%]">
          {cover.showLogo && (
            <div
              className={
                isA6
                  ? "scale-[0.58] origin-bottom opacity-90"
                  : "scale-[0.7] origin-bottom opacity-90"
              }
            >
              <BrandLogo variant="horizontal" showSubtext={false} size="sm" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
