import React from "react";
import { ArrowRight, BookOpen, Check, FolderArchive, RefreshCw } from "lucide-react";
import { NavButton } from "@/components/NavButton";

const STITCH_ZINE_POINTS = [
  {
    label: "Muat foto",
    value: "20–36 foto (24 atau 32 halaman)",
  },
  {
    label: "Sampul",
    value: "Sampul kertas lentur bertekstur, ringan masuk saku",
  },
  {
    label: "Tambah halaman",
    value: "Sekali jadi, pas untuk satu cerita utuh",
  },
  {
    label: "Cara jilid",
    value: "Dijahit benang tangan",
  },
];

const ARCHIVAL_BINDER_POINTS = [
  {
    label: "Muat foto",
    value: "36–72 foto (40 atau 60 halaman)",
  },
  {
    label: "Sampul",
    value: "Sampul keras (hardcover) kokoh seperti album koleksi",
  },
  {
    label: "Tambah halaman",
    value: "Bisa tambah & susun ulang foto kapan saja pakai Refill",
  },
  {
    label: "Cara jilid",
    value: "Baut buku (Kuningan, Silver, Hitam) atau 6-Ring",
  },
];

export function SeriesComparisonSection() {
  return (
    <section
      id="perbandingan-seri"
      aria-label="Perbandingan Seri Stitch Zine dan Archival Binder"
      className="bg-canvas-mint/70 border-t border-hairline py-16 sm:py-20 scroll-mt-20"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas border border-ink/20 px-3 py-1 text-xs font-semibold text-ink">
              Panduan Singkat
            </span>
            <h2 className="font-display text-[32px] sm:text-[42px] font-bold text-ink leading-[1.12]">
              Bingung pilih Zine atau Binder?
            </h2>
            <p className="text-sm sm:text-base font-light text-ink/75 leading-relaxed">
              Keduanya dicetak pada kertas foto matte yang hangat—bedanya ada di ketebalan sampul,
              kapasitas foto, dan apakah halamannya bisa ditambah lagi nanti.
            </p>
          </div>
          <NavButton
            href="/order?binding=refill_pack&size=A5&pages=20"
            trackSource="comparison_refill"
            loadingLabel="Membuka..."
            className="editorial-btn-secondary inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs shrink-0 self-start md:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sudah punya Binder? Pesan Refill Pack</span>
          </NavButton>
        </div>

        {/* 2 Side-by-Side Comparison Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Stitch Zine Card */}
          <div className="paper-card p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-full bg-canvas-mint border border-ink/20 flex items-center justify-center text-ink">
                    <BookOpen className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                      Ringkas &amp; Sekali Jadi
                    </p>
                    <h3 className="font-display text-2xl font-bold text-ink leading-tight">
                      Stitch Zine
                    </h3>
                  </div>
                </div>
                <span className="rounded-full bg-surface-soft border border-hairline px-3 py-1 text-xs font-semibold text-ink shrink-0">
                  Mulai Rp89.000
                </span>
              </div>

              <p className="text-sm text-muted leading-relaxed">
                Pilih ini kalau kamu ingin buku foto tipis yang ringan dibawa, cocok untuk cerita
                liburan singkat, kado manis, atau edisi khusus.
              </p>

              <ul className="space-y-2.5 pt-2 border-t border-hairline">
                {STITCH_ZINE_POINTS.map((point) => (
                  <li key={point.label} className="flex items-start gap-2.5 text-xs sm:text-sm">
                    <span className="mt-0.5 w-4 h-4 rounded-full bg-canvas-mint border border-ink/20 flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 text-ink" />
                    </span>
                    <span className="text-ink leading-relaxed">
                      <strong className="font-semibold">{point.label}:</strong>{" "}
                      <span className="text-muted">{point.value}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2">
              <NavButton
                href="/order?binding=saddle_stitch&size=A5&pages=24"
                trackSource="comparison_stitch"
                loadingLabel="Membuka..."
                className="editorial-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs"
              >
                <span>Buat Stitch Zine</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </NavButton>
            </div>
          </div>

          {/* Archival Binder Card */}
          <div className="paper-card p-6 sm:p-8 flex flex-col justify-between gap-6 border-ink/35">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-full bg-primary text-on-primary border border-ink/25 flex items-center justify-center">
                    <FolderArchive className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                      Hardcover &amp; Bisa Isi Ulang
                    </p>
                    <h3 className="font-display text-2xl font-bold text-ink leading-tight">
                      Archival Binder
                    </h3>
                  </div>
                </div>
                <span className="rounded-full bg-primary text-on-primary border border-ink/25 px-3 py-1 text-xs font-semibold shrink-0">
                  Mulai Rp119.000
                </span>
              </div>

              <p className="text-sm text-muted leading-relaxed">
                Pilih ini kalau kamu ingin album lebih tebal dengan sampul keras yang awet, pas
                untuk arsip keluarga, pasangan, atau kenangan yang terus bertambah.
              </p>

              <ul className="space-y-2.5 pt-2 border-t border-hairline">
                {ARCHIVAL_BINDER_POINTS.map((point) => (
                  <li key={point.label} className="flex items-start gap-2.5 text-xs sm:text-sm">
                    <span className="mt-0.5 w-4 h-4 rounded-full bg-primary/30 border border-ink/25 flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 text-ink" />
                    </span>
                    <span className="text-ink leading-relaxed">
                      <strong className="font-semibold">{point.label}:</strong>{" "}
                      <span className="text-muted">{point.value}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2">
              <NavButton
                href="/order?binding=post_bound_binder&size=A5&pages=40&hardware=brass"
                trackSource="comparison_binder"
                loadingLabel="Membuka..."
                className="jr-btn-green w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs"
              >
                <span>Buat Archival Binder</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </NavButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
