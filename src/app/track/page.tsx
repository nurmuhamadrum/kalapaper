import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { OrderTrackerClient } from "@/components/OrderTrackerClient";

export const metadata: Metadata = {
  title: "Cek Status Pesanan",
  description:
    "Lacak status pembayaran Midtrans dan progres cetak serta jahit tangan custom photo zine Kalapaper Anda.",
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

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto text-center mb-10 space-y-3">
            <span className="inline-block text-xs font-mono font-bold uppercase tracking-[0.22em] text-pine bg-turmeric/25 border border-pine/40 px-3 py-1">
              Pelacakan Real-Time
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-pine tracking-tight">
              Cek Status Pesanan Zine Kamu
            </h1>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Pantau verifikasi pembayaran Midtrans hingga tahap desain layout, cetak matte,
              jahit benang manual, dan pengiriman gratis ongkir ke seluruh Indonesia.
            </p>
          </div>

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
