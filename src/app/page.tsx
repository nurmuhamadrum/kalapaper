import React, { Suspense } from "react";
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  CreditCard,
  ShieldCheck,
  Sparkles,
  Truck,
  Upload,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CatalogSection } from "@/components/CatalogSection";
import { SeriesComparisonSection } from "@/components/SeriesComparisonSection";
import { HeroProcessVideo } from "@/components/HeroProcessVideo";
import { MarketplaceLinks } from "@/components/MarketplaceLinks";
import { NavButton } from "@/components/NavButton";
import { GalleryLightboxGrid } from "@/components/GalleryLightboxGrid";
import { HashScrollHandler } from "@/components/HashScrollHandler";
import { AnchorLink } from "@/components/AnchorLink";
import { FaqAccordion } from "@/components/FaqAccordion";
import { HomeScrollAnimations } from "@/components/motion/HomeScrollAnimations";
import { HeroRotatingText } from "@/components/motion/HeroRotatingText";
import { MascotFigure } from "@/components/motion/MascotFigure";
import { getActiveProducts } from "@/lib/products";
import { getSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const TICKER_ITEMS = [
  "Gratis Ongkir Seluruh Indonesia",
  "Jilid Jahit Benang Tangan (Saddle-Stitch)",
  "Cover Bertekstur Concorde / Linen 220 gsm",
  "Kertas Foto Matte Double Side 120 gsm",
  "Ukuran A6 Saku & A5 Editorial",
  "Opsi Cetak Full Color & Hitam Putih (B&W)",
  "Foto Privat Terhapus Otomatis Setelah 7 Hari",
  "Pembayaran Aman & Otomatis via DOKU",
];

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
    src: "/images/gallery-covers-pastel-v5.jpg",
    alt: "Empat varian warna cover kertas bertekstur Concorde Linen Pastel 220 gsm Kalapaper: Kuning, Biru, Hijau, dan Merah Muda",
    caption: "Empat warna cover kertas bertekstur Concorde / Linen 220 gsm.",
    aspect: "aspect-[4/3]",
  },
  {
    src: "/images/gallery-finished-v5.jpg",
    alt: "Hasil jadi buku saku photo zine Kalapaper ukuran A5 dan A6 dalam 4 pilihan warna cover pastel siap dibawa atau dihadiahkan",
    caption: "Format saku A6 dan editorial A5, ringkas dibawa dan awet disimpan di rak.",
    aspect: "aspect-[4/3]",
  },
  {
    src: "/images/gallery-cover-full-v5.jpg",
    alt: "Contoh photo zine Kalapaper dengan cover foto penuh (full bleed) dan cover foto berbingkai jilid jahit tangan",
    caption: "Opsi cover foto penuh (full bleed) maupun foto berbingkai dengan jahit benang punggung.",
    aspect: "aspect-[4/3]",
  },
];

