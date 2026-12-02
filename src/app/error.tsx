"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled application error:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--ivory)] text-[var(--charcoal)] px-6 py-20">
      <div className="paper-card max-w-lg w-full p-8 sm:p-10 text-center space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--pine)]">
            Gangguan Sementara
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[var(--charcoal)]">
            Terjadi kesalahan saat memuat halaman.
          </h1>
        </div>
        <p className="text-sm sm:text-base text-[var(--muted)] leading-relaxed">
          Mohon maaf atas ketidaknyamanannya. Silakan coba muat ulang halaman ini
          atau kembali ke beranda.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="editorial-btn-primary w-full sm:w-auto cursor-pointer"
          >
            Coba Lagi
          </button>
          <Link
            href="/"
            className="editorial-btn-secondary w-full sm:w-auto text-center"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
