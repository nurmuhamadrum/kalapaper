import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { OrderSuccessClient } from "@/components/OrderSuccessClient";

export const metadata: Metadata = {
  title: "Konfirmasi Pesanan",
  description: "Konfirmasi pesanan custom photo zine Kalapaper setelah pembayaran Midtrans.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function OrderSuccessPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="max-w-2xl mx-auto paper-card p-10 text-center text-sm text-muted">
              Memuat status pesanan Anda...
            </div>
          }
        >
          <OrderSuccessClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
