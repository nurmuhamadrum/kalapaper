import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Calendar, Clock } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { BlurImage } from "@/components/BlurImage";
import { NavButton } from "@/components/NavButton";
import {
  formatIndonesianDate,
  getAllBlogPosts,
  getBlogPostBySlug,
} from "@/lib/blog";
import { getSiteUrl } from "@/lib/site";

export function generateStaticParams() {
  return getAllBlogPosts().map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    return {
      title: "Artikel Tidak Ditemukan",
    };
  }

  return {
    title: post.title,
    description: post.description,
    keywords: post.keywords,
    alternates: {
      canonical: `/blog/${post.slug}`,
    },
    openGraph: {
      title: post.title,
      description: post.description,
      url: `/blog/${post.slug}`,
      type: "article",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      images: [
        {
          url: post.coverImage,
          alt: post.coverAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: [post.coverImage],
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const relatedPosts = getAllBlogPosts()
    .filter((item) => item.slug !== post.slug)
    .slice(0, 2);

  const siteUrl = getSiteUrl();
  const articleUrl = `${siteUrl}/blog/${post.slug}`;

  const blogPostingJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    image: `${siteUrl}${post.coverImage}`,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: {
      "@type": "Organization",
      name: "Kalapaper",
      url: siteUrl,
    },
    publisher: {
      "@type": "Organization",
      name: "Kalapaper",
      url: siteUrl,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Beranda",
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Jurnal",
        item: `${siteUrl}/blog`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.title,
        item: articleUrl,
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([blogPostingJsonLd, breadcrumbJsonLd]),
        }}
      />

      <main className="flex-1 py-10 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="text-xs font-mono text-muted">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="hover:text-pine underline">
                  Beranda
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/blog" className="hover:text-pine underline">
                  Jurnal
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="text-pine font-semibold truncate max-w-[220px] sm:max-w-none">
                {post.category}
              </li>
            </ol>
          </nav>

          {/* Article Header */}
          <header className="space-y-4">
            <span className="inline-block text-xs font-mono font-bold uppercase tracking-[0.2em] text-pine bg-turmeric/25 border border-pine/40 px-3 py-1">
              {post.category}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-pine tracking-tight leading-tight">
              {post.title}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-pine" />
                Dipublikasikan {formatIndonesianDate(post.publishedAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-pine" />
                {post.readingTime}
              </span>
            </div>
          </header>

          {/* Hero Image */}
          <div className="relative aspect-[16/10] w-full overflow-hidden border-[1.5px] border-pine shadow-[4px_4px_0px_0px_#1E4D36] bg-offwhite">
            <BlurImage
              src={post.coverImage}
              alt={post.coverAlt}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
            />
          </div>

          {/* Article Content */}
          <article className="paper-card p-6 sm:p-10 space-y-8 text-base text-charcoal leading-relaxed">
            <p className="text-lg font-medium text-pine/95 border-l-4 border-turmeric pl-4">
              {post.excerpt}
            </p>

            {post.sections.map((section) => (
              <section key={section.heading} className="space-y-3">
                <h2 className="font-serif text-2xl font-bold text-pine pt-2">
                  {section.heading}
                </h2>
                {section.paragraphs.map((para, idx) => (
                  <p key={idx} className="text-charcoal/90">
                    {para}
                  </p>
                ))}
                {section.bullets && section.bullets.length > 0 && (
                  <ul className="list-disc pl-5 space-y-2 text-charcoal/90 pt-1">
                    {section.bullets.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}

            {/* Inline CTA */}
            <div className="mt-8 pt-6 border-t border-pine/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="font-serif text-lg font-bold text-pine">
                  Cetak Photo Zine Kamu Sekarang
                </p>
                <p className="text-sm text-muted">
                  Tersedia ukuran A6 &amp; A5 (24–32 halaman), gratis ongkir seluruh Indonesia.
                </p>
              </div>
              <NavButton
                href="/order"
                loadingLabel="Membuka form..."
                className="editorial-btn-primary inline-flex items-center gap-2 px-5 py-3 text-sm shrink-0"
              >
                Pesan Sekarang
                <ArrowRight className="w-4 h-4" />
              </NavButton>
            </div>
          </article>

          {/* Related Articles */}
          <section className="space-y-4 pt-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-pine">
                Artikel Lainnya
              </h2>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-pine hover:underline"
              >
                <ArrowLeft className="w-4 h-4" />
                Semua Artikel
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {relatedPosts.map((item) => (
                <Link
                  key={item.slug}
                  href={`/blog/${item.slug}`}
                  className="paper-card p-5 space-y-2 hover:border-turmeric transition-colors"
                >
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-pine">
                    {item.category}
                  </span>
                  <h3 className="font-serif text-lg font-bold text-pine leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-muted">{item.readingTime}</p>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
