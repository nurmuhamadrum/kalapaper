"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { BlurImage } from "@/components/BlurImage";
import { useSmoothScroll } from "@/components/motion/SmoothScrollProvider";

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
  const { setScrollLocked } = useSmoothScroll();

  useEffect(() => {
    if (activeIndex === null || items.length === 0) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setScrollLocked(true);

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
      setScrollLocked(false);
    };
  }, [activeIndex, items.length, setScrollLocked]);

  const activeItem = activeIndex !== null ? items[activeIndex] : null;

  return (
    <>
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          items.length === 5 ? "lg:grid-cols-5" : "lg:grid-cols-4"
        } gap-5`}
      >
        {items.map((item, idx) => (
          <motion.figure
            key={item.src}
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{
              duration: 0.45,
              delay: Math.min(idx * 0.06, 0.24),
              ease: [0.22, 1, 0.36, 1],
            }}
            className="space-y-3"
          >
            <motion.button
              type="button"
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.985 }}
              onClick={() => setActiveIndex(idx)}
              className={`group relative block w-full ${item.aspect} overflow-hidden rounded-[20px] border border-hairline bg-surface-soft cursor-zoom-in text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ink`}
              aria-label={`Perbesar foto: ${item.caption}`}
            >
              <BlurImage
                src={item.src}
                alt={item.alt}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
              />
              <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-canvas/95 border border-ink/15 px-3 py-1 text-[11px] font-semibold text-ink opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                <ZoomIn className="w-3.5 h-3.5" />
                Perbesar
              </span>
            </motion.button>
            <figcaption className="text-xs sm:text-sm text-muted leading-relaxed">
              {item.caption}
            </figcaption>
          </motion.figure>
        ))}
      </div>

      <AnimatePresence>
        {activeItem && activeIndex !== null && (
          <motion.div
            key="gallery-lightbox-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Detail foto galeri Kalapaper"
            data-lenis-prevent
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setActiveIndex(null)}
            className="fixed inset-0 z-50 bg-ink/80 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
          >
            <motion.div
              key="gallery-lightbox-card"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-canvas rounded-[24px] border border-hairline p-5 sm:p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-hairline pb-3">
                <span className="text-xs font-semibold text-muted">
                  Detail Fisik · {activeIndex + 1} / {items.length}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveIndex(null)}
                  aria-label="Tutup tampilan foto"
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-semibold text-ink bg-surface-soft hover:bg-canvas-mint border border-hairline cursor-pointer transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  Tutup
                </button>
              </div>

              <div className="relative w-full aspect-[4/3] rounded-[16px] bg-surface-soft overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeItem.src}
                    initial={{ opacity: 0, scale: 0.985 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.985 }}
                    transition={{ duration: 0.2 }}
                    className="relative w-full h-full"
                  >
                    <BlurImage
                      src={activeItem.src}
                      alt={activeItem.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 896px"
                      className="object-contain"
                      priority
                    />
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <p className="text-xs sm:text-sm text-ink leading-relaxed">
                  {activeItem.caption}
                </p>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((activeIndex - 1 + items.length) % items.length)
                    }
                    aria-label="Foto sebelumnya"
                    className="editorial-btn-secondary inline-flex items-center gap-1 h-9 px-4 text-xs cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((activeIndex + 1) % items.length)}
                    aria-label="Foto berikutnya"
                    className="editorial-btn-secondary inline-flex items-center gap-1 h-9 px-4 text-xs cursor-pointer"
                  >
                    Berikutnya
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
