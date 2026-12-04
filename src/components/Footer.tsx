import React from "react";
import Link from "next/link";
import { MapPin, BookOpen } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { AnchorLink } from "./AnchorLink";
import { MarketplaceLinks } from "./MarketplaceLinks";
import { NavButton } from "./NavButton";

function InstagramIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="bg-pine text-ivory border-t-2 border-pine mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-ivory/20">
          {/* Brand & Indie Publisher Note */}
          <div className="md:col-span-5 space-y-4">
            <div className="inline-block bg-offwhite px-4 py-3 border border-ivory/20">
              <BrandLogo variant="horizontal" size="md" showSubtext />
            </div>
            <p className="text-sm text-ivory/80 leading-relaxed max-w-sm pt-1">
              Penerbit mikro &amp; bengkel jilid buku saku foto kustom. Setiap eksemplar
              dicetak pada kertas foto matte dua sisi dan dijahit benang manual satu per satu.
            </p>
            <div className="flex items-center gap-4 pt-1">
              <a
                href="https://instagram.com/kalapaperid"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-turmeric hover:underline"
              >
                <InstagramIcon className="w-4 h-4" />
                @kalapaperid
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="font-serif text-base font-semibold text-turmeric tracking-wide">
              Navigasi
            </h3>
            <ul className="space-y-2 text-sm text-ivory/85">
              <li>
                <AnchorLink href="/#katalog" className="hover:text-turmeric transition-colors">
                  Katalog Zine
                </AnchorLink>
              </li>
              <li>
                <AnchorLink href="/#galeri" className="hover:text-turmeric transition-colors">
                  Galeri Hasil Cetak
                </AnchorLink>
              </li>
              <li>
                <NavButton
                  href="/order"
                  trackSource="footer"
                  loadingLabel="Membuka..."
                  className="hover:text-turmeric transition-colors inline-flex items-center gap-1.5"
                >
                  Form Pemesanan Custom
                </NavButton>
              </li>
              <li>
                <Link href="/track" className="hover:text-turmeric transition-colors">
                  Cek Status Pesanan
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-turmeric transition-colors">
                  Jurnal &amp; Panduan
                </Link>
              </li>
            </ul>
            <MarketplaceLinks variant="footer" />
          </div>

          {/* Colophon Box */}
          <div className="md:col-span-4">
            <div className="border border-ivory/25 bg-pine-dark/50 p-5 space-y-3">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-turmeric font-bold">
                <span>Kolofon Penerbit</span>
                <BookOpen className="w-3.5 h-3.5" />
              </div>
              <dl className="text-xs space-y-1.5 text-ivory/80 font-mono">
                <div className="flex justify-between gap-2">
                  <dt className="text-ivory/60">Cover:</dt>
                  <dd className="text-right">Concorde / Linen 220 gsm</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ivory/60">Isi Kertas:</dt>
                  <dd className="text-right">Matte Double Side 120 gsm</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ivory/60">Jilid:</dt>
                  <dd className="text-right">Jahit Benang Manual (Saddle-Stitch)</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ivory/60">Pre-Order:</dt>
                  <dd className="text-right">2–3 Hari Kerja</dd>
                </div>
              </dl>
              <div className="pt-2 border-t border-ivory/15 flex items-center gap-1.5 text-xs text-ivory/90 font-medium">
                <MapPin className="w-3.5 h-3.5 text-turmeric shrink-0" />
                <span>Dicetak &amp; dijilid tangan di Indonesia</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ivory/65">
          <p>
            &copy; {new Date().getFullYear()} Kalapaper — Memories &amp; Stories. Dicetak &amp;
            dijilid tangan di Indonesia.
          </p>
          <div className="flex items-center gap-5">
            <Link href="/terms" className="hover:text-turmeric transition-colors">
              Syarat &amp; Ketentuan
            </Link>
            <Link href="/privacy" className="hover:text-turmeric transition-colors">
              Kebijakan Privasi
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
