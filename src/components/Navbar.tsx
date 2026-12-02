"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X, ArrowRight } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { NavButton } from "./NavButton";

const NAV_LINKS = [
  { href: "/#katalog", label: "Katalog" },
  { href: "/#cara-pesan", label: "Cara Pesan" },
  { href: "/#galeri", label: "Galeri" },
  { href: "/track", label: "Lacak Pesanan" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-ivory/95 backdrop-blur-sm border-b-2 border-pine">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link
            href="/"
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-pine rounded"
            aria-label="Kalapaper Beranda"
          >
            <BrandLogo variant="horizontal" size="md" showSubtext />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8" aria-label="Navigasi Utama">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm font-semibold text-charcoal hover:text-pine transition-colors relative after:content-[''] after:absolute after:left-0 after:-bottom-1 after:h-[2px] after:w-0 after:bg-turmeric hover:after:w-full after:transition-all"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Desktop CTA */}
          <div className="hidden md:flex items-center gap-3">
            <NavButton
              href="/order"
              loadingLabel="Membuka..."
              className="editorial-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm rounded-sm"
            >
              Pesan Sekarang
              <ArrowRight className="w-4 h-4" />
            </NavButton>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center p-2 border-[1.5px] border-pine bg-offwhite text-pine rounded-sm"
            aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t-[1.5px] border-pine bg-offwhite">
          <div className="px-4 pt-3 pb-5 space-y-2">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block py-2.5 px-3 text-sm font-semibold text-charcoal hover:bg-ivory hover:text-pine border-b border-pine/10"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-3">
              <NavButton
                href="/order"
                loadingLabel="Membuka..."
                onClick={() => setMobileOpen(false)}
                className="editorial-btn-primary w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm rounded-sm"
              >
                Pesan Sekarang
                <ArrowRight className="w-4 h-4" />
              </NavButton>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
