import React from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CatalogSection } from "@/components/CatalogSection";
import { getActiveProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Katalog Produk Kertas & Zine",
  description:
    "Jelajahi seluruh katalog custom photo zine, buku saku, dan produk kertas buatan bengkel Kalapaper. Gratis ongkir seluruh Indonesia.",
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
        <CatalogSection
          products={products}
          title="Katalog Lengkap Kalapaper"
          subtitle="Telusuri seluruh pilihan buku saku foto, notebook, dan karya cetak bengkel kami berdasarkan kategori."
          showAllLink={false}
          enableSearch
        />
      </main>
      <Footer />
    </div>
  );
}
