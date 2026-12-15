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
    <footer className="bg-canvas text-muted border-t border-hairline mt-auto">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-hairline">
          {/* Brand & Publisher Note */}
          <div className="md:col-span-5 space-y-4">
            <BrandLogo variant="horizontal" size="md" showSubtext />
            <p className="text-sm text-muted leading-relaxed max-w-sm">
              Penerbit mikro &amp; bengkel jilid buku saku foto kustom. Setiap eksemplar
              dicetak pada kertas foto matte dua sisi dan dijahit benang manual satu per satu.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="https://instagram.com/kalapaperid"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-soft hover:bg-canvas-mint border border-hairline hover:border-ink/30 text-ink text-sm font-semibold transition-colors"
              >
                <InstagramIcon className="w-4 h-4" />
                @kalapaperid
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-ink">
              Navigasi
            </h3>
            <ul className="space-y-2.5 text-sm text-muted">
              <li>
                <AnchorLink href="/#katalog" className="hover:text-ink transition-colors">
                  Katalog Zine
                </AnchorLink>
              </li>
              <li>
                <AnchorLink href="/#galeri" className="hover:text-ink transition-colors">
                  Galeri Hasil Cetak
                </AnchorLink>
              </li>
              <li>
                <NavButton
                  href="/order"
                  trackSource="footer"
                  loadingLabel="Membuka..."
                  className="hover:text-ink transition-colors inline-flex items-center gap-1.5"
                >
                  Form Pemesanan Custom
                </NavButton>
              </li>
              <li>
                <Link href="/track" className="hover:text-ink transition-colors">
                  Cek Status Pesanan
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-ink transition-colors">
                  Jurnal &amp; Panduan
                </Link>
              </li>
            </ul>
            <MarketplaceLinks variant="footer" />
          </div>

          {/* Technical Spec Box */}
          <div className="md:col-span-4">
            <div className="bg-surface-soft border border-hairline rounded-[20px] p-5 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-ink">
                <span>Spesifikasi Cetak Bengkel</span>
                <BookOpen className="w-4 h-4 text-ink" />
              </div>
              <dl className="text-xs space-y-2 text-muted">
                <div className="flex justify-between gap-2">
                  <dt>Cover:</dt>
                  <dd className="text-right font-medium text-ink">Concorde / Linen 220 gsm</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Isi Kertas:</dt>
                  <dd className="text-right font-medium text-ink">Matte Double Side 120 gsm</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Jilid:</dt>
                  <dd className="text-right font-medium text-ink">Jahit Benang Manual</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Pre-Order:</dt>
                  <dd className="text-right font-medium text-ink">2–3 Hari Kerja</dd>
                </div>
              </dl>
              <div className="pt-3 border-t border-hairline flex items-center gap-1.5 text-xs font-medium text-ink">
                <MapPin className="w-3.5 h-3.5 text-ink shrink-0" />
                <span>Dicetak &amp; dijilid tangan di Indonesia</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
          <p>
            &copy; {new Date().getFullYear()} Kalapaper — Memories &amp; Stories. Dicetak &amp;
            dijilid tangan di Indonesia.
          </p>
          <div className="flex items-center gap-5">
            <Link href="/terms" className="hover:text-ink transition-colors">
              Syarat &amp; Ketentuan
            </Link>
            <Link href="/privacy" className="hover:text-ink transition-colors">
              Kebijakan Privasi
            </Link>
            <Link href="/admin" className="hover:text-ink transition-colors">
              Admin Bengkel
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
