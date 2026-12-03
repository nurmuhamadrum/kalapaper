import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--ivory)] text-[var(--charcoal)]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-6 py-20">
        <div className="paper-card max-w-lg w-full p-8 sm:p-10 text-center space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--pine)]">
              404 — Halaman Tidak Ditemukan
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--charcoal)]">
              Lembar yang kamu cari belum terjilid di sini.
            </h1>
          </div>
          <p className="text-sm sm:text-base text-[var(--muted)] leading-relaxed">
            Tautan mungkin sudah berubah atau alamat yang dimasukkan keliru. Kamu
            bisa kembali ke beranda untuk memesan photo zine kustom atau melacak
            pesananmu.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/"
              className="editorial-btn-primary w-full sm:w-auto text-center"
            >
              Kembali ke Beranda
            </Link>
            <Link
              href="/track"
              className="editorial-btn-secondary w-full sm:w-auto text-center"
            >
              Lacak Pesanan
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
