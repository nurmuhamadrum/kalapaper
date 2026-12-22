"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  CornerDownRight,
  FolderArchive,
  Layers,
  Menu,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { BrandLogo } from "./BrandLogo";
import { NavButton } from "./NavButton";
import { useSmoothScroll } from "@/components/motion/SmoothScrollProvider";
import type { CatalogSeriesFilter } from "@/types/database";

const NAV_LINKS = [
  { href: "/#proses", label: "Cara Pesan" },
  { href: "/#galeri", label: "Galeri" },
  { href: "/blog", label: "Jurnal" },
  { href: "/track", label: "Lacak Pesanan" },
];

export const CATALOG_SERIES_EVENT = "kalapaper:catalog-series";

interface CatalogMenuItem {
  series: CatalogSeriesFilter;
  label: string;
  subtitle: string;
  href: string;
  badge?: string;
  indented?: boolean;
}

const CATALOG_MENU_ITEMS: CatalogMenuItem[] = [
  {
    series: "stitch_zine",
    label: "Stitch Zine",
    subtitle: "Jilid Jahit Benang · Ringkas, 24/32 Hal, sekali jadi",
    href: "/?series=stitch_zine#katalog",
  },
  {
    series: "binder",
    label: "Archival Binder",
    subtitle: "Jilid Baut Buku / 6-Ring · 40–60 Hal, hardcover, refillable",
    href: "/?series=binder#katalog",
    badge: "Baru",
  },
  {
    series: "refill_pack",
    label: "Refill Pack",
    subtitle: "Khusus Binder · Cetak halaman tambahan 20 Hal tanpa cover",
    href: "/?series=refill_pack#katalog",
    indented: true,
  },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [catalogDropdownOpen, setCatalogDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const { scrollToElement } = useSmoothScroll();

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setCatalogDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCatalogDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    closeMobile = false
  ) => {
    if (closeMobile) {
      setMobileOpen(false);
    }

    const hashIndex = href.indexOf("#");
    if (hashIndex !== -1 && pathname === "/") {
      const targetId = href.slice(hashIndex + 1);
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        e.preventDefault();
        window.history.replaceState(null, "", `/#${targetId}`);
        window.requestAnimationFrame(() => {
          scrollToElement(targetId);
        });
      }
    }
  };

  const handleCatalogSeriesClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    series: CatalogSeriesFilter,
    closeMobile = false
  ) => {
    setCatalogDropdownOpen(false);
    if (closeMobile) {
      setMobileOpen(false);
    }

    if (pathname === "/" || pathname === "/katalog") {
      e.preventDefault();
      const nextUrl =
        pathname === "/"
          ? series === "all"
            ? "/#katalog"
            : `/?series=${series}#katalog`
          : series === "all"
            ? "/katalog"
            : `/katalog?series=${series}`;

      window.history.replaceState(null, "", nextUrl);
      window.dispatchEvent(
        new CustomEvent(CATALOG_SERIES_EVENT, { detail: { series } })
      );

      const targetEl = document.getElementById("katalog");
      if (targetEl) {
        window.requestAnimationFrame(() => {
          scrollToElement("katalog");
        });
      }
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-canvas/95 backdrop-blur-sm border-b border-hairline">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[72px]">
          {/* Logo */}
          <Link
            href="/"
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-ink rounded-lg"
            aria-label="Kalapaper Beranda"
          >
            <BrandLogo variant="horizontal" size="sm" showSubtext />
          </Link>

          {/* Desktop Navigation — Inter 600 14px */}
          <nav
            className="hidden md:flex items-center gap-7"
            aria-label="Navigasi Utama"
          >
            {/* Katalog Grouped Dropdown (Stitch Zine & Archival Binder + Refill Pack) */}
            <div
              ref={dropdownRef}
              className="relative"
              onMouseEnter={() => setCatalogDropdownOpen(true)}
              onMouseLeave={() => setCatalogDropdownOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCatalogDropdownOpen((prev) => !prev)}
                aria-expanded={catalogDropdownOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-1 text-[14px] leading-[1.4] font-semibold text-ink hover:text-ink/65 transition-colors py-2 cursor-pointer"
              >
                <span>Katalog</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    catalogDropdownOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {catalogDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    role="menu"
                    className="absolute left-0 top-full pt-2 w-[340px] z-50"
                  >
                    <div className="bg-canvas border border-hairline rounded-[20px] shadow-[0_16px_40px_rgba(30,77,54,0.12)] p-2.5 space-y-1">
                      <div className="px-3 pt-1.5 pb-2 border-b border-hairline flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                          Pilih Seri Produk
                        </span>
                        <Link
                          href="/katalog"
                          onClick={() => setCatalogDropdownOpen(false)}
                          className="text-[11px] font-semibold text-ink hover:underline"
                        >
                          Semua Katalog →
                        </Link>
                      </div>

                      {CATALOG_MENU_ITEMS.map((item) => (
                        <Link
                          key={item.series}
                          href={item.href}
                          role="menuitem"
                          onClick={(e) =>
                            handleCatalogSeriesClick(e, item.series)
                          }
                          className={`group flex items-start gap-3 rounded-[14px] px-3 py-2.5 transition-colors hover:bg-surface-soft ${
                            item.indented
                              ? "ml-4 border-l-2 border-hairline rounded-l-none pl-3 bg-surface-soft/50"
                              : ""
                          }`}
                        >
                          <span
                            className={`mt-0.5 w-8 h-8 rounded-full border border-hairline flex items-center justify-center shrink-0 transition-colors group-hover:border-ink/40 ${
                              item.series === "binder"
                                ? "bg-primary/25 text-ink"
                                : item.series === "refill_pack"
                                  ? "bg-canvas text-ink"
                                  : "bg-canvas-mint text-ink"
                            }`}
                          >
                            {item.series === "stitch_zine" && (
                              <BookOpen className="w-4 h-4" />
                            )}
                            {item.series === "binder" && (
                              <FolderArchive className="w-4 h-4" />
                            )}
                            {item.series === "refill_pack" && (
                              <Layers className="w-3.5 h-3.5" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5">
                              {item.indented && (
                                <CornerDownRight
                                  className="w-3 h-3 text-muted shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="text-[13px] font-semibold text-ink leading-snug">
                                {item.label}
                              </span>
                              {item.badge && (
                                <span className="rounded-full bg-primary text-on-primary border border-ink/25 px-2 py-0.5 text-[10px] font-semibold leading-none">
                                  {item.badge}
                                </span>
                              )}
                            </span>
                            <span className="block text-[11px] text-muted leading-snug mt-0.5">
                              {item.subtitle}
                            </span>
                          </span>
                        </Link>
                      ))}

                      <div className="pt-1.5 mt-1 border-t border-hairline px-3 py-1.5">
                        <Link
                          href="/#perbandingan-seri"
                          onClick={(e) => {
                            setCatalogDropdownOpen(false);
                            handleNavClick(e, "/#perbandingan-seri");
                          }}
                          className="flex items-center justify-between text-[11px] font-semibold text-ink hover:text-ink/75"
                        >
                          <span>Bandingkan: Stitch Zine vs Binder</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={(e) => handleNavClick(e, item.href)}
                className="text-[14px] leading-[1.4] font-semibold text-ink hover:text-ink/65 transition-colors py-2"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Desktop CTA — compact pine pill (button-primary-sm) */}
          <div className="hidden md:flex items-center gap-3">
            <NavButton
              href="/order"
              trackSource="navbar"
              loadingLabel="Membuka..."
              className="editorial-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-[14px] leading-none"
            >
              <span>Pesan Sekarang</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </NavButton>
          </div>

          {/* Mobile Menu Toggle & Persistent Pill */}
          <div className="md:hidden flex items-center gap-2">
            <NavButton
              href="/order"
              trackSource="navbar"
              loadingLabel="..."
              className="editorial-btn-primary inline-flex items-center gap-1 px-4 py-2 text-xs leading-none"
            >
              <span>Pesan</span>
            </NavButton>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex items-center justify-center p-2 text-ink hover:bg-surface-soft rounded-full transition-colors cursor-pointer"
              aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer (Motion AnimatePresence) */}
      <AnimatePresence initial={false}>
        {mobileOpen && (
          <motion.div
            key="mobile-drawer"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden border-t border-hairline bg-canvas overflow-hidden"
          >
            <div className="px-4 pt-3 pb-5 space-y-1">
              {/* Mobile Katalog Series Group */}
              <div className="pb-2.5 mb-1 border-b border-hairline/70 space-y-1.5">
                <div className="flex items-center justify-between px-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                    Katalog Produk
                  </span>
                  <Link
                    href="/katalog"
                    onClick={() => setMobileOpen(false)}
                    className="text-xs font-semibold text-ink underline underline-offset-2"
                  >
                    Lihat Semua
                  </Link>
                </div>
                {CATALOG_MENU_ITEMS.map((item) => (
                  <Link
                    key={item.series}
                    href={item.href}
                    onClick={(e) =>
                      handleCatalogSeriesClick(e, item.series, true)
                    }
                    className={`block py-2 px-3 rounded-xl hover:bg-surface-soft transition-colors ${
                      item.indented
                        ? "ml-4 border-l-2 border-hairline rounded-l-none bg-surface-soft/50"
                        : ""
                    }`}
                  >
                    <span className="flex items-center gap-1.5 text-[14px] font-semibold text-ink">
                      {item.indented && (
                        <CornerDownRight
                          className="w-3.5 h-3.5 text-muted shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span>{item.label}</span>
                      {item.badge && (
                        <span className="rounded-full bg-primary text-on-primary border border-ink/25 px-2 py-0.5 text-[10px] font-semibold leading-none">
                          {item.badge}
                        </span>
                      )}
                    </span>
                    <span className="block text-[11px] text-muted mt-0.5">
                      {item.subtitle}
                    </span>
                  </Link>
                ))}
              </div>

              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.href, true)}
                  className="block py-3 px-2 text-[14px] font-semibold text-ink hover:bg-surface-soft rounded-xl border-b border-hairline/70 last:border-b-0"
                >
                  {item.label}
                </Link>
              ))}
              <div className="pt-4">
                <NavButton
                  href="/order"
                  trackSource="navbar"
                  loadingLabel="Membuka..."
                  onClick={() => setMobileOpen(false)}
                  className="editorial-btn-primary w-full py-3.5 px-5 text-sm inline-flex items-center justify-center gap-2"
                >
                  <span>Pesan Sekarang</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </NavButton>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
