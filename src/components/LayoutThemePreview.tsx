"use client";

import React from "react";
import type { LayoutThemeId, PageCount, ZineSize } from "@/types/database";

const DEFAULT_SAMPLE_PHOTOS = [
  "/images/preview-sample-1.jpg",
  "/images/preview-sample-2.jpg",
];

function getPhoto(photos: string[], index: number): string {
  if (photos.length > 0) {
    return photos[index % photos.length];
  }
  return DEFAULT_SAMPLE_PHOTOS[index % DEFAULT_SAMPLE_PHOTOS.length];
}

/* ==========================================================================
   1. MINI THUMBNAIL PREVIEW (Tampil di dalam tiap kartu pilihan Langkah 03)
   ========================================================================== */
export function ThemeMiniThumb({
  themeId,
  selected,
}: {
  themeId: LayoutThemeId;
  selected: boolean;
}) {
  const pageBg = selected ? "bg-ivory" : "bg-offwhite";
  const borderCol = selected ? "border-turmeric/80" : "border-pine/30";
  const blockBg = selected ? "bg-pine/25" : "bg-pine/20";
  const accentBg = selected ? "bg-turmeric/75" : "bg-pine/45";
  const lineBg = selected ? "bg-pine/30" : "bg-pine/25";

  return (
    <div
      className={`mb-3 w-full h-16 border ${borderCol} ${pageBg} grid grid-cols-2 relative overflow-hidden`}
      aria-hidden="true"
    >
      {/* Center saddle-stitch gutter line */}
      <div
        className="absolute left-1/2 top-1 bottom-1 w-[1.5px] -translate-x-1/2 opacity-60 z-10"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to bottom, #1E4D36 0px, #1E4D36 3px, transparent 3px, transparent 6px)",
        }}
      />

      {themeId === "minimalist_editorial" && (
        <>
          <div className="p-2.5 flex flex-col items-center justify-center gap-1">
            <div className={`w-7 h-8 ${blockBg} border border-pine/25`} />
            <div className={`w-4 h-[2px] ${lineBg}`} />
          </div>
          <div className="p-2.5 flex flex-col items-center justify-center gap-1">
            <div className={`w-7 h-8 ${blockBg} border border-pine/25`} />
            <div className={`w-4 h-[2px] ${lineBg}`} />
          </div>
        </>
      )}

      {themeId === "photo_walk" && (
        <>
          <div className="p-0.5 relative">
            <div className={`w-full h-full ${blockBg}`} />
            <div className={`absolute bottom-1.5 left-1.5 w-6 h-1.5 ${accentBg}`} />
          </div>
          <div className="p-1.5 flex flex-col gap-1 justify-between">
            <div className="grid grid-cols-2 gap-1 flex-1">
              <div className={`${blockBg} h-full`} />
              <div className={`${blockBg} h-full`} />
            </div>
            <div className={`w-9 h-[3px] ${lineBg}`} />
          </div>
        </>
      )}

      {themeId === "couple_anniversary" && (
        <>
          <div className="p-2.5 flex flex-col items-center justify-center gap-1">
            <div className={`w-4 h-[2px] ${accentBg}`} />
            <div className={`w-10 h-[2px] ${lineBg}`} />
            <div className={`w-8 h-[2px] ${lineBg}`} />
            <div className={`w-5 h-[2px] ${lineBg}`} />
          </div>
          <div className="p-2 flex flex-col items-center justify-center gap-1">
            <div className={`w-8 h-9 ${blockBg} border border-pine/30 p-0.5`}>
              <div className="w-full h-full bg-pine/15" />
            </div>
            <div className={`w-5 h-[2px] ${lineBg}`} />
          </div>
        </>
      )}

      {themeId === "film_strip" && (
        <>
          <div className="p-1.5 flex items-center justify-center">
            <div className="w-full h-full bg-charcoal px-1.5 py-1 flex flex-col justify-between">
              <div className="flex justify-between">
                {[0, 1, 2, 3, 4].map((dot) => (
                  <span key={dot} className="w-1 h-[2px] bg-ivory/65 inline-block" />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1 flex-1 my-0.5">
                <div className="bg-ivory/35 h-full" />
                <div className="bg-ivory/35 h-full" />
              </div>
              <div className="flex justify-between">
                {[0, 1, 2, 3, 4].map((dot) => (
                  <span key={dot} className="w-1 h-[2px] bg-ivory/65 inline-block" />
                ))}
              </div>
            </div>
          </div>
          <div className="p-1.5 flex items-center justify-center">
            <div className="w-full h-full bg-charcoal px-1.5 py-1 flex flex-col justify-between">
              <div className="flex justify-between">
                {[0, 1, 2, 3, 4].map((dot) => (
                  <span key={dot} className="w-1 h-[2px] bg-ivory/65 inline-block" />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1 flex-1 my-0.5">
                <div className="bg-ivory/35 h-full" />
                <div className="bg-ivory/35 h-full" />
              </div>
              <div className="flex justify-between">
                {[0, 1, 2, 3, 4].map((dot) => (
                  <span key={dot} className="w-1 h-[2px] bg-ivory/65 inline-block" />
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ==========================================================================
   2. LIVE 2-PAGE SPREAD PREVIEW (Langkah 03 & Sidebar Preview Buku Saku)
   ========================================================================== */
interface LayoutSpreadPreviewProps {
  themeId: LayoutThemeId;
  coverHex: string;
  size: ZineSize;
  pageCount: PageCount;
  coverTitle: string;
  samplePhotos?: string[];
  spreadVariant?: 0 | 1;
  compact?: boolean;
}

export function LayoutSpreadPreview({
  themeId,
  coverHex,
  size,
  pageCount,
  coverTitle,
  samplePhotos = [],
  spreadVariant = 0,
  compact = false,
}: LayoutSpreadPreviewProps) {
  const photoA = getPhoto(samplePhotos, 0);
  const photoB = getPhoto(samplePhotos, 1);
  const photoC = getPhoto(samplePhotos, 2);
  const displayTitle = coverTitle.trim() || "Cerita Kita, Vol. 01";
  const leftPageNum = spreadVariant === 0 ? "02" : "08";
  const rightPageNum = spreadVariant === 0 ? "03" : "09";

  return (
    <div className="w-full flex justify-center">
      {/* Outer pastel cover rim */}
      <div
        className={`w-full border-[1.5px] border-pine shadow-[4px_4px_0px_0px_rgba(30,77,54,0.32)] transition-colors duration-300 ${
          compact ? "max-w-[270px] p-1" : "max-w-[540px] p-1.5 sm:p-2"
        }`}
        style={{ backgroundColor: coverHex }}
      >
        {/* Two-page matte double-sided spread (A5/A6 open ratio ~ 1.42 : 1) */}
        <div className="relative aspect-[1.42/1] w-full bg-[#FAF8F3] border border-pine/30 grid grid-cols-2 overflow-hidden">
          {/* Realistic center fold shadow */}
          <div
            className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 z-10"
            style={{
              background:
                "linear-gradient(to right, rgba(30,77,54,0) 0%, rgba(30,77,54,0.12) 48%, rgba(30,77,54,0.18) 50%, rgba(30,77,54,0.10) 52%, rgba(30,77,54,0) 100%)",
            }}
            aria-hidden="true"
          />

          {/* Saddle-stitch pine linen thread down center gutter */}
          <div
            className="pointer-events-none absolute left-1/2 top-3 bottom-3 w-[2px] -translate-x-1/2 z-20 opacity-80"
            style={{
              backgroundImage:
                "repeating-linear-gradient(to bottom, #1E4D36 0px, #1E4D36 7px, transparent 7px, transparent 13px)",
            }}
            aria-hidden="true"
          />

          {/* ==============================================================
              THEME 1: MINIMALIST EDITORIAL
             ============================================================== */}
          {themeId === "minimalist_editorial" && (
            <>
              {/* Left Page */}
              <div
                className={`flex flex-col justify-between ${
                  compact ? "p-2.5 pr-3" : "p-4 sm:p-6 pr-5 sm:pr-7"
                }`}
              >
                <div className="flex items-center justify-between text-[7px] sm:text-[8px] font-mono uppercase tracking-[0.18em] text-pine/60">
                  <span className="truncate max-w-[85%]">{displayTitle}</span>
                </div>

                <div className="my-auto flex flex-col items-center">
                  <div
                    className={`w-full overflow-hidden border border-pine/15 bg-ivory ${
                      spreadVariant === 0 ? "aspect-[3/4] max-w-[78%]" : "aspect-[4/3] max-w-[88%]"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={spreadVariant === 0 ? photoA : photoB}
                      alt="Preview layout Minimalist Editorial halaman kiri"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {!compact && (
                    <p className="mt-2 text-[9px] italic font-serif text-muted text-center">
                      {spreadVariant === 0 ? "Pagi tenang di sudut kota" : "Garis cakrawala sore"}
                    </p>
                  )}
                </div>

                <div className="text-[7px] sm:text-[8px] font-mono text-pine/65">
                  {leftPageNum}
                </div>
              </div>

              {/* Right Page */}
              <div
                className={`flex flex-col justify-between ${
                  compact ? "p-2.5 pl-3" : "p-4 sm:p-6 pl-5 sm:pl-7"
                }`}
              >
                <div className="flex justify-end text-[7px] sm:text-[8px] font-mono uppercase tracking-[0.18em] text-pine/60">
                  <span>{size} • {pageCount}P</span>
                </div>

                <div className="my-auto flex flex-col items-center">
                  <div
                    className={`w-full overflow-hidden border border-pine/15 bg-ivory ${
                      spreadVariant === 0 ? "aspect-[3/4] max-w-[78%]" : "aspect-[3/4] max-w-[74%]"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={spreadVariant === 0 ? photoB : photoA}
                      alt="Preview layout Minimalist Editorial halaman kanan"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {!compact && (
                    <p className="mt-2 text-[9px] italic font-serif text-muted text-center">
                      {spreadVariant === 0 ? "Perahu kecil menunggu senja" : "Langkah pelan menyusuri gang"}
                    </p>
                  )}
                </div>

                <div className="text-right text-[7px] sm:text-[8px] font-mono text-pine/65">
                  {rightPageNum}
                </div>
              </div>
            </>
          )}

          {/* ==============================================================
              THEME 2: PHOTO WALK / TRAVEL
             ============================================================== */}
          {themeId === "photo_walk" && (
            <>
              {spreadVariant === 0 ? (
                <>
                  {/* Left: Full-bleed travel hero with location badge */}
                  <div className="relative min-h-0 overflow-hidden bg-ivory">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoA}
                      alt="Preview layout Photo Walk halaman kiri penuh"
                      className="w-full h-full object-cover"
                    />
                    <div
                      className={`absolute left-2 bottom-2 bg-offwhite/92 border border-pine/50 px-1.5 py-0.5 font-mono uppercase tracking-[0.14em] text-pine ${
                        compact ? "text-[6px]" : "text-[8px]"
                      }`}
                    >
                      07:14 · JALAN PAGI
                    </div>
                  </div>

                  {/* Right: 2-frame collage + location log */}
                  <div
                    className={`min-h-0 overflow-hidden flex flex-col justify-between gap-1.5 ${
                      compact ? "p-2 pl-2.5" : "p-3.5 sm:p-4 pl-4 sm:pl-5"
                    }`}
                  >
                    <div className="shrink-0 flex items-center justify-between text-[7px] sm:text-[8px] font-mono uppercase tracking-[0.14em] text-pine/70">
                      <span>FIELD NOTES</span>
                      <span>{rightPageNum}</span>
                    </div>

                    <div className="grid grid-rows-2 gap-1.5 flex-1 min-h-0">
                      <div className="min-h-0 overflow-hidden border border-pine/20 bg-ivory">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photoB}
                          alt="Preview kolase atas Photo Walk"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-h-0 grid grid-cols-12 gap-1.5">
                        <div className="col-span-7 min-h-0 overflow-hidden border border-pine/20 bg-ivory">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photoC}
                            alt="Preview kolase bawah Photo Walk"
                            className="w-full h-full object-cover object-bottom"
                          />
                        </div>
                        <div className="col-span-5 min-h-0 overflow-hidden bg-ivory border border-pine/20 p-1.5 flex flex-col justify-between">
                          <span
                            className={`font-mono font-bold text-pine uppercase ${
                              compact ? "text-[5px]" : "text-[7px]"
                            }`}
                          >
                            HARI 01
                          </span>
                          {!compact && (
                            <p className="text-[8px] leading-tight text-muted">
                              Cahaya pagi jatuh lembut di sepanjang trotoar.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Spread 2: Left 2-stack collage, Right full-bleed */}
                  <div
                    className={`min-h-0 overflow-hidden flex flex-col justify-between gap-1.5 ${
                      compact ? "p-2 pr-2.5" : "p-3.5 sm:p-4 pr-4 sm:pr-5"
                    }`}
                  >
                    <div className="shrink-0 flex items-center justify-between text-[7px] sm:text-[8px] font-mono uppercase tracking-[0.14em] text-pine/70">
                      <span>{leftPageNum}</span>
                      <span>ROUTE LOG</span>
                    </div>
                    <div className="grid grid-rows-2 gap-1.5 flex-1 min-h-0">
                      <div className="min-h-0 overflow-hidden border border-pine/20 bg-ivory">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photoA}
                          alt="Preview kolase Photo Walk spread 2"
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="min-h-0 overflow-hidden border border-pine/20 bg-ivory">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photoC}
                          alt="Preview kolase bawah Photo Walk spread 2"
                          className="w-full h-full object-cover object-center"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="relative min-h-0 overflow-hidden bg-ivory">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoB}
                      alt="Preview halaman penuh Photo Walk spread 2"
                      className="w-full h-full object-cover"
                    />
                    <div
                      className={`absolute right-2 bottom-2 bg-pine/90 text-ivory px-1.5 py-0.5 font-mono uppercase tracking-[0.14em] ${
                        compact ? "text-[6px]" : "text-[8px]"
                      }`}
                    >
                      PESISIR · {rightPageNum}
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {/* ==============================================================
              THEME 3: COUPLE / ANNIVERSARY
             ============================================================== */}
          {themeId === "couple_anniversary" && (
            <>
              {spreadVariant === 0 ? (
                <>
                  {/* Left: Opening love note / quote page */}
                  <div
                    className={`flex flex-col justify-between ${
                      compact ? "p-3 pr-3.5" : "p-5 sm:p-7 pr-6 sm:pr-8"
                    }`}
                  >
                    <span className="text-[7px] sm:text-[8px] font-mono uppercase tracking-[0.2em] text-pine/55">
                      BAB I • KENANGAN
                    </span>

                    <div className="my-auto space-y-2 text-center">
                      <div className="w-6 h-[1.5px] bg-turmeric mx-auto" />
                      <p
                        className={`font-serif italic text-pine leading-snug ${
                          compact ? "text-[8px]" : "text-xs sm:text-sm"
                        }`}
                      >
                        &ldquo;Untuk setiap perjalanan kecil yang kita simpan bersama.&rdquo;
                      </p>
                      {!compact && (
                        <p className="text-[9px] text-muted leading-relaxed">
                          Halaman pembuka surat singkat atau kutipan favorit tercetak rapi di samping foto utama.
                        </p>
                      )}
                      <p
                        className={`font-mono uppercase tracking-[0.16em] text-pine/65 pt-0.5 ${
                          compact ? "text-[6px]" : "text-[8px]"
                        }`}
                      >
                        — {displayTitle}
                      </p>
                    </div>

                    <div className="text-[7px] sm:text-[8px] font-mono text-pine/60">
                      {leftPageNum}
                    </div>
                  </div>

                  {/* Right: Softly framed intimate photo */}
                  <div
                    className={`flex flex-col justify-between ${
                      compact ? "p-2.5 pl-3" : "p-4 sm:p-6 pl-5 sm:pl-7"
                    }`}
                  >
                    <div className="flex-1 flex items-center justify-center">
                      <div className="w-[82%] bg-ivory p-1.5 sm:p-2 border border-pine/25 shadow-[2px_2px_0px_0px_rgba(30,77,54,0.12)]">
                        <div className="aspect-[3/4] overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photoA}
                            alt="Preview Couple Anniversary halaman kanan"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        {!compact && (
                          <p className="pt-1.5 text-center font-serif italic text-[8px] text-pine/80">
                            Hari yang tak terlupakan
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right text-[7px] sm:text-[8px] font-mono text-pine/60">
                      {rightPageNum}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Spread 2: Left framed portrait + Right horizontal memory & caption */}
                  <div
                    className={`flex flex-col justify-between ${
                      compact ? "p-2.5 pr-3" : "p-4 sm:p-6 pr-5 sm:pr-7"
                    }`}
                  >
                    <div className="flex-1 flex items-center justify-center">
                      <div className="w-[82%] bg-ivory p-1.5 sm:p-2 border border-pine/25">
                        <div className="aspect-[3/4] overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photoB}
                            alt="Preview Couple Anniversary spread 2 kiri"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="text-[7px] sm:text-[8px] font-mono text-pine/60">
                      {leftPageNum}
                    </div>
                  </div>

                  <div
                    className={`flex flex-col justify-between ${
                      compact ? "p-2.5 pl-3" : "p-4 sm:p-6 pl-5 sm:pl-7"
                    }`}
                  >
                    <div className="my-auto space-y-2">
                      <div className="aspect-[4/3] overflow-hidden border border-pine/20 bg-ivory">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photoA}
                          alt="Preview Couple Anniversary spread 2 kanan"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p
                        className={`font-serif italic text-pine text-center ${
                          compact ? "text-[7px]" : "text-[10px]"
                        }`}
                      >
                        &ldquo;Kembali ke tempat di mana semuanya bermula.&rdquo;
                      </p>
                    </div>
                    <div className="text-right text-[7px] sm:text-[8px] font-mono text-pine/60">
                      {rightPageNum}
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {/* ==============================================================
              THEME 4: FILM STRIP (35MM CONTACT SHEET)
             ============================================================== */}
          {themeId === "film_strip" && (
            <>
              {/* Left Page */}
              <div
                className={`min-h-0 overflow-hidden flex flex-col justify-between ${
                  compact ? "p-2 pr-2.5" : "p-3 sm:p-4 pr-4 sm:pr-5"
                }`}
              >
                <div className="shrink-0 flex items-center justify-between text-[6px] sm:text-[8px] font-mono uppercase tracking-[0.16em] text-pine/65">
                  <span>KLP 400 • 35MM</span>
                  <span>{leftPageNum}</span>
                </div>

                <div className="flex-1 min-h-0 my-1.5 bg-[#1F1F1D] p-1.5 sm:p-2 flex flex-col justify-between gap-1">
                  {/* Top sprocket holes */}
                  <div className="shrink-0 flex items-center justify-between px-0.5">
                    {[0, 1, 2, 3, 4, 5, 6].map((h) => (
                      <span
                        key={h}
                        className="w-1.5 sm:w-2 h-1 bg-[#FAF8F3]/80 rounded-[1px] inline-block"
                      />
                    ))}
                  </div>

                  {/* Film frames */}
                  <div
                    className={`grid gap-1.5 flex-1 min-h-0 ${
                      spreadVariant === 0 ? "grid-rows-2" : "grid-cols-1"
                    }`}
                  >
                    <div className="relative min-h-0 overflow-hidden bg-black">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoA}
                        alt="Preview Film Strip frame 34A"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-0.5 right-1 font-mono text-[6px] sm:text-[7px] text-amber-300/90">
                        {spreadVariant === 0 ? "34A" : "18A"}
                      </span>
                    </div>
                    {spreadVariant === 0 && (
                      <div className="relative min-h-0 overflow-hidden bg-black">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photoB}
                          alt="Preview Film Strip frame 35A"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-0.5 right-1 font-mono text-[6px] sm:text-[7px] text-amber-300/90">
                          35A
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Bottom sprocket holes */}
                  <div className="shrink-0 flex items-center justify-between px-0.5">
                    {[0, 1, 2, 3, 4, 5, 6].map((h) => (
                      <span
                        key={h}
                        className="w-1.5 sm:w-2 h-1 bg-[#FAF8F3]/80 rounded-[1px] inline-block"
                      />
                    ))}
                  </div>
                </div>

                <div className="shrink-0 text-[6px] sm:text-[7px] font-mono text-muted">
                  ROLL #01 • CONTACT SHEET
                </div>
              </div>

              {/* Right Page */}
              <div
                className={`min-h-0 overflow-hidden flex flex-col justify-between ${
                  compact ? "p-2 pl-2.5" : "p-3 sm:p-4 pl-4 sm:pl-5"
                }`}
              >
                <div className="shrink-0 flex items-center justify-between text-[6px] sm:text-[8px] font-mono uppercase tracking-[0.16em] text-pine/65">
                  <span>{rightPageNum}</span>
                  <span>EXP {pageCount}</span>
                </div>

                <div className="flex-1 min-h-0 my-1.5 bg-[#1F1F1D] p-1.5 sm:p-2 flex flex-col justify-between gap-1">
                  <div className="shrink-0 flex items-center justify-between px-0.5">
                    {[0, 1, 2, 3, 4, 5, 6].map((h) => (
                      <span
                        key={h}
                        className="w-1.5 sm:w-2 h-1 bg-[#FAF8F3]/80 rounded-[1px] inline-block"
                      />
                    ))}
                  </div>

                  <div
                    className={`grid gap-1.5 flex-1 min-h-0 ${
                      spreadVariant === 0 ? "grid-rows-2" : "grid-cols-1"
                    }`}
                  >
                    <div className="relative min-h-0 overflow-hidden bg-black">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoB}
                        alt="Preview Film Strip frame 36A"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-0.5 right-1 font-mono text-[6px] sm:text-[7px] text-amber-300/90">
                        {spreadVariant === 0 ? "36A" : "19A"}
                      </span>
                    </div>
                    {spreadVariant === 0 && (
                      <div className="relative min-h-0 overflow-hidden bg-black">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photoC}
                          alt="Preview Film Strip frame 37A"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-0.5 right-1 font-mono text-[6px] sm:text-[7px] text-amber-300/90">
                          37A
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 flex items-center justify-between px-0.5">
                    {[0, 1, 2, 3, 4, 5, 6].map((h) => (
                      <span
                        key={h}
                        className="w-1.5 sm:w-2 h-1 bg-[#FAF8F3]/80 rounded-[1px] inline-block"
                      />
                    ))}
                  </div>
                </div>

                <div className="shrink-0 text-right text-[6px] sm:text-[7px] font-mono text-muted">
                  SADDLE-STITCHED
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
