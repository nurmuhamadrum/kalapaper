"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { BlurImage } from "@/components/BlurImage";

export interface GalleryLightboxItem {
  src: string;
  alt: string;
  caption: string;
  aspect: string;
}

interface GalleryLightboxGridProps {
  items: GalleryLightboxItem[];
}

export function GalleryLightboxGrid({ items }: GalleryLightboxGridProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null || items.length === 0) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveIndex(null);
      } else if (e.key === "ArrowLeft") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length
        );
      } else if (e.key === "ArrowRight") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % items.length
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [activeIndex, items.length]);

  const activeItem = activeIndex !== null ? items[activeIndex] : null;

  return (
    <>
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          items.length === 5 ? "lg:grid-cols-5" : "lg:grid-cols-4"
        } gap-5`}
      >
        {items.map((item, idx) => (
          <figure key={item.src} className="space-y-3">
            <button
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`group relative block w-full ${item.aspect} overflow-hidden border border-pine/20 bg-offwhite cursor-zoom-in text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-pine`}
              aria-label={`Perbesar foto: ${item.caption}`}
            >
              <BlurImage
                src={item.src}
                alt={item.alt}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 bg-ivory/90 border border-pine/25 px-2 py-1 text-[11px] font-mono font-semibold text-pine opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                <ZoomIn className="w-3.5 h-3.5" />
                Perbesar
              </span>
            </button>
            <figcaption className="text-xs sm:text-sm text-muted leading-relaxed">
              {item.caption}
            </figcaption>
          </figure>
        ))}
      </div>

      {activeItem && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Detail foto galeri Kalapaper"
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-50 bg-charcoal/85 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-offwhite border border-pine/25 p-3 sm:p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-3 border-b border-pine/15 pb-2.5">
              <span className="text-xs font-mono uppercase tracking-[0.16em] text-muted">
                Detail Fisik · {activeIndex + 1} / {items.length}
              </span>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Tutup tampilan foto"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-pine bg-ivory border border-pine/25 hover:border-pine cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Tutup
              </button>
            </div>

            <div className="relative w-full aspect-[4/3] bg-ivory border border-pine/15 overflow-hidden">
              <BlurImage
                key={activeItem.src}
                src={activeItem.src}
                alt={activeItem.alt}
                fill
                sizes="(max-width: 1024px) 100vw, 896px"
                className="object-contain"
                priority
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <p className="text-xs sm:text-sm text-charcoal leading-relaxed">
                {activeItem.caption}
              </p>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((activeIndex - 1 + items.length) % items.length)
                  }
                  aria-label="Foto sebelumnya"
                  className="editorial-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-sm cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIndex((activeIndex + 1) % items.length)}
                  aria-label="Foto berikutnya"
                  className="editorial-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-sm cursor-pointer"
                >
                  Berikutnya
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
