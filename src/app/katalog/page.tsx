import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CatalogSection } from "@/components/CatalogSection";
import { SeriesComparisonSection } from "@/components/SeriesComparisonSection";
import { getActiveProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Katalog Produk Kertas, Zine & Archival Binder",
  description:
    "Jelajahi seluruh katalog custom photo zine (jahit benang), archival binder hardcover (baut buku & 6-ring), serta refill pack buatan bengkel Kalapaper. Gratis ongkir seluruh Indonesia.",
  alternates: {
    canonical: "/katalog",
  },
};

export default async function KatalogPage() {
  const products = await getActiveProducts();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-20 text-sm text-muted">
              Memuat katalog lengkap Kalapaper...
            </div>
          }
        >
          <CatalogSection
            products={products}
            title="Katalog Lengkap Kalapaper"
            subtitle="Telusuri seri Stitch Zine (jahit benang), Archival Binder (hardcover lepas-pasang), hingga Refill Pack cetak isi ulang."
            showAllLink={false}
            enableSearch
          />
        </Suspense>
        <SeriesComparisonSection />
      </main>
      <Footer />
    </div>
  );
}
