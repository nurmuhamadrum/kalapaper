import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookMarked,
  Camera,
  CheckCircle2,
  Scissors,
  Sparkles,
  Upload,
  CreditCard,
  Search,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CatalogSection } from "@/components/CatalogSection";
import { HeroProcessVideo } from "@/components/HeroProcessVideo";
import { NavButton } from "@/components/NavButton";
import { BlurImage } from "@/components/BlurImage";
import { getActiveProducts } from "@/lib/products";
import { formatIndonesianDate, getAllBlogPosts } from "@/lib/blog";
import { getSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const ORDER_STEPS = [
  {
    number: "01",
    title: "Pilih Ukuran & Tema Template",
    description:
      "Tentukan format A6 atau A5 (24–32 halaman), pilih warna kertas cover bertekstur, serta gaya layout editorial yang paling sesuai dengan ceritamu.",
    icon: BookMarked,
    detail: "4 Warna Cover • 4 Template Editorial",
  },
  {
    number: "02",
    title: "Upload 24–32 Foto & Catatan",
    description:
      "Unggah foto terbaik langsung dari galeri perangkatmu atau tempel tautan folder Google Drive, lengkap dengan judul cover depan dan teks kolofon belakang.",
    icon: Upload,
    detail: "Upload Langsung atau Link Google Drive",
  },
  {
    number: "03",
    title: "Bayar & Proses Cetak Jahit Tangan (PO 3–5 Hari)",
    description:
      "Selesaikan pembayaran secara praktis melalui Midtrans (QRIS, Virtual Account, atau E-Wallet) dengan gratis ongkir ke seluruh Indonesia. Tim bengkel kami akan menata layout, mencetak matte dua sisi, dan menjahitnya manual satu per satu.",
    icon: CreditCard,
    detail: "Gratis Ongkir Seluruh Indonesia • Pelacakan Real-Time",
  },
];

const GALLERY_ITEMS = [
  {
    src: "/images/gallery-stitch-pastel.jpg",
    alt: "Detail jahitan benang saddle-stitch manual warna hijau pinus pada punggung zine cover kuning pastel",
    tag: "Detail Jilid",
    title: "Jahit Benang Manual (Saddle-Stitch)",
    caption:
      "Punggung buku dijahit benang linen hijau pinus secara manual sehingga kuat, taktil, dan nyaman dibuka penuh.",
    span: "md:col-span-5",
    aspect: "aspect-square",
  },
  {
    src: "/images/gallery-spread-pastel.jpg",
    alt: "Tampilan dalam spread dua halaman photo zine A5 pada kertas foto matte 120 gsm dengan cover biru pastel",
    tag: "Spread Halaman",
    title: "Kertas Foto Matte Double Side 120 gsm",
    caption:
      "Permukaan matte hangat bebas silau yang mempertahankan tekstur warna film dan kenyamanan membaca.",
    span: "md:col-span-7",
    aspect: "aspect-[4/3]",
  },
  {
    src: "/images/gallery-covers-pastel.jpg",
    alt: "Empat varian warna cover kertas bertekstur Concorde Linen Pastel 220 gsm Kalapaper: Kuning, Biru, Hijau, dan Merah Muda",
    tag: "Palet Cover",
    title: "4 Pilihan Kertas Bertekstur Concorde / Linen 220 gsm",
    caption:
      "Kuning, Biru, Hijau, dan Merah Muda — masing-masing dengan serat kertas halus yang terasa di ujung jari.",
    span: "md:col-span-7",
    aspect: "aspect-[4/3]",
  },
  {
    src: "/images/gallery-finished.jpg",
    alt: "Hasil jadi buku saku photo zine Kalapaper ukuran A5 dan A6 dalam 4 pilihan warna cover pastel siap dibawa atau dihadiahkan",
    tag: "Hasil Jadi",
    title: "Ringkas Masuk Saku, Tahan Lama di Rak",
    caption:
      "Kenangan digital dari kamera ponsel atau analog dalam format A5 & A6 yang akhirnya bisa disentuh, dibalik halamannya, dan disimpan bertahun-tahun.",
    span: "md:col-span-5",
    aspect: "aspect-[4/3] md:aspect-[3/4]",
  },
];

const FAQ_ITEMS = [
  {
    q: "Berapa lama proses cetak dan jahit tangan?",
    a: "Estimasi pengerjaan Pre-Order adalah 3–5 hari kerja setelah pembayaran Midtrans terverifikasi, karena setiap eksemplar ditata, dicetak matte dua sisi, dilipat, dan dijahit benang manual satu per satu.",
  },
  {
    q: "Berapa jumlah foto yang disarankan?",
    a: "Untuk paket 24 halaman disarankan 20–28 foto (A6/A5), sedangkan edisi 32 halaman idealnya 26–36 foto. Jangan khawatir soal penataan—tim kami sudah menyertakan jasa layout sesuai tema pilihanmu.",
  },
  {
    q: "Apakah benar gratis ongkir ke seluruh Indonesia?",
    a: "Ya! Seluruh pesanan sudah termasuk gratis ongkos kirim ke seluruh wilayah Indonesia tanpa minimal pembelian dan tanpa biaya tambahan saat checkout.",
  },
  {
    q: "Bagaimana keamanan foto yang saya unggah?",
    a: "Foto disimpan di penyimpanan privat khusus tim bengkel untuk keperluan cetak, dan akan terhapus secara otomatis dari server setelah 7 hari.",
  },
];

export default async function HomePage() {
  const products = await getActiveProducts();
  const latestPosts = getAllBlogPosts().slice(0, 3);
  const siteUrl = getSiteUrl();

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Kalapaper",
    url: siteUrl,
    logo: `${siteUrl}/icon.svg`,
    sameAs: ["https://instagram.com/kalapaperid"],
    description:
      "Penerbit mikro & bengkel jilid buku saku photo zine custom ukuran A6 dan A5 dengan jahit benang manual di Indonesia.",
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
        <section className="relative overflow-hidden border-b-2 border-pine">
          {/* Editorial Issue Ticker Bar */}
          <div className="bg-pine text-ivory border-b border-pine">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-[0.2em]">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-turmeric inline-block" />
                Kalapaper Press — Custom Photo Zine &amp; Pocket Photobook
              </span>
              <span className="text-turmeric font-semibold">
                Jilid Jahit Benang Manual • PO 3–5 Hari Kerja
              </span>
            </div>
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              {/* Left Copy Column */}
              <div className="lg:col-span-7 space-y-7">
                <div className="inline-flex items-center gap-2 bg-offwhite border-[1.5px] border-pine px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-pine shadow-[2px_2px_0px_0px_#1E4D36]">
                  <Scissors className="w-3.5 h-3.5 text-turmeric" />
                  Handmade Saddle-Stitched Book
                </div>

                <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-pine leading-[1.08] tracking-tight">
                  Abadikan Momen dalam{" "}
                  <span className="italic underline decoration-turmeric decoration-4 underline-offset-4">
                    Buku Saku
                  </span>{" "}
                  Jilid Tangan
                </h1>

                <p className="text-base sm:text-lg text-charcoal/85 leading-relaxed max-w-xl">
                  Ubah arsip foto perjalanan, kebersamaan, dan catatan harianmu menjadi{" "}
                  <strong className="font-semibold text-pine">custom photo zine</strong>{" "}
                  eksklusif. Memakai cover kertas bertekstur{" "}
                  <strong className="font-semibold text-pine">Concorde / Linen 220 gsm</strong>{" "}
                  dan kertas foto{" "}
                  <strong className="font-semibold text-pine">
                    Matte Double Side 120 gsm
                  </strong>{" "}
                  yang dijahit benang manual dengan penuh ketelitian.
                </p>

                {/* Primary & Secondary CTAs */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-1">
                  <NavButton
                    href="/order"
                    loadingLabel="Membuka form..."
                    className="editorial-btn-primary inline-flex items-center justify-center gap-2.5 px-7 py-4 text-base rounded-sm"
                  >
                    Buat Zine Kamu
                    <ArrowRight className="w-4 h-4" />
                  </NavButton>
                  <Link
                    href="#katalog"
                    className="editorial-btn-secondary inline-flex items-center justify-center gap-2 px-6 py-4 text-sm rounded-sm"
                  >
                    Lihat Paket &amp; Harga
                  </Link>
                </div>

                {/* Key Paper Specs Strip */}
                <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl">
                  {[
                    {
                      label: "Cover Bertekstur",
                      value: "Concorde / Linen 220 gsm",
                    },
                    {
                      label: "Kertas Foto Isi",
                      value: "Matte Double Side 120 gsm",
                    },
                    {
                      label: "Teknik Jilid",
                      value: "Jahit Benang Manual",
                    },
                  ].map((spec) => (
                    <div
                      key={spec.label}
                      className="bg-offwhite/90 border border-pine/30 px-3.5 py-2.5"
                    >
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                        {spec.label}
                      </p>
                      <p className="text-xs font-bold text-pine mt-0.5">{spec.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Showcase Column */}
              <div className="lg:col-span-5">
                <div className="relative mx-auto max-w-md lg:max-w-none">
                  {/* Decorative yellow offset frame behind */}
                  <div
                    className="hidden sm:block absolute -top-3 -right-3 w-full h-full border-[1.5px] border-pine bg-turmeric/30 -z-10"
                    aria-hidden="true"
                  />

                  <figure className="paper-card p-3 sm:p-4">
                    <div className="flex items-center justify-between text-[11px] font-mono text-pine/80 pb-2.5 mb-2.5 border-b border-dashed border-pine/30">
                      <span>PROSES BENGKEL • 01</span>
                      <span className="font-bold text-pine">HANDMADE A5 &amp; A6</span>
                    </div>

                    <HeroProcessVideo
                      src="/videos/hero-zine-process.mp4"
                      poster="/images/hero-video-poster.jpg"
                    />

                    <figcaption className="pt-3.5 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-serif text-sm font-bold text-pine">
                          Proses Pembuatan Zine A5 &amp; A6
                        </p>
                        <p className="text-xs text-muted">
                          Cetak A4 • Lipat &amp; Potong • Jahit Benang Manual
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] font-bold bg-turmeric text-pine border border-pine px-2.5 py-1">
                        A6 / A5
                      </span>
                    </figcaption>
                  </figure>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION: BAGAIMANA CARA MEMESAN? (3 LANGKAH)
           ================================================================ */}
        <section
          id="cara-pesan"
          className="py-20 sm:py-24 bg-offwhite border-b-2 border-pine scroll-mt-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-14 space-y-3">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-pine bg-ivory border border-pine/40 px-3 py-1">
                <Sparkles className="w-3.5 h-3.5 text-turmeric" />
                Proses Sederhana
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-pine tracking-tight">
                Bagaimana Cara Memesan?
              </h2>
              <p className="text-sm sm:text-base text-muted leading-relaxed">
                Dari galeri ponsel menjadi buku cetak jilid tangan hanya dalam 3 langkah ringkas.
                Kamu cukup kirim foto—biar tim bengkel kami yang merapikan layout dan menjilidnya.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {ORDER_STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.number}
                    className="paper-card bg-ivory p-6 sm:p-7 flex flex-col justify-between"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-4xl font-extrabold text-turmeric drop-shadow-[1.5px_1.5px_0px_#1E4D36]">
                          {step.number}
                        </span>
                        <div className="w-11 h-11 flex items-center justify-center bg-pine text-turmeric border border-pine">
                          <Icon className="w-5 h-5" />
                        </div>
                      </div>

                      <h3 className="font-serif text-xl font-bold text-pine leading-snug pt-1">
                        {step.title}
                      </h3>

                      <p className="text-sm text-charcoal/80 leading-relaxed">
                        {step.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-dashed border-pine/30 flex items-center gap-2 text-xs font-semibold text-pine">
                      <CheckCircle2 className="w-4 h-4 text-turmeric shrink-0" />
                      <span>{step.detail}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION: KATALOG PRODUK
           ================================================================ */}
        <CatalogSection products={products} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="stitch-divider" />
        </div>

        {/* ================================================================
            SECTION: GALERI / PREVIEW HASIL JADI
           ================================================================ */}
        <section id="galeri" className="py-20 sm:py-24 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl space-y-3">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-pine bg-offwhite border border-pine/40 px-3 py-1">
                  <Camera className="w-3.5 h-3.5 text-turmeric" />
                  Arsip Hasil Cetak
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-pine tracking-tight">
                  Detail Kertas &amp; Jahitan Benang Tangan
                </h2>
                <p className="text-sm sm:text-base text-muted leading-relaxed">
                  Intip lebih dekat tekstur kertas linen, jahitan saddle-stitch punggung buku, dan
                  nuansa cetak matte pada setiap eksemplar Kalapaper.
                </p>
              </div>
              <a
                href="https://instagram.com/kalapaperid"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-bold text-pine underline decoration-turmeric decoration-2 underline-offset-4 hover:text-pine-dark"
              >
                Lihat lebih banyak di @kalapaperid →
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {GALLERY_ITEMS.map((item) => (
                <figure
                  key={item.title}
                  className={`${item.span} paper-card overflow-hidden flex flex-col`}
                >
                  <div
                    className={`relative w-full ${item.aspect} overflow-hidden border-b-[1.5px] border-pine bg-ivory`}
                  >
                    <BlurImage
                      src={item.src}
                      alt={item.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 55vw"
                      className="object-cover hover:scale-[1.03] transition-transform duration-500"
                    />
                    <span className="absolute top-3 left-3 bg-offwhite/95 text-pine border border-pine px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em]">
                      {item.tag}
                    </span>
                  </div>
                  <figcaption className="p-5 space-y-1.5 flex-1 flex flex-col justify-center">
                    <h3 className="font-serif text-lg font-bold text-pine">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-muted leading-relaxed">
                      {item.caption}
                    </p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION: PERTANYAAN UMUM (FAQ)
           ================================================================ */}
        <section className="py-16 sm:py-20 bg-offwhite border-t-2 border-b-2 border-pine mb-16 sm:mb-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10 space-y-2">
              <span className="inline-block text-xs font-mono font-bold uppercase tracking-[0.22em] text-pine bg-turmeric/25 border border-pine/40 px-3 py-1">
                Pertanyaan Umum
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-pine tracking-tight">
                Hal yang Sering Ditanyakan
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {FAQ_ITEMS.map((item) => (
                <div key={item.q} className="bg-ivory border-[1.5px] border-pine/40 p-5 sm:p-6 space-y-2">
                  <h3 className="font-serif text-base sm:text-lg font-bold text-pine leading-snug">
                    {item.q}
                  </h3>
                  <p className="text-xs sm:text-sm text-charcoal/80 leading-relaxed">
                    {item.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION: DARI JURNAL KALAPAPER (BLOG PREVIEW)
           ================================================================ */}
        <section className="pb-16 sm:pb-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div className="space-y-2">
                <span className="inline-block text-xs font-mono font-bold uppercase tracking-[0.22em] text-pine bg-turmeric/25 border border-pine/40 px-3 py-1">
                  Jurnal Kalapaper
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-pine tracking-tight">
                  Panduan &amp; Cerita di Balik Meja Jilid
                </h2>
              </div>
              <Link
                href="/blog"
                className="inline-flex items-center gap-2 text-sm font-bold text-pine hover:underline"
              >
                Lihat Semua Artikel
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {latestPosts.map((post) => (
                <article
                  key={post.slug}
                  className="paper-card flex flex-col overflow-hidden group"
                >
                  <Link
                    href={`/blog/${post.slug}`}
                    className="relative aspect-[16/10] w-full overflow-hidden border-b-[1.5px] border-pine bg-offwhite"
                  >
                    <BlurImage
                      src={post.coverImage}
                      alt={post.coverAlt}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                  </Link>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-2">
                      <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-pine">
                        {post.category} • {formatIndonesianDate(post.publishedAt)}
                      </p>
                      <h3 className="font-serif text-lg font-bold text-pine leading-snug">
                        <Link
                          href={`/blog/${post.slug}`}
                          className="hover:underline decoration-turmeric decoration-2 underline-offset-4"
                        >
                          {post.title}
                        </Link>
                      </h3>
                      <p className="text-xs sm:text-sm text-charcoal/80 line-clamp-2">
                        {post.excerpt}
                      </p>
                    </div>
                    <Link
                      href={`/blog/${post.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-pine hover:underline pt-1"
                    >
                      Baca Artikel
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION: CLOSING CTA BAND
           ================================================================ */}
        <section className="pb-20 sm:pb-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-pine text-ivory border-2 border-pine shadow-[6px_6px_0px_0px_#E5A91A] p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div className="space-y-3 max-w-2xl">
                <p className="text-xs font-mono uppercase tracking-[0.24em] text-turmeric font-bold">
                  Siap Mencetak Ceritamu?
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold leading-tight">
                  Jangan biarkan foto terbaikmu hanya tersimpan di galeri ponsel.
                </h2>
                <p className="text-sm sm:text-base text-ivory/80 leading-relaxed">
                  Mulai pesan custom photo zine pertamamu hari ini — proses pemesanan kurang dari 5
                  menit, pembayaran aman lewat Midtrans, gratis ongkir ke seluruh Indonesia, dan
                  progres bisa dilacak kapan saja.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row lg:flex-col gap-3 w-full lg:w-auto shrink-0">
                <NavButton
                  href="/order"
                  loadingLabel="Membuka form..."
                  className="editorial-btn-primary inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm rounded-sm whitespace-nowrap"
                >
                  Buat Zine Sekarang
                  <ArrowRight className="w-4 h-4" />
                </NavButton>
                <NavButton
                  href="/track"
                  loadingLabel="Membuka pelacakan..."
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-ivory border border-ivory/40 hover:border-turmeric hover:text-turmeric transition-colors rounded-sm whitespace-nowrap"
                >
                  <Search className="w-4 h-4" />
                  Cek Status Pesanan
                </NavButton>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