const FAQ_ITEMS = [
  {
    q: "Berapa lama proses cetak dan jahit tangan?",
    a: "Estimasi pengerjaan Pre-Order adalah 2–3 hari kerja setelah pembayaran DOKU terverifikasi, karena setiap eksemplar ditata, dicetak matte dua sisi, dilipat, dan dijahit benang manual satu per satu.",
  },
  {
    q: "Berapa jumlah foto yang disarankan?",
    a: "Untuk paket 24 halaman disarankan 20–28 foto (A6/A5), sedangkan edisi 32 halaman idealnya 26–36 foto. Jasa tata letak sudah termasuk sesuai tema yang kamu pilih.",
  },
  {
    q: "Apakah benar gratis ongkir ke seluruh Indonesia?",
    a: "Ya. Seluruh pesanan via website sudah termasuk gratis ongkos kirim ke seluruh wilayah Indonesia tanpa minimal pembelian dan tanpa biaya tambahan saat checkout.",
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
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <HashScrollHandler />
      <Navbar />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([organizationJsonLd, faqJsonLd]),
        }}
      />

      <main className="flex-1">
        <HomeScrollAnimations>
        {/* ================================================================
            HERO BAND — Warm Ivory Paper (#F1ECE1) + Pine Green & Turmeric CTA
           ================================================================ */}
        <section data-gsap-hero-section className="bg-canvas-mint border-b border-hairline">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 sm:pt-20 sm:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Copy Column */}
              <div className="lg:col-span-7 space-y-6">
                <div
                  data-gsap-hero
                  className="inline-flex items-center gap-2 rounded-full bg-canvas border border-ink px-3.5 py-1.5 text-xs font-semibold text-ink"
                >
                  <span className="w-2 h-2 rounded-full bg-primary shrink-0" aria-hidden="true" />
                  <span>Photo Zine &amp; Archival Binder · Gratis Ongkir Se-Indonesia</span>
                </div>

                <h1
                  data-gsap-hero
                  className="font-display text-[32px] sm:text-[50px] lg:text-[54px] xl:text-[62px] font-bold text-ink leading-[1.06] tracking-[-0.02em] pt-2 sm:pt-3"
                >
                  <span className="inline-flex items-end gap-3 sm:gap-4 border-b-[5px] sm:border-b-[6px] border-primary pb-1 max-w-full">
                    <span className="flex flex-col min-w-0">
                      <span>Zine &amp; album foto,</span>
                      <HeroRotatingText
                        words={[
                          "dijahit tangan.",
                          "jilid baut buku.",
                          "jilid 6-ring.",
                          "bisa isi ulang.",
                        ]}
                      />
                    </span>
                    <span className="w-[74px] sm:w-[106px] lg:w-[112px] xl:w-[130px] shrink-0 -mb-[11px] sm:-mb-[15px] lg:-mb-[15px] xl:-mb-[17px] z-10">
                      <MascotFigure
                        src="/images/mascot/mascot-hero-peek.png"
                        alt="Maskot Kalapaper mengintip ceria di samping judul"
                        width={621}
                        height={720}
                        variant="peek"
                        priority
                        sizes="(max-width: 640px) 74px, (max-width: 1024px) 106px, 130px"
                      />
                    </span>
                  </span>
                </h1>

                <p
                  data-gsap-hero
                  className="font-sans text-[17px] sm:text-[18px] font-light text-ink/80 leading-[1.6] max-w-xl"
                >
                  Cetak 20–72 foto pilihanmu menjadi Stitch Zine jahit benang (24–32 hal) atau
                  Archival Binder hardcover yang refillable (40–60 hal). Cover Concorde/Linen
                  220 gsm &amp; isi matte dua sisi 120 gsm.
                </p>

                {/* Primary Turmeric CTA Pill + Secondary Pine Outline Pill */}
                <div data-gsap-hero className="flex flex-wrap items-center gap-3.5 pt-1">
                  <NavButton
                    href="/order"
                    trackSource="hero"
                    loadingLabel="Membuka form..."
                    className="jr-btn-green inline-flex items-center justify-center gap-2 px-8 py-3.5 text-[15px]"
                  >
                    <span>Pesan Sekarang</span>
                    <ArrowRight className="w-4 h-4" />
                  </NavButton>
                  <AnchorLink
                    href="/#katalog"
                    className="editorial-btn-secondary inline-flex items-center justify-center gap-1.5 px-7 py-3.5 text-[15px]"
                  >
                    Lihat Katalog
                  </AnchorLink>
                </div>

                <div data-gsap-hero>
                  <MarketplaceLinks variant="hero" />
                </div>
              </div>

              {/* Right Showcase Column — Jobright Video Card (16px radius, 1px border) */}
              <div className="lg:col-span-5" data-gsap-hero>
                <figure
                  data-gsap-hero-video
                  className="mx-auto max-w-md lg:max-w-none space-y-3"
                >
                  <div className="bg-canvas border border-ink rounded-[16px] overflow-hidden shadow-[0_14px_36px_rgba(0,0,0,0.08)]">
                    <HeroProcessVideo
                      src="/videos/hero-zine-process.mp4"
                      poster="/images/hero-video-poster.jpg"
                    />
                  </div>
                  <figcaption className="flex items-center justify-between text-xs text-ink/70 px-1 font-medium">
                    <span>Proses potong, lipat &amp; jahit tangan di bengkel Kalapaper</span>
                    <span className="inline-flex items-center rounded-full bg-canvas border border-hairline px-2.5 py-0.5 font-semibold text-ink">
                      A6 / A5
                    </span>
                  </figcaption>
                </figure>
              </div>
            </div>

            {/* Trust Stats Row on Mint Band (Jobright stat-item) */}
            <div className="mt-14 pt-10 border-t border-ink/10 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
              <div data-gsap-stat className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-canvas border border-ink flex items-center justify-center shrink-0">
                  <Truck className="w-5 h-5 text-ink" />
                </div>
                <div>
                  <p className="font-display text-[28px] sm:text-[32px] font-bold text-ink leading-tight">
                    Gratis Ongkir
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-ink/70">
                    Seluruh Indonesia khusus order via website
                  </p>
                </div>
              </div>

              <div data-gsap-stat className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-canvas border border-ink flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5 text-ink" />
                </div>
                <div>
                  <p className="font-display text-[28px] sm:text-[32px] font-bold text-ink leading-tight">
                    2–3 Hari Kerja
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-ink/70">
                    Pre-Order cetak matte 120 gsm &amp; jahit manual
                  </p>
                </div>
              </div>

              <div data-gsap-stat className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-canvas border border-ink flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-ink" />
                </div>
                <div>
                  <p className="font-display text-[28px] sm:text-[32px] font-bold text-ink leading-tight">
                    Privasi Terjaga
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-ink/70">
                    Foto otomatis terhapus dari server setelah 7 hari
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            FULL-WIDTH PINE GREEN MARQUEE TICKER (#1E4D36 + Turmeric Dots)
           ================================================================ */}
        <div
          aria-label="Keunggulan Kalapaper"
          className="bg-ink text-on-dark py-3.5 overflow-hidden select-none"
        >
          <div className="jr-marquee-track items-center gap-8">
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
              <div
                key={`${item}-${idx}`}
                className="inline-flex items-center gap-3 text-sm font-medium tracking-wide whitespace-nowrap pr-4"
              >
                <span
                  className="w-2 h-2 rounded-full bg-primary shrink-0"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ================================================================
            SECTION: KATALOG PRODUK (WHITE BAND)
           ================================================================ */}
        <Suspense
          fallback={
            <section id="katalog" className="bg-canvas py-20 sm:py-24">
              <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-sm text-muted">
                Memuat katalog produk Kalapaper...
              </div>
            </section>
          }
        >
          <CatalogSection products={products} />
        </Suspense>

        {/* ================================================================
            SECTION: PERBANDINGAN SERI (STITCH ZINE VS ARCHIVAL BINDER)
           ================================================================ */}
        <SeriesComparisonSection />

        {/* ================================================================
            SECTION: ALUR PEMESANAN — Warm Ivory Paper Feature Band (#F1ECE1)
           ================================================================ */}
        <section id="proses" className="bg-canvas-mint border-y border-hairline py-20 sm:py-24 scroll-mt-20">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
            <div data-gsap-reveal className="text-center max-w-2xl mx-auto mb-14 space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas border border-ink px-3.5 py-1 text-xs font-semibold text-ink">
                <Sparkles className="w-3.5 h-3.5 text-ink" />
                Cara Kerja Bengkel
              </span>
              <h2 className="font-display text-[36px] sm:text-[48px] font-bold text-ink leading-[1.12]">
                Tiga langkah menuju buku saku fisik
              </h2>
              <p className="text-base font-light text-ink/75">
                Cukup kirim fotomu — tim tata letak dan jilid Kalapaper yang merapikan semuanya
                sampai siap dikirim ke depan pintumu.
              </p>
            </div>

            <ol className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              <li data-gsap-process-card className="jr-feature-card p-7 sm:p-8 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-14 h-14 rounded-full bg-canvas-mint border border-ink flex items-center justify-center font-display text-2xl font-bold text-ink">
                      01
                    </div>
                    <div className="w-10 h-10 rounded-full bg-surface-soft flex items-center justify-center text-ink">
                      <BookOpen className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="font-display text-[24px] font-bold text-ink leading-snug">
                    Pilih Spesifikasi Buku
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">
                    Tentukan ukuran A6/A5, 24 atau 32 halaman, warna cover kertas bertekstur, gaya
                    foto cover, cetak berwarna atau hitam putih, dan tema layout.
                  </p>
                </div>
                <div className="pt-3 border-t border-hairline">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
                    Live Preview Cover &amp; Spread
                  </span>
                </div>
              </li>

              <li data-gsap-process-card className="jr-feature-card p-7 sm:p-8 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-14 h-14 rounded-full bg-canvas-mint border border-ink flex items-center justify-center font-display text-2xl font-bold text-ink">
                      02
                    </div>
                    <div className="w-10 h-10 rounded-full bg-surface-soft flex items-center justify-center text-ink">
                      <Upload className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="font-display text-[24px] font-bold text-ink leading-snug">
                    Unggah Foto atau ZIP
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">
                    Unggah 20–36 foto langsung dari galeri HP, kirim 1 arsip <code className="font-mono text-ink">.zip</code>{" "}
                    (maks. 50 MB), atau tempel tautan folder Google Drive.
                  </p>
                </div>
                <div className="pt-3 border-t border-hairline">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
                    Gratis Jasa Tata Letak Editorial
                  </span>
                </div>
              </li>

              <li data-gsap-process-card className="jr-feature-card p-7 sm:p-8 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-14 h-14 rounded-full bg-canvas-mint border border-ink flex items-center justify-center font-display text-2xl font-bold text-ink">
                      03
                    </div>
                    <div className="w-10 h-10 rounded-full bg-surface-soft flex items-center justify-center text-ink">
                      <CreditCard className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="font-display text-[24px] font-bold text-ink leading-snug">
                    Bayar via DOKU &amp; Kirim
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">
                    Pembayaran terverifikasi otomatis, lalu kami tata, cetak matte 120 gsm, jahit
                    benang manual satu per satu, dan kirim dalam 2–3 hari kerja.
                  </p>
                </div>
                <div className="pt-3 border-t border-hairline">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
                    Lacak Progres Bengkel Secara Live
                  </span>
                </div>
              </li>
            </ol>
          </div>
        </section>

        {/* ================================================================
            SECTION: GALERI HASIL CETAK (WHITE BAND)
           ================================================================ */}
        <section id="galeri" className="bg-canvas py-20 sm:py-24 scroll-mt-20">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas-mint border border-ink/15 px-3 py-1 text-xs font-semibold text-ink">
                  Galeri Hasil Cetak
                </span>
                <h2 className="font-display text-[36px] sm:text-[48px] font-bold text-ink leading-[1.12]">
                  Detail fisik hasil cetak
                </h2>
                <p className="text-base font-light text-muted max-w-xl">
                  Tekstur kertas cover 220 gsm, halaman matte dua sisi 120 gsm, dan jahitan benang
                  punggung buku yang bisa dibuka datar.
                </p>
              </div>
              <a
                href="https://instagram.com/kalapaperid"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-soft hover:bg-canvas-mint border border-hairline hover:border-ink text-sm font-semibold text-ink transition-colors shrink-0"
              >
                @kalapaperid
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>

            <GalleryLightboxGrid items={GALLERY_ITEMS} />
          </div>
        </section>

        {/* ================================================================
            SECTION: ENTRYPOINT MARKETPLACE + KEUNGGULAN GRATIS ONGKIR WEBSITE
           ================================================================ */}
        <MarketplaceLinks variant="banner" />

        {/* ================================================================
            PINE GREEN FEATURED QUOTE BAND (#1E4D36 + Turmeric Accent)
           ================================================================ */}
        <section className="bg-ink text-on-dark py-20 sm:py-24">
          <div className="max-w-[1000px] mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
            <span
              data-gsap-dark-band
              className="inline-flex items-center gap-2 rounded-full bg-on-dark/10 border border-on-dark/20 px-4 py-1 text-xs font-semibold text-accent-cream"
            >
              <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
              Janji Kualitas Bengkel Kalapaper
            </span>
            <blockquote
              data-gsap-dark-band
              className="font-display text-[28px] sm:text-[38px] lg:text-[42px] font-semibold leading-[1.2] text-on-dark"
            >
              &ldquo;Foto terbaik tidak seharusnya hanya diam di galeri ponsel. Setiap zine kami
              cetak pada kertas matte hangat dan{" "}
              <span className="text-primary">dijahit benang tangan satu per satu</span> agar
              layak disimpan bertahun-tahun.&rdquo;
            </blockquote>
            <p data-gsap-dark-band className="text-sm text-on-dark/75 font-medium">
              Kalapaper — Penerbit Mikro &amp; Bengkel Jilid Tangan Indonesia
            </p>
          </div>
        </section>

        {/* ================================================================
            SECTION: FAQ + CLOSING CTA — Warm Ivory Paper Band (#F1ECE1)
           ================================================================ */}
        <section className="bg-canvas-mint py-20 sm:py-24">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              <div data-gsap-reveal className="lg:col-span-4 space-y-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas border border-ink px-3 py-1 text-xs font-semibold text-ink">
                  Tanya Jawab
                </span>
                <h2 className="font-display text-[32px] sm:text-[40px] font-bold text-ink leading-[1.15]">
                  Pertanyaan yang sering ditanyakan
                </h2>
                <p className="text-sm sm:text-base font-light text-ink/75 leading-relaxed">
                  Masih ragu soal jumlah foto, ukuran, atau pengiriman? Cek jawaban singkat di
                  samping atau langsung mulai susun pesananmu.
                </p>
              </div>

              <div data-gsap-reveal className="lg:col-span-8">
                <FaqAccordion items={FAQ_ITEMS} />
              </div>
            </div>

            {/* Closing CTA Card with Signature Turmeric Pill */}
            <div
              data-gsap-reveal
              className="jr-feature-card p-6 sm:p-10 lg:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 lg:gap-8"
            >
              <div className="space-y-3 max-w-2xl">
                <h2 className="font-display text-[30px] sm:text-[42px] lg:text-[44px] font-bold text-ink leading-[1.12]">
                  Siap ubah galeri fotomu jadi buku saku nyata?
                </h2>
                <p className="text-sm sm:text-base font-light text-muted leading-relaxed">
                  Pilih ukuran A6 atau A5, lihat simulasi cover secara langsung, dan nikmati gratis
                  ongkir ke seluruh Indonesia khusus pemesanan di website.
                </p>
              </div>
              <div className="w-full lg:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <NavButton
                  href="/order"
                  trackSource="bottom_cta"
                  loadingLabel="Membuka form..."
                  className="jr-btn-green w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 sm:px-9 py-3.5 sm:py-4 text-[15px] sm:text-[16px] whitespace-nowrap"
                >
                  <span>Mulai Buat Zine</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </NavButton>
                <NavButton
                  href="/track"
                  loadingLabel="Membuka..."
                  className="editorial-btn-secondary w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-6 py-3.5 sm:py-4 text-[15px] whitespace-nowrap"
                >
                  Lacak Pesanan
                </NavButton>
              </div>
            </div>
          </div>
        </section>
        </HomeScrollAnimations>
      </main>

      <Footer />
    </div>
  );
}
