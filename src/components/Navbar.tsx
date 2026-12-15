"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { BrandLogo } from "./BrandLogo";
import { NavButton } from "./NavButton";
import { useSmoothScroll } from "@/components/motion/SmoothScrollProvider";

const NAV_LINKS = [
  { href: "/#katalog", label: "Katalog" },
  { href: "/#proses", label: "Cara Pesan" },
  { href: "/#galeri", label: "Galeri" },
  { href: "/blog", label: "Jurnal" },
  { href: "/track", label: "Lacak Pesanan" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollToElement } = useSmoothScroll();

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

          {/* Desktop Navigation — Jobright Inter 600 14px */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Navigasi Utama">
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

          {/* Desktop CTA — Jobright compact black pill (button-primary-sm) */}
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

          {/* Mobile Menu Toggle & Persistent Black Pill */}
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
            <div className="px-4 pt-2 pb-5 space-y-1">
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
