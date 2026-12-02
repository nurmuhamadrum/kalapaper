import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calendar, Clock } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { BlurImage } from "@/components/BlurImage";
import { NavButton } from "@/components/NavButton";
import { formatIndonesianDate, getAllBlogPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Jurnal & Panduan Photo Zine",
  description:
    "Kumpulan artikel, panduan memilih kertas Concorde/Linen dan matte 120 gsm, inspirasi hadiah, serta tips kurasi foto untuk custom photo zine Kalapaper.",
  alternates: {
    canonical: "/blog",
  },
  openGraph: {
    title: "Jurnal & Panduan Photo Zine | Kalapaper",
    description:
      "Cerita di balik meja jilid, panduan kertas cetak, dan inspirasi menyusun buku saku photo zine.",
    url: "/blog",
    type: "website",
    images: ["/images/gallery-finished-v2.jpg"],
  },
};

export default function BlogIndexPage() {
  const posts = getAllBlogPosts();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Header */}
          <header className="max-w-3xl space-y-3">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-muted">
              Jurnal Kalapaper
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-pine tracking-tight leading-tight">
              Catatan Kertas, Cetak Matte &amp; Seni Menyimpan Kenangan
            </h1>
            <p className="text-base sm:text-lg text-muted leading-relaxed">
              Panduan praktis menyiapkan foto, mengenal karakter kertas cover bertekstur, hingga
              inspirasi merangkai buku saku photo zine jilid jahit tangan.
            </p>
          </header>

          {/* Articles Grid */}
          <section
            aria-label="Daftar Artikel Jurnal Kalapaper"
            className="grid grid-cols-1 md:grid-cols-2 gap-8"
          >
            {posts.map((post) => (
              <article
                key={post.slug}
                className="paper-card flex flex-col overflow-hidden group"
              >
                <Link
                  href={`/blog/${post.slug}`}
                  className="relative aspect-[16/10] w-full overflow-hidden border-b border-pine/15 bg-offwhite"
                >
                  <BlurImage
                    src={post.coverImage}
                    alt={post.coverAlt}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                </Link>

                <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between space-y-5">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-muted">
                      <span className="text-pine font-semibold">{post.category}</span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-pine" />
                        {formatIndonesianDate(post.publishedAt)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-pine" />
                        {post.readingTime}
                      </span>
                    </div>

                    <h2 className="font-serif text-xl sm:text-2xl font-semibold text-pine leading-snug">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="hover:underline decoration-turmeric decoration-2 underline-offset-4"
                      >
                        {post.title}
                      </Link>
                    </h2>

                    <p className="text-sm text-charcoal/85 leading-relaxed">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-pine/15 flex items-center justify-between">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="inline-flex items-center gap-2 text-sm font-bold text-pine hover:text-pine-dark"
                    >
                      Baca Selengkapnya
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </section>

          {/* Bottom CTA */}
          <section className="paper-card p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-pine">
                Siap mencetak photo zine pertamamu?
              </h2>
              <p className="text-sm sm:text-base text-muted">
                Pilih ukuran A6 atau A5, unggah 20–36 foto pilihanmu, dan nikmati gratis ongkir ke
                seluruh Indonesia.
              </p>
            </div>
            <NavButton
              href="/order"
              loadingLabel="Membuka form..."
              className="editorial-btn-primary px-6 py-3 text-sm rounded-sm inline-flex items-center gap-2 shrink-0"
            >
              Pesan Custom Zine
              <ArrowRight className="w-4 h-4" />
            </NavButton>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
