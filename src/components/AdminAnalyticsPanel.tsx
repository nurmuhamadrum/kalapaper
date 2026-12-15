"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Calendar,
  Eye,
  MousePointerClick,
  ShoppingBag,
  Wallet,
} from "lucide-react";
import { AdminDropdown } from "@/components/AdminDropdown";
import { buildMonthlyAnalyticsReport } from "@/lib/analytics";
import { formatIDR } from "@/lib/catalog";
import type { AnalyticsEventRow, Order } from "@/types/database";

interface AdminAnalyticsPanelProps {
  orders: Order[];
  analyticsEvents: AnalyticsEventRow[];
  analyticsTableReady: boolean;
}

type ChartMetric = "revenue" | "views" | "clicks";

function calcDeltaPercent(current: number, previous: number): number | null {
  if (previous <= 0) {
    return current > 0 ? 100 : null;
  }
  return Math.round(((current - previous) / previous) * 100);
}

export function AdminAnalyticsPanel({
  orders,
  analyticsEvents,
  analyticsTableReady,
}: AdminAnalyticsPanelProps) {
  const report = useMemo(
    () => buildMonthlyAnalyticsReport(orders, analyticsEvents),
    [orders, analyticsEvents]
  );

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(
    report.currentMonthKey
  );
  const [chartMetric, setChartMetric] = useState<ChartMetric>("revenue");

  const activeSummary = useMemo(() => {
    if (selectedMonthKey === "all") return report.allTime;
    return (
      report.months.find((m) => m.monthKey === selectedMonthKey) ??
      report.months[0] ??
      report.allTime
    );
  }, [report, selectedMonthKey]);

  const previousMonthSummary = useMemo(() => {
    if (selectedMonthKey === "all") return null;
    const idx = report.months.findIndex((m) => m.monthKey === selectedMonthKey);
    if (idx < 0 || idx + 1 >= report.months.length) return null;
    return report.months[idx + 1];
  }, [report.months, selectedMonthKey]);

  // Grafik tren 6 bulan terakhir (urut lama -> baru untuk tampilan kiri ke kanan)
  const chartMonths = useMemo(() => {
    return report.months.slice(0, 8).reverse();
  }, [report.months]);

  const chartMaxVal = useMemo(() => {
    const vals = chartMonths.map((m) =>
      chartMetric === "revenue"
        ? m.revenueIdr
        : chartMetric === "views"
          ? m.pageViews
          : m.orderCtaClicks
    );
    return Math.max(1, ...vals);
  }, [chartMetric, chartMonths]);

  const deltas = useMemo(() => {
    if (!previousMonthSummary) {
      return { views: null, clicks: null, paid: null, revenue: null };
    }
    return {
      views: calcDeltaPercent(
        activeSummary.pageViews,
        previousMonthSummary.pageViews
      ),
      clicks: calcDeltaPercent(
        activeSummary.orderCtaClicks,
        previousMonthSummary.orderCtaClicks
      ),
      paid: calcDeltaPercent(
        activeSummary.paidOrdersCount,
        previousMonthSummary.paidOrdersCount
      ),
      revenue: calcDeltaPercent(
        activeSummary.revenueIdr,
        previousMonthSummary.revenueIdr
      ),
    };
  }, [activeSummary, previousMonthSummary]);

  const renderDeltaBadge = (delta: number | null) => {
    if (delta === null) return null;
    const positive = delta >= 0;
    return (
      <span
        className={`inline-flex items-center gap-0.5 text-[10px] font-mono font-bold px-1.5 py-0.5 border ${
          positive
            ? "bg-emerald-50 text-emerald-800 border-emerald-300"
            : "bg-red-50 text-red-800 border-red-300"
        }`}
      >
        {positive ? (
          <ArrowUpRight className="w-3 h-3" />
        ) : (
          <ArrowDownRight className="w-3 h-3" />
        )}
        {positive ? `+${delta}%` : `${delta}%`}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {!analyticsTableReady && (
        <div className="bg-amber-50 border border-amber-300 rounded-[16px] px-4 py-3 text-xs text-ink flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold">
              Tabel pelacakan kunjungan belum diaktifkan di database
            </p>
            <p className="text-charcoal/85 leading-relaxed">
              Laporan <strong>Omzet &amp; Pesanan Per Bulan</strong> sudah aktif dari data pesanan.
              Untuk mulai mencatat <strong>Kunjungan User</strong> dan{" "}
              <strong>Klik &ldquo;Pesan Sekarang&rdquo;</strong>, jalankan file migrasi{" "}
              <code className="font-mono font-semibold bg-offwhite px-1 py-0.5 border border-pine/20">
                supabase/migrations/20261204_analytics_events.sql
              </code>{" "}
              di SQL Editor Supabase.
            </p>
          </div>
        </div>
      )}

      {/* Header & Pemilih Bulan */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-muted">
            Ringkasan Performa Bulanan (WIB)
          </p>
          <h2 className="font-serif text-2xl font-bold text-pine">
            {activeSummary.label}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-pine shrink-0" />
          <AdminDropdown<string>
            ariaLabel="Pilih bulan laporan analitik"
            size="compact"
            className="min-w-[220px]"
            value={selectedMonthKey}
            onChange={setSelectedMonthKey}
            options={[
              ...report.months.map((m) => ({
                value: m.monthKey,
                label:
                  m.monthKey === report.currentMonthKey
                    ? `${m.label} (Bulan Ini)`
                    : m.label,
              })),
              {
                value: "all",
                label: "Semua Waktu (Akumulasi)",
              },
            ]}
          />
        </div>
      </section>

      {/* 4 Kartu KPI Bulan Terpilih */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="paper-card p-5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-muted flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-pine" />
              Kunjungan
            </span>
            {renderDeltaBadge(deltas.views)}
          </div>
          <p className="font-serif text-2xl sm:text-3xl font-extrabold text-pine">
            {activeSummary.pageViews.toLocaleString("id-ID")}
          </p>
          <p className="text-[11px] text-muted">
            {activeSummary.uniqueVisitors.toLocaleString("id-ID")} pengunjung unik
          </p>
        </div>

        <div className="paper-card p-5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-muted flex items-center gap-1.5">
              <MousePointerClick className="w-3.5 h-3.5 text-pine" />
              Klik Pesan
            </span>
            {renderDeltaBadge(deltas.clicks)}
          </div>
          <p className="font-serif text-2xl sm:text-3xl font-extrabold text-pine">
            {activeSummary.orderCtaClicks.toLocaleString("id-ID")}
          </p>
          <p className="text-[11px] text-muted">
            CTR {activeSummary.ctrPercent}% dari kunjungan
          </p>
        </div>

        <div className="paper-card p-5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-muted flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5 text-pine" />
              Order Lunas
            </span>
            {renderDeltaBadge(deltas.paid)}
          </div>
          <p className="font-serif text-2xl sm:text-3xl font-extrabold text-pine">
            {activeSummary.paidOrdersCount.toLocaleString("id-ID")}
          </p>
          <p className="text-[11px] text-muted">
            {activeSummary.totalItemsSold} eksemplar
            {activeSummary.orderCtaClicks > 0
              ? ` · Konversi ${activeSummary.conversionPercent}%`
              : ""}
          </p>
        </div>

        <div className="paper-card p-5 space-y-1.5 bg-canvas-mint border-ink/25">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-pine flex items-center gap-1.5 font-semibold">
              <Wallet className="w-3.5 h-3.5 text-pine" />
              Omzet Terbayar
            </span>
            {renderDeltaBadge(deltas.revenue)}
          </div>
          <p className="font-serif text-2xl sm:text-3xl font-extrabold text-pine">
            {formatIDR(activeSummary.revenueIdr)}
          </p>
          <p className="text-[11px] text-muted">
            {previousMonthSummary
              ? `Bulan lalu: ${formatIDR(previousMonthSummary.revenueIdr)}`
              : `Total ${activeSummary.totalOrdersCount} pesanan masuk`}
          </p>
        </div>
      </section>

      {/* Grafik Tren Bulanan */}
      <section className="paper-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-pine" />
            <h3 className="font-serif text-lg font-bold text-pine">
              Tren Per Bulan
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "revenue", label: "Omzet (Rp)" },
                { id: "views", label: "Kunjungan" },
                { id: "clicks", label: "Klik Pesan Sekarang" },
              ] as Array<{ id: ChartMetric; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setChartMetric(tab.id)}
                className={`px-3.5 py-1.5 text-[11px] font-semibold rounded-full border transition-colors cursor-pointer ${
                  chartMetric === tab.id
                    ? "bg-ink text-on-dark border-ink"
                    : "bg-canvas text-ink border-hairline hover:border-ink/40"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-8 gap-3 items-end pt-4 pb-1 min-h-[210px]">
          {chartMonths.map((m) => {
            const val =
              chartMetric === "revenue"
                ? m.revenueIdr
                : chartMetric === "views"
                  ? m.pageViews
                  : m.orderCtaClicks;
            const heightPct = val > 0 ? Math.max(8, Math.round((val / chartMaxVal) * 100)) : 2;
            const isSelected = selectedMonthKey === m.monthKey;
            const formattedVal =
              chartMetric === "revenue"
                ? val >= 1_000_000
                  ? `${(val / 1_000_000).toFixed(1)}jt`
                  : val >= 1_000
                    ? `${Math.round(val / 1_000)}rb`
                    : "0"
                : val.toLocaleString("id-ID");

            return (
              <button
                key={m.monthKey}
                type="button"
                onClick={() => setSelectedMonthKey(m.monthKey)}
                className="flex flex-col items-center gap-1.5 group cursor-pointer"
                title={`${m.label}: ${
                  chartMetric === "revenue"
                    ? formatIDR(m.revenueIdr)
                    : `${val.toLocaleString("id-ID")}`
                }`}
              >
                <span className="text-[10px] font-mono font-bold text-pine/90">
                  {formattedVal}
                </span>
                <div className="w-full h-36 bg-ivory border border-pine/15 flex items-end p-1">
                  <div
                    className={`w-full rounded-t-[6px] transition-all duration-300 ${
                      isSelected
                        ? "bg-primary border border-ink"
                        : val > 0
                          ? "bg-ink/80 group-hover:bg-ink"
                          : "bg-hairline"
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span
                  className={`text-[10px] font-mono truncate max-w-full ${
                    isSelected ? "font-bold text-pine underline" : "text-muted"
                  }`}
                >
                  {m.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Rincian Bulan Terpilih: Sumber Klik CTA & Omzet per Saluran */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sumber Klik Pesan Sekarang */}
        <div className="paper-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-pine/15 pb-2.5">
            <h3 className="font-serif text-base font-bold text-pine">
              Asal Klik &ldquo;Pesan Sekarang&rdquo;
            </h3>
            <span className="text-[11px] font-mono text-muted">
              {activeSummary.shortLabel}
            </span>
          </div>

          {activeSummary.ctaSources.length === 0 ? (
            <p className="text-xs text-muted py-4 text-center">
              Belum ada data klik tombol &ldquo;Pesan Sekarang&rdquo; pada periode ini.
            </p>
          ) : (
            <div className="space-y-3">
              {activeSummary.ctaSources.map((src) => {
                const pct =
                  activeSummary.orderCtaClicks > 0
                    ? Math.round((src.clicks / activeSummary.orderCtaClicks) * 100)
                    : 0;
                return (
                  <div key={src.source} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-medium text-charcoal truncate">
                        {src.label}
                      </span>
                      <span className="font-mono font-bold text-pine shrink-0">
                        {src.clicks} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-ivory border border-pine/15 overflow-hidden">
                      <div
                        className="h-full bg-pine"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Omzet per Saluran */}
        <div className="paper-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-pine/15 pb-2.5">
            <h3 className="font-serif text-base font-bold text-pine">
              Omzet per Saluran Pesanan
            </h3>
            <span className="text-[11px] font-mono text-muted">
              {activeSummary.shortLabel}
            </span>
          </div>

          {activeSummary.revenueByChannel.length === 0 ? (
            <p className="text-xs text-muted py-4 text-center">
              Belum ada omzet terbayar pada periode ini.
            </p>
          ) : (
            <div className="space-y-3">
              {activeSummary.revenueByChannel.map((ch) => {
                const pct =
                  activeSummary.revenueIdr > 0
                    ? Math.round((ch.revenueIdr / activeSummary.revenueIdr) * 100)
                    : 0;
                return (
                  <div key={ch.channelId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`text-[10px] font-mono font-bold px-1.5 py-0.5 border shrink-0 ${ch.badgeClass}`}
                        >
                          {ch.shortLabel}
                        </span>
                        <span className="text-muted text-[11px] truncate">
                          {ch.orderCount} pesanan
                        </span>
                      </div>
                      <span className="font-mono font-bold text-pine shrink-0">
                        {formatIDR(ch.revenueIdr)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-surface-soft rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary border-r border-ink rounded-full"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Tabel Rekap Per Bulan */}
      <section className="paper-card overflow-hidden">
        <div className="px-5 py-4 border-b border-pine/20 flex flex-wrap items-center justify-between gap-2 bg-offwhite">
          <h3 className="font-serif text-lg font-bold text-pine">
            Rekap Kunjungan, Klik Pesan, &amp; Omzet Per Bulan
          </h3>
          <span className="text-[11px] font-mono text-muted">
            Klik baris bulan untuk melihat rinciannya
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-ivory border-b border-pine/20 text-[10px] font-mono uppercase tracking-wider text-muted">
                <th className="py-3 px-4">Bulan</th>
                <th className="py-3 px-4 text-right">Kunjungan</th>
                <th className="py-3 px-4 text-right">Unik</th>
                <th className="py-3 px-4 text-right">Klik Pesan</th>
                <th className="py-3 px-4 text-right">CTR</th>
                <th className="py-3 px-4 text-right">Order Lunas</th>
                <th className="py-3 px-4 text-right">Omzet Terbayar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pine/15">
              {report.months.map((m) => {
                const isSelected = selectedMonthKey === m.monthKey;
                return (
                  <tr
                    key={m.monthKey}
                    onClick={() => setSelectedMonthKey(m.monthKey)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-canvas-mint/70 font-semibold"
                        : "hover:bg-surface-soft"
                    }`}
                  >
                    <td className="py-3 px-4 text-pine font-semibold whitespace-nowrap">
                      {m.label}
                      {m.monthKey === report.currentMonthKey && (
                        <span className="ml-2 text-[9px] font-mono uppercase bg-pine text-ivory px-1.5 py-0.5">
                          Bulan Ini
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {m.pageViews.toLocaleString("id-ID")}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-muted">
                      {m.uniqueVisitors.toLocaleString("id-ID")}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {m.orderCtaClicks.toLocaleString("id-ID")}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-muted">
                      {m.ctrPercent}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {m.paidOrdersCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-pine whitespace-nowrap">
                      {formatIDR(m.revenueIdr)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-ivory border-t border-pine/30 font-bold text-pine">
                <td className="py-3 px-4">Total Semua Waktu</td>
                <td className="py-3 px-4 text-right font-mono">
                  {report.allTime.pageViews.toLocaleString("id-ID")}
                </td>
                <td className="py-3 px-4 text-right font-mono">
                  {report.allTime.uniqueVisitors.toLocaleString("id-ID")}
                </td>
                <td className="py-3 px-4 text-right font-mono">
                  {report.allTime.orderCtaClicks.toLocaleString("id-ID")}
                </td>
                <td className="py-3 px-4 text-right font-mono">
                  {report.allTime.ctrPercent}%
                </td>
                <td className="py-3 px-4 text-right font-mono">
                  {report.allTime.paidOrdersCount}
                </td>
                <td className="py-3 px-4 text-right font-mono whitespace-nowrap">
                  {formatIDR(report.allTime.revenueIdr)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
