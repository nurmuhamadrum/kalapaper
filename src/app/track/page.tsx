import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { OrderTrackerClient } from "@/components/OrderTrackerClient";

export const metadata: Metadata = {
  title: "Cek Status Pesanan",
  description:
    "Lacak status pembayaran DOKU dan progres cetak serta jahit tangan custom photo zine Kalapaper Anda.",
  alternates: {
    canonical: "/track",
  },
  openGraph: {
    title: "Cek Status Pesanan | Kalapaper",
    description:
      "Pantau status pembayaran dan progres produksi custom photo zine Kalapaper Anda secara real-time.",
    url: "/track",
    type: "website",
  },
};

export default function TrackOrderPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 bg-canvas">
        <section className="bg-canvas-mint border-b border-hairline py-10 sm:py-12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mx-auto text-center space-y-2.5">
              <span className="inline-flex items-center gap-2 rounded-full bg-canvas border border-ink px-3.5 py-1 text-xs font-semibold text-ink">
                <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
                Lacak Pesanan Real-Time
              </span>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-ink leading-[1.08] tracking-tight">
                Cek Status Pesanan Zine Kamu
              </h1>
              <p className="text-sm sm:text-base font-light text-ink/80 leading-relaxed">
                Pantau verifikasi pembayaran DOKU hingga tahap desain layout, cetak matte,
                jahit benang manual, dan pengiriman gratis ongkir ke seluruh Indonesia.
              </p>
            </div>
          </div>
        </section>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <Suspense
            fallback={
              <div className="max-w-3xl mx-auto paper-card p-10 text-center text-sm text-muted">
                Memuat pelacak pesanan...
              </div>
            }
          >
            <OrderTrackerClient />
          </Suspense>
        </div>
      </main>

      <Footer />
    </div>
  );
}
