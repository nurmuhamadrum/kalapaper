import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { OrderFormClient } from "@/components/OrderFormClient";
import { getActiveProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pesan Custom Photo Zine",
  description:
    "Kustomisasi ukuran, warna cover Concorde/Linen 220 gsm, tema layout, judul cover, dan unggah foto untuk buku saku Kalapaper Anda.",
  alternates: {
    canonical: "/order",
  },
  openGraph: {
    title: "Pesan Custom Photo Zine | Kalapaper",
    description:
      "Rancang custom photo zine ukuran A6 atau A5 dengan cover bertekstur dan jilid jahit benang manual. Gratis ongkir seluruh Indonesia.",
    url: "/order",
    type: "website",
    images: ["/images/gallery-covers-pastel-v5.jpg"],
  },
};

export default async function OrderPage() {
  const products = await getActiveProducts();
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 bg-canvas">
        {/* Jobright Pale-Mint Header Band */}
        <section className="bg-canvas-mint border-b border-hairline py-10 sm:py-12">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl space-y-2.5">
              <span className="inline-flex items-center gap-2 rounded-full bg-canvas border border-ink px-3.5 py-1 text-xs font-semibold text-ink">
                <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
                Custom Order · Gratis Ongkir Seluruh Indonesia
              </span>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-ink leading-[1.08] tracking-tight">
                Rancang Photo Zine &amp; Archival Binder Kamu
              </h1>
              <p className="text-sm sm:text-base font-light text-ink/80 leading-relaxed">
                Pilih seri jilid (Stitch Zine, Post-Bound Binder, 6-Ring Binder, atau Refill Pack),
                tentukan warna cover &amp; hardware, tema layout, lalu unggah foto kenanganmu.
                Pembayaran otomatis terhubung dengan DOKU &amp; gratis ongkir ke seluruh Indonesia.
              </p>
            </div>
          </div>
        </section>

        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <Suspense
            fallback={
              <div className="paper-card p-10 text-center text-sm text-muted">
                Memuat formulir pemesanan Kalapaper...
              </div>
            }
          >
            <OrderFormClient products={products} />
          </Suspense>
        </div>
      </main>

      <Footer />
    </div>
  );
}
