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
    images: ["/images/gallery-covers-pastel-v2.jpg"],
  },
};

export default async function OrderPage() {
  const products = await getActiveProducts();
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Page Header */}
          <div className="max-w-3xl mb-10 space-y-2.5">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-muted">
              Custom Order · Kalapaper
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-pine tracking-tight">
              Rancang Custom Photo Zine Kamu
            </h1>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Pilih spesifikasi buku saku, warna kertas cover bertekstur, tema layout, lalu unggah
              foto kenanganmu. Pembayaran otomatis terhubung dengan Midtrans &amp; gratis ongkir ke
              seluruh Indonesia.
            </p>
          </div>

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
