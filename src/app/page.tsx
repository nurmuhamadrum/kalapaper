import React from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CatalogSection } from "@/components/CatalogSection";
import { HeroProcessVideo } from "@/components/HeroProcessVideo";
import { MarketplaceLinks } from "@/components/MarketplaceLinks";
import { NavButton } from "@/components/NavButton";
import { GalleryLightboxGrid } from "@/components/GalleryLightboxGrid";
import { HashScrollHandler } from "@/components/HashScrollHandler";
import { AnchorLink } from "@/components/AnchorLink";
import { getActiveProducts } from "@/lib/products";
import { getSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const GALLERY_ITEMS = [
  {
    src: "/images/gallery-stitch-pastel.jpg",
    alt: "Detail jahitan benang saddle-stitch manual warna hijau pinus pada punggung zine cover kuning pastel",
    caption: "Punggung dijahit benang linen hijau pinus secara manual agar nyaman dibuka penuh.",
    aspect: "aspect-[4/3]",
  },
  {
    src: "/images/gallery-spread-pastel.jpg",
    alt: "Tampilan dalam spread dua halaman photo zine A5 pada kertas foto matte 120 gsm dengan cover biru pastel",
    caption: "Kertas foto matte dua sisi 120 gsm, hangat dan tidak memantulkan cahaya.",
    aspect: "aspect-[4/3]",
  },
  {
    src: "/images/gallery-covers-pastel-v2.jpg",
    alt: "Empat varian warna cover kertas bertekstur Concorde Linen Pastel 220 gsm Kalapaper: Kuning, Biru, Hijau, dan Merah Muda",
    caption: "Empat warna cover kertas bertekstur Concorde / Linen 220 gsm.",
    aspect: "aspect-[4/3]",
  },
  {
    src: "/images/gallery-finished-v2.jpg",
    alt: "Hasil jadi buku saku photo zine Kalapaper ukuran A5 dan A6 dalam 4 pilihan warna cover pastel siap dibawa atau dihadiahkan",
    caption: "Format saku A6 dan editorial A5, ringkas dibawa dan awet disimpan di rak.",
    aspect: "aspect-[4/3]",
  },
  {
    src: "/images/gallery-cover-full.jpg",
    alt: "Contoh photo zine Kalapaper dengan cover foto penuh (full bleed) dan cover foto berbingkai jilid jahit tangan",
    caption: "Opsi cover foto penuh (full bleed) maupun foto berbingkai dengan jahit benang punggung.",
    aspect: "aspect-[4/3]",
  },
];

const FAQ_ITEMS = [
  {
    q: "Berapa lama proses cetak dan jahit tangan?",
    a: "Estimasi pengerjaan Pre-Order adalah 2–3 hari kerja setelah pembayaran Midtrans terverifikasi, karena setiap eksemplar ditata, dicetak matte dua sisi, dilipat, dan dijahit benang manual satu per satu.",
  },
  {
    q: "Berapa jumlah foto yang disarankan?",
    a: "Untuk paket 24 halaman disarankan 20–28 foto (A6/A5), sedangkan edisi 32 halaman idealnya 26–36 foto. Jasa tata letak sudah termasuk sesuai tema yang kamu pilih.",
  },
  {
    q: "Apakah benar gratis ongkir ke seluruh Indonesia?",
    a: "Ya. Seluruh pesanan sudah termasuk gratis ongkos kirim ke seluruh wilayah Indonesia tanpa minimal pembelian dan tanpa biaya tambahan saat checkout.",
  },
  {
    q: "Bagaimana keamanan foto yang saya unggah?",
    a: "Foto disimpan di penyimpanan privat khusus tim bengkel untuk keperluan cetak, dan akan terhapus secara otomatis dari server setelah 7 hari.",
  },
  {
    q: "Apakah bisa cetak Hitam Putih (Black & White) dan unggah file ZIP?",
    a: "Bisa. Di halaman pemesanan kamu dapat memilih mode cetak Berwarna (Full Color) atau Hitam Putih (Black & White) tanpa tambahan biaya. Foto juga dapat diunggah langsung, dalam 1 file arsip .zip (maks. 50 MB), atau melalui link Google Drive.",
  },
];

export default async function HomePage() {
  const products = await getActiveProducts();
  const siteUrl = getSiteUrl();

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Kalapaper",
    url: siteUrl,
    logo: `${siteUrl}/icon.svg`,
    sameAs: ["https://instagram.com/kalapaperid"],
    description:
      "Bengkel jilid buku saku photo zine custom ukuran A6 dan A5 dengan jahit benang manual di Indonesia.",
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <div className="min-h-screen flex flex-col">
      <HashScrollHandler />
      <Navbar />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([organizationJsonLd, faqJsonLd]),
        }}
      />

      <main className="flex-1">
        {/* ================================================================
            HERO SECTION
           ================================================================ */}
        <section className="border-b border-pine/15">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Copy Column */}
              <div className="lg:col-span-7 space-y-6">
                <p className="text-xs font-mono uppercase tracking-[0.18em] text-muted">
                  Custom Photo Zine · A6 &amp; A5
                </p>

                <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold text-pine leading-[1.08] tracking-tight">
                  Buku saku foto, dijahit tangan.
                </h1>

                <p className="text-base sm:text-lg text-charcoal/85 leading-relaxed max-w-xl">
                  Cetak 20–36 foto pilihanmu ke dalam buku saku 24 atau 32 halaman. Cover kertas
                  bertekstur Concorde/Linen 220 gsm, isi kertas foto matte dua sisi 120 gsm, dan
                  dijilid jahit benang manual.
                </p>

                {/* Primary CTA & Anchor */}
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <NavButton
                    href="/order"
                    trackSource="hero"
                    loadingLabel="Membuka form..."
                    className="editorial-btn-primary inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm sm:text-base rounded-sm"
                  >
                    Pesan Sekarang
                    <ArrowRight className="w-4 h-4" />
                  </NavButton>
                  <AnchorLink
                    href="/#katalog"
                    className="text-sm font-semibold text-pine hover:underline underline-offset-4 px-2 py-2"
                  >
                    Lihat daftar harga ↓
                  </AnchorLink>
                </div>

                <p className="text-xs text-muted pt-1">
                  <strong className="text-pine font-semibold">
                    Gratis ongkir seluruh Indonesia khusus order via website
                  </strong>{" "}
                  · Pre-Order 2–3 hari kerja · Pembayaran via Midtrans
                </p>

                <MarketplaceLinks variant="hero" />
              </div>

              {/* Right Showcase Column */}
              <div className="lg:col-span-5">
                <figure className="mx-auto max-w-md lg:max-w-none space-y-2.5">
                  <div className="border border-pine/20 bg-offwhite p-2">
                    <HeroProcessVideo
                      src="/videos/hero-zine-process.mp4"
                      poster="/images/hero-video-poster.jpg"
                    />
                  </div>
                  <figcaption className="flex items-center justify-between text-xs text-muted px-0.5">
                    <span>Proses potong, lipat, dan jahit tangan di bengkel Kalapaper</span>
                    <span className="font-mono text-pine/80">A6 / A5</span>
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION: KATALOG PRODUK (LANGSUNG DI BAWAH HERO)
           ================================================================ */}
        <CatalogSection products={products} />

        {/* ================================================================
            SECTION: ENTRYPOINT MARKETPLACE + KEUNGGULAN GRATIS ONGKIR WEBSITE
           ================================================================ */}
        <MarketplaceLinks variant="banner" />

        {/* ================================================================
            SECTION: ALUR PEMESANAN RINGKAS (1 BARIS INLINE)
           ================================================================ */}
        <section className="border-y border-pine/15 bg-offwhite">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <p className="font-serif text-lg font-semibold text-pine shrink-0">
                Alur pemesanan
              </p>
              <ol className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-8 text-sm text-charcoal/85 flex-1 lg:max-w-4xl">
                <li className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs text-pine font-bold">01</span>
                  <span>
                    Pilih ukuran, jumlah halaman, warna cover, pilihan cetak berwarna atau hitam
                    putih, dan tema layout.
                  </span>
                </li>
                <li className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs text-pine font-bold">02</span>
                  <span>
                    Unggah 20–36 foto, file arsip .zip (maks. 50 MB), atau tempel link Google Drive.
                  </span>
                </li>
                <li className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs text-pine font-bold">03</span>
                  <span>Bayar lewat Midtrans, lalu kami cetak, jahit, dan kirim 2–3 hari kerja.</span>
                </li>
              </ol>
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION: GALERI HASIL CETAK
           ================================================================ */}
        <section id="galeri" className="py-16 sm:py-20 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-1.5">
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-pine tracking-tight">
                  Detail fisik hasil cetak
                </h2>
                <p className="text-sm sm:text-base text-muted">
                  Tekstur kertas cover, halaman matte dua sisi, dan jahitan benang punggung buku.
                </p>
              </div>
              <a
                href="https://instagram.com/kalapaperid"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-pine hover:underline underline-offset-4 shrink-0"
              >
                @kalapaperid ↗
              </a>
            </div>

            <GalleryLightboxGrid items={GALLERY_ITEMS} />
          </div>
        </section>

        {/* ================================================================
            SECTION: FAQ RINGKAS + AJAKAN PESAN
           ================================================================ */}
        <section className="border-t border-pine/15 bg-offwhite py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              <div className="lg:col-span-4 space-y-4">
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-pine tracking-tight">
                  Pertanyaan yang sering ditanyakan
                </h2>
                <p className="text-sm text-muted leading-relaxed">
                  Masih ragu soal jumlah foto, ukuran, atau pengiriman? Cek jawaban singkat di
                  samping atau langsung mulai susun pesananmu.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <NavButton
                    href="/order"
                    trackSource="bottom_cta"
                    loadingLabel="Membuka form..."
                    className="editorial-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm rounded-sm"
                  >
                    Mulai Pesan
                    <ArrowRight className="w-4 h-4" />
                  </NavButton>
                  <NavButton
                    href="/track"
                    loadingLabel="Membuka pelacakan..."
                    className="editorial-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm rounded-sm"
                  >
                    Lacak Pesanan
                  </NavButton>
                </div>
              </div>

              <div className="lg:col-span-8 divide-y divide-pine/15 border-y border-pine/15">
                {FAQ_ITEMS.map((item, idx) => (
                  <details
                    key={item.q}
                    open={idx === 0}
                    className="group py-4 sm:py-5"
                  >
                    <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-serif text-base sm:text-lg font-semibold text-pine">
                      <span>{item.q}</span>
                      <ChevronDown className="w-4 h-4 text-muted shrink-0 transition-transform group-open:rotate-180" />
                    </summary>
                    <p className="mt-2.5 text-sm text-charcoal/80 leading-relaxed pr-8">
                      {item.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
