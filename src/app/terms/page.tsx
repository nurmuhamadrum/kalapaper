import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  description:
    "Syarat dan ketentuan pemesanan custom photo zine, pembayaran Midtrans, estimasi pre-order 3–5 hari kerja, hak cipta foto, dan garansi produksi Kalapaper.",
  alternates: {
    canonical: "/terms",
  },
  openGraph: {
    title: "Syarat & Ketentuan | Kalapaper",
    description:
      "Ketentuan pemesanan custom photo zine, pembayaran, produksi jilid tangan, dan pengiriman gratis ongkir Kalapaper.",
    url: "/terms",
    type: "website",
  },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <header className="space-y-3">
            <span className="inline-block text-xs font-mono font-bold uppercase tracking-[0.22em] text-pine bg-turmeric/25 border border-pine/40 px-3 py-1">
              Dokumen Legal • Kalapaper
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-pine tracking-tight">
              Syarat &amp; Ketentuan Layanan
            </h1>
            <p className="text-sm text-muted">
              Terakhir diperbarui: 2 Desember 2026
            </p>
          </header>

          <article className="paper-card p-6 sm:p-10 space-y-8 text-sm sm:text-base text-charcoal leading-relaxed">
            <section className="space-y-2.5">
              <h2 className="font-serif text-xl font-bold text-pine">
                1. Ruang Lingkup Layanan
              </h2>
              <p>
                Kalapaper menyediakan layanan pembuatan buku saku foto kustom (custom photo zine)
                ukuran A6 dan A5 dengan kertas cover bertekstur Concorde/Linen 220 gsm, isi kertas
                foto matte dua sisi 120 gsm, serta jilid jahit benang manual (saddle-stitch).
                Dengan melakukan pemesanan melalui situs Kalapaper, Anda menyetujui seluruh syarat
                dan ketentuan yang tercantum di halaman ini.
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="font-serif text-xl font-bold text-pine">
                2. Pemesanan &amp; Pembayaran
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-charcoal/90">
                <li>
                  Harga produk sudah mencakup jasa tata letak (layout) sesuai tema yang dipilih dan
                  layanan gratis ongkir ke seluruh Indonesia.
                </li>
                <li>
                  Pembayaran diproses secara resmi melalui gerbang pembayaran{" "}
                  <strong>Midtrans</strong> (QRIS, Virtual Account, atau E-Wallet). Pesanan baru
                  akan masuk antrean produksi setelah pembayaran berstatus lunas/terverifikasi.
                </li>
                <li>
                  Pelanggan wajib mengisi nama, email/kontak aktif, dan alamat pengiriman secara
                  benar agar pelacakan dan pengiriman berjalan lancar.
                </li>
              </ul>
            </section>

            <section className="space-y-2.5">
              <h2 className="font-serif text-xl font-bold text-pine">
                3. Waktu Produksi Pre-Order &amp; Pengiriman
              </h2>
              <p>
                Setiap eksemplar Kalapaper dikerjakan secara manual (penataan layout, pencetakan
                matte dua sisi, pelipatan, pemotongan, dan jahit benang tangan) dengan estimasi{" "}
                <strong>Pre-Order 3–5 hari kerja</strong> setelah pembayaran terkonfirmasi, tidak
                termasuk hari libur nasional dan waktu transit jasa ekspedisi. Nomor resi atau
                status pengerjaan dapat dipantau melalui halaman{" "}
                <Link href="/track" className="text-pine font-semibold underline">
                  Lacak Pesanan
                </Link>
                .
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="font-serif text-xl font-bold text-pine">
                4. Materi Foto, Kualitas Cetak &amp; Hak Cipta
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-charcoal/90">
                <li>
                  Anda menyatakan memiliki hak atau izin yang sah atas seluruh foto dan teks (judul
                  cover serta kolofon) yang dikirimkan ke Kalapaper.
                </li>
                <li>
                  Kalapaper tidak memproduksi konten yang melanggar hukum, mengandung ujaran
                  kebencian, kekerasan ekstrem, atau pornografi.
                </li>
                <li>
                  Karena sifat kertas foto matte dan perbedaan kalibrasi layar perangkat, dapat
                  terjadi variasi minor pada kontras atau saturasi warna antara layar dan hasil
                  cetak fisik.
                </li>
              </ul>
            </section>

            <section className="space-y-2.5">
              <h2 className="font-serif text-xl font-bold text-pine">
                5. Pembatalan &amp; Garansi Cacat Produksi
              </h2>
              <p>
                Pesanan produk kustom yang sudah dibayar dan masuk tahap layout/cetak tidak dapat
                dibatalkan atau diubah spesifikasinya secara sepihak. Namun, apabila buku yang Anda
                terima mengalami cacat produksi (halaman tertukar, cetakan terpotong parah, atau
                jahitan rusak saat diterima), kami memberikan garansi cetak ulang gratis dengan
                menyertakan video/foto unboxing maksimal 2×24 jam setelah paket diterima.
              </p>
            </section>

            <section className="space-y-2.5 border-t border-pine/15 pt-6">
              <h2 className="font-serif text-xl font-bold text-pine">
                6. Kontak Resmi
              </h2>
              <p>
                Pertanyaan mengenai syarat dan ketentuan maupun kendala pesanan dapat disampaikan
                melalui Instagram resmi kami di{" "}
                <a
                  href="https://instagram.com/kalapaperid"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-pine font-semibold underline"
                >
                  @kalapaperid
                </a>{" "}
                atau meninjau{" "}
                <Link href="/privacy" className="text-pine font-semibold underline">
                  Kebijakan Privasi
                </Link>
                .
              </p>
            </section>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  );
}
