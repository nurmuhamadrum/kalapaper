import React from "react";
import { ArrowRight, BookOpen, Check, FolderArchive, RefreshCw } from "lucide-react";
import { NavButton } from "@/components/NavButton";

interface ComparisonRow {
  aspect: string;
  stitchZine: string;
  archivalBinder: string;
}

const COMPARISON_ROWS: ComparisonRow[] = [
  {
    aspect: "Teknik Jilid",
    stitchZine: "Jahit benang manual (Saddle-Stitch)",
    archivalBinder: "Baut buku Chicago Screw atau 6-Ring logam",
  },
  {
    aspect: "Material Cover",
    stitchZine: "Softcover kertas bertekstur Concorde/Linen 220 gsm",
    archivalBinder: "Hardcover papan tebal berlapis Concorde/Linen 220 gsm",
  },
  {
    aspect: "Kapasitas Halaman",
    stitchZine: "24 atau 32 halaman (20–36 foto)",
    archivalBinder: "40 atau 60 halaman (36–72 foto) + Refill 20 Hal",
  },
  {
    aspect: "Tambah / Susun Ulang",
    stitchZine: "Sekali jadi (tetap / fixed)",
    archivalBinder: "Refillable — tambah atau susun ulang kapan saja",
  },
  {
    aspect: "Karakter Buka Buku",
    stitchZine: "Ringkas, ringan di saku, nyaman dibuka",
    archivalBinder: "Buka rata 180°, bebas paper creep di bagian tengah",
  },
  {
    aspect: "Opsi Warna & Hardware",
    stitchZine: "4 warna cover pastel (Kuning, Biru, Hijau, Merah Muda)",
    archivalBinder: "4 warna hardcover pastel + opsi baut Brass, Silver, Matte Black",
  },
  {
    aspect: "Paling Cocok Untuk",
    stitchZine: "Zine perjalanan singkat, kado personal, edisi tematik",
    archivalBinder: "Arsip keluarga, wedding/anniversary, album tahunan bertumbuh",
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
              Panduan Memilih Seri
            </span>
            <h2 className="font-display text-[32px] sm:text-[42px] font-bold text-ink leading-[1.12]">
              Perbandingan Seri: Stitch Zine vs Archival Binder
            </h2>
            <p className="text-sm sm:text-base font-light text-ink/75 leading-relaxed">
              Masih bingung memilih antara buku saku jahit benang yang ringkas atau album hardcover
              lepas-pasang yang bisa ditambah halaman? Lihat perbedaannya secara singkat di bawah.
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

        {/* Top Summary Cards (Mobile & Desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Stitch Zine Card */}
          <div className="paper-card p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-full bg-canvas-mint border border-ink/20 flex items-center justify-center text-ink">
                    <BookOpen className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                      Seri 01 · Jahit Benang
                    </p>
                    <h3 className="font-display text-2xl font-bold text-ink leading-tight">
                      Stitch Zine
                    </h3>
                  </div>
                </div>
                <span className="rounded-full bg-surface-soft border border-hairline px-3 py-1 text-xs font-semibold text-ink">
                  Mulai Rp89.000
                </span>
              </div>
              <p className="text-sm text-muted leading-relaxed">
                Ringkas, hangat, dan sekali jadi. Pilihan pas untuk merangkum satu perjalanan akhir
                pekan, kado manis, atau zine foto edisi khusus.
              </p>
              <ul className="space-y-1.5 text-xs text-ink pt-1">
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-ink shrink-0" />
                  <span>24 / 32 Halaman · Softcover Concorde/Linen 220 gsm</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-ink shrink-0" />
                  <span>Jilid jahit benang manual ringan di genggaman</span>
                </li>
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
          <div className="paper-card p-6 sm:p-7 flex flex-col justify-between gap-5 border-ink/35">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-full bg-primary text-on-primary border border-ink/25 flex items-center justify-center">
                    <FolderArchive className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                      Seri 02 · Lepas-Pasang
                    </p>
                    <h3 className="font-display text-2xl font-bold text-ink leading-tight">
                      Archival Binder
                    </h3>
                  </div>
                </div>
                <span className="rounded-full bg-primary text-on-primary border border-ink/25 px-3 py-1 text-xs font-semibold">
                  Mulai Rp119.000
                </span>
              </div>
              <p className="text-sm text-muted leading-relaxed">
                Kapasitas lebih besar dalam balutan <strong>hardcover</strong> kokoh yang{" "}
                <strong>refillable</strong>. Bebas <em>paper creep</em>, buka rata, dan siap tumbuh
                bersama cerita barumu.
              </p>
              <ul className="space-y-1.5 text-xs text-ink pt-1">
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-ink shrink-0" />
                  <span>40 / 60 Halaman · Hardcover papan tebal berlapis 220 gsm</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-ink shrink-0" />
                  <span>Pilihan Post-Bound (Brass/Silver/Matte Black) &amp; 6-Ring + Refill 20 Hal</span>
                </li>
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

        {/* Minimalist Comparison Table (Desktop md+) */}
        <div className="hidden md:block paper-card overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline bg-surface-soft">
                <th className="py-4 px-6 text-xs font-semibold uppercase tracking-[0.12em] text-muted w-[24%]">
                  Perbandingan
                </th>
                <th className="py-4 px-6 font-display text-lg font-bold text-ink w-[38%]">
                  Stitch Zine
                  <span className="block font-sans text-[11px] font-medium text-muted">
                    Jilid Jahit Benang · 24/32 Hal
                  </span>
                </th>
                <th className="py-4 px-6 font-display text-lg font-bold text-ink w-[38%] bg-canvas-mint/45">
                  Archival Binder
                  <span className="block font-sans text-[11px] font-medium text-muted">
                    Post-Bound / 6-Ring · 40–60 Hal · Refillable
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline text-sm">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.aspect} className="hover:bg-surface-soft/50 transition-colors">
                  <td className="py-3.5 px-6 text-xs font-semibold uppercase tracking-wider text-ink">
                    {row.aspect}
                  </td>
                  <td className="py-3.5 px-6 text-xs sm:text-sm text-muted leading-relaxed">
                    {row.stitchZine}
                  </td>
                  <td className="py-3.5 px-6 text-xs sm:text-sm text-ink font-medium leading-relaxed bg-canvas-mint/25">
                    {row.archivalBinder}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Compact Mobile Comparison List (< md) */}
        <div className="md:hidden space-y-3">
          {COMPARISON_ROWS.map((row) => (
            <div
              key={row.aspect}
              className="paper-card p-4 space-y-2.5"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink border-b border-hairline pb-1.5">
                {row.aspect}
              </p>
              <div className="grid grid-cols-1 gap-2 text-xs">
                <div className="rounded-[12px] bg-surface-soft p-2.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted mb-0.5">
                    Stitch Zine
                  </span>
                  <span className="text-ink/85 leading-relaxed">{row.stitchZine}</span>
                </div>
                <div className="rounded-[12px] bg-canvas-mint/60 border border-ink/15 p-2.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-ink mb-0.5">
                    Archival Binder
                  </span>
                  <span className="text-ink font-medium leading-relaxed">{row.archivalBinder}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
