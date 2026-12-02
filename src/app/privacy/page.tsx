import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Kebijakan privasi Kalapaper terkait pengumpulan data pesanan, keamanan pembayaran Midtrans, serta penghapusan otomatis foto pelanggan setelah 7 hari.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: "Kebijakan Privasi | Kalapaper",
    description:
      "Cara Kalapaper menjaga privasi data pelanggan dan menghapus otomatis file foto setelah 7 hari.",
    url: "/privacy",
    type: "website",
  },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <header className="space-y-3">
            <span className="inline-block text-xs font-mono font-bold uppercase tracking-[0.22em] text-pine bg-turmeric/25 border border-pine/40 px-3 py-1">
              Perlindungan Data • Kalapaper
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-pine tracking-tight">
              Kebijakan Privasi
            </h1>
            <p className="text-sm text-muted">
              Terakhir diperbarui: 2 Desember 2026
            </p>
          </header>

          <article className="paper-card p-6 sm:p-10 space-y-8 text-sm sm:text-base text-charcoal leading-relaxed">
            <section className="space-y-2.5">
              <h2 className="font-serif text-xl font-bold text-pine">
                1. Data yang Kami Kumpulkan
              </h2>
              <p>Saat Anda memesan custom photo zine di Kalapaper, kami mengumpulkan:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-charcoal/90">
                <li>
                  <strong>Identitas &amp; Kontak</strong>: nama lengkap, alamat email, dan nomor
                  WhatsApp/telepon untuk konfirmasi dan pembaruan status pesanan.
                </li>
                <li>
                  <strong>Alamat Pengiriman</strong>: alamat lengkap beserta kode pos untuk
                  pengiriman buku fisik.
                </li>
                <li>
                  <strong>Materi Kustom</strong>: file foto yang Anda unggah langsung atau tautan
                  folder Google Drive, judul cover depan, teks kolofon belakang, serta catatan
                  pesanan.
                </li>
                <li>
                  <strong>Data Transaksi</strong>: kode pesanan dan status pembayaran dari Midtrans
                  (kami tidak pernah menyimpan nomor kartu kredit atau PIN e-wallet Anda).
                </li>
              </ul>
            </section>

            <section className="space-y-2.5">
              <h2 className="font-serif text-xl font-bold text-pine">
                2. Tujuan Penggunaan Data
              </h2>
              <p>
                Seluruh data dan foto Anda hanya digunakan untuk keperluan penataan layout, proses
                cetak dan jilid tangan, verifikasi pembayaran, pengiriman paket, serta layanan
                pelacakan pesanan. Kalapaper tidak menjual, menyewakan, atau membagikan foto
                pribadi pelanggan kepada pihak luar untuk tujuan iklan tanpa persetujuan tertulis
                dari Anda.
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="font-serif text-xl font-bold text-pine">
                3. Penyimpanan Aman &amp; Penghapusan Otomatis Foto (7 Hari)
              </h2>
              <p>
                Foto yang Anda unggah langsung melalui formulir pemesanan disimpan di bucket
                penyimpanan privat terenkripsi dan hanya dapat diakses sementara oleh tim produksi
                melalui tautan bertanda tangan (signed URL). Demi menjaga privasi kenangan pribadi
                Anda, sistem kami menjalankan pembersihan otomatis untuk{" "}
                <strong>menghapus seluruh file foto yang berumur lebih dari 7 hari</strong> setelah
                pesanan selesai atau kadaluwarsa.
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="font-serif text-xl font-bold text-pine">
                4. Layanan Pihak Ketiga
              </h2>
              <p>Dalam operasionalnya, Kalapaper bekerja sama dengan mitra tepercaya berikut:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-charcoal/90">
                <li>
                  <strong>Supabase</strong>: infrastruktur database dan penyimpanan file foto privat.
                </li>
                <li>
                  <strong>Midtrans</strong>: pemrosesan pembayaran digital (QRIS, Virtual Account,
                  E-Wallet).
                </li>
                <li>
                  <strong>Jasa Ekspedisi</strong>: pengiriman buku fisik ke alamat tujuan Anda.
                </li>
              </ul>
            </section>

            <section className="space-y-2.5 border-t border-pine/15 pt-6">
              <h2 className="font-serif text-xl font-bold text-pine">
                5. Hak Pengguna &amp; Permintaan Penghapusan Lebih Awal
              </h2>
              <p>
                Anda berhak meminta koreksi data pengiriman sebelum paket dikirim atau meminta
                penghapusan file foto lebih awal setelah buku Anda selesai dicetak dengan
                menghubungi kami melalui{" "}
                <a
                  href="https://instagram.com/kalapaperid"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-pine font-semibold underline"
                >
                  @kalapaperid
                </a>
                . Baca juga{" "}
                <Link href="/terms" className="text-pine font-semibold underline">
                  Syarat &amp; Ketentuan
                </Link>{" "}
                kami.
              </p>
            </section>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  );
}
