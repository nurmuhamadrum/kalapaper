import { getOrderChannelMeta } from "@/lib/catalog";
import type {
  AnalyticsEventRow,
  AnalyticsEventType,
  Order,
} from "@/types/database";

const VISITOR_STORAGE_KEY = "klp_vid";

export const CTA_SOURCE_LABELS: Record<string, string> = {
  navbar: "Navbar (Pesan Sekarang)",
  hero: "Hero Beranda (Pesan Sekarang)",
  catalog_card: "Kartu Katalog (Pilih Paket)",
  bottom_cta: "Banner Bawah Beranda",
  blog: "Artikel & Jurnal",
  footer: "Footer",
  marketplace_shopee: "Marketplace: Shopee",
  marketplace_tokopedia: "Marketplace: Tokopedia",
  marketplace_tiktok_shop: "Marketplace: TikTok Shop",
  other: "Tautan Lainnya",
};

export function getCtaSourceLabel(source?: string | null): string {
  if (!source) return CTA_SOURCE_LABELS.other;
  return CTA_SOURCE_LABELS[source] ?? source;
}

export function getOrCreateVisitorId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(VISITOR_STORAGE_KEY, generated);
    return generated;
  } catch {
    return "";
  }
}

export function sendAnalyticsEvent(payload: {
  event_type: AnalyticsEventType;
  path?: string;
  source?: string | null;
}): void {
  if (typeof window === "undefined") return;
  const currentPath = (payload.path ?? window.location.pathname).split("?")[0] || "/";
  if (currentPath.startsWith("/admin")) return;

  const body = JSON.stringify({
    event_type: payload.event_type,
    path: currentPath,
    source: payload.source ?? null,
    visitor_id: getOrCreateVisitorId() || null,
  });

  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "text/plain;charset=UTF-8" });
      if (navigator.sendBeacon("/api/analytics/track", blob)) {
        return;
      }
    }
    void fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Jangan pernah mengganggu navigasi pengguna
  }
}

/**
 * Mengembalikan kunci bulan YYYY-MM dalam zona waktu WIB (Asia/Jakarta).
 */
export function getJakartaMonthKey(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) {
    return getJakartaMonthKey(new Date());
  }
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${year}-${month}`;
}

export function formatMonthKeyLabel(
  monthKey: string,
  style: "long" | "short" = "long"
): string {
  const [yStr, mStr] = monthKey.split("-");
  const year = Number(yStr);
  const month = Number(mStr);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return monthKey;
  const dt = new Date(Date.UTC(year, month - 1, 15));
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    month: style === "short" ? "short" : "long",
    year: "numeric",
  }).format(dt);
}

export function buildRecentMonthKeys(count = 6, now = new Date()): string[] {
  const currentKey = getJakartaMonthKey(now);
  const [yStr, mStr] = currentKey.split("-");
  let year = Number(yStr);
  let month = Number(mStr);
  const keys: string[] = [];

  for (let i = 0; i < count; i++) {
    keys.push(`${year}-${String(month).padStart(2, "0")}`);
    month -= 1;
    if (month < 1) {
      month = 12;
      year -= 1;
    }
  }
  return keys;
}

export interface MonthlyChannelRevenue {
  channelId: string;
  label: string;
  shortLabel: string;
  badgeClass: string;
  orderCount: number;
  revenueIdr: number;
}

export interface MonthlyCtaSourceBreakdown {
  source: string;
  label: string;
  clicks: number;
}

export interface MonthlyAnalyticsSummary {
  monthKey: string;
  label: string;
  shortLabel: string;
  pageViews: number;
  uniqueVisitors: number;
  orderCtaClicks: number;
  ctrPercent: number;
  paidOrdersCount: number;
  totalOrdersCount: number;
  totalItemsSold: number;
  revenueIdr: number;
  conversionPercent: number;
  ctaSources: MonthlyCtaSourceBreakdown[];
  revenueByChannel: MonthlyChannelRevenue[];
}

export interface AnalyticsReport {
  currentMonthKey: string;
  months: MonthlyAnalyticsSummary[]; // terbaru -> terlama
  allTime: MonthlyAnalyticsSummary;
}

function summarizeBucket(
  monthKey: string,
  label: string,
  shortLabel: string,
  bucketOrders: Order[],
  bucketEvents: AnalyticsEventRow[]
): MonthlyAnalyticsSummary {
  let pageViews = 0;
  let orderCtaClicks = 0;
  const uniqueSet = new Set<string>();
  const sourceCounts = new Map<string, number>();

  for (const ev of bucketEvents) {
    if (ev.event_type === "page_view") {
      pageViews += 1;
      if (ev.visitor_id) uniqueSet.add(ev.visitor_id);
    } else if (ev.event_type === "order_cta_click") {
      orderCtaClicks += 1;
      const src = ev.source?.trim() || "other";
      sourceCounts.set(src, (sourceCounts.get(src) ?? 0) + 1);
    }
  }

  let paidOrdersCount = 0;
  let totalItemsSold = 0;
  let revenueIdr = 0;
  const channelMap = new Map<string, MonthlyChannelRevenue>();

  for (const order of bucketOrders) {
    if (order.payment_status === "paid") {
      paidOrdersCount += 1;
      revenueIdr += order.total_amount;
      const itemQty = (order.order_items ?? []).reduce(
        (sum, it) => sum + (it.quantity || 1),
        0
      );
      totalItemsSold += itemQty > 0 ? itemQty : 1;

      const chId = (order.payment_provider || "midtrans").trim().toLowerCase();
      const chMeta = getOrderChannelMeta(chId);
      const existing = channelMap.get(chId);
      if (existing) {
        existing.orderCount += 1;
        existing.revenueIdr += order.total_amount;
      } else {
        channelMap.set(chId, {
          channelId: chId,
          label: chMeta.label,
          shortLabel: chMeta.shortLabel,
          badgeClass: chMeta.badgeClass,
          orderCount: 1,
          revenueIdr: order.total_amount,
        });
      }
    }
  }

  const uniqueVisitors = uniqueSet.size;
  const ctrPercent =
    pageViews > 0 ? Math.round((orderCtaClicks / pageViews) * 1000) / 10 : 0;
  const conversionPercent =
    orderCtaClicks > 0
      ? Math.round((paidOrdersCount / orderCtaClicks) * 1000) / 10
      : 0;

  const ctaSources: MonthlyCtaSourceBreakdown[] = Array.from(
    sourceCounts.entries()
  )
    .map(([source, clicks]) => ({
      source,
      label: getCtaSourceLabel(source),
      clicks,
    }))
    .sort((a, b) => b.clicks - a.clicks);

  const revenueByChannel: MonthlyChannelRevenue[] = Array.from(
    channelMap.values()
  ).sort((a, b) => b.revenueIdr - a.revenueIdr);

  return {
    monthKey,
    label,
    shortLabel,
    pageViews,
    uniqueVisitors,
    orderCtaClicks,
    ctrPercent,
    paidOrdersCount,
    totalOrdersCount: bucketOrders.length,
    totalItemsSold,
    revenueIdr,
    conversionPercent,
    ctaSources,
    revenueByChannel,
  };
}

export function buildMonthlyAnalyticsReport(
  orders: Order[],
  events: AnalyticsEventRow[],
  now = new Date()
): AnalyticsReport {
  const currentMonthKey = getJakartaMonthKey(now);
  const monthKeysSet = new Set<string>(buildRecentMonthKeys(6, now));

  const ordersByMonth = new Map<string, Order[]>();
  const eventsByMonth = new Map<string, AnalyticsEventRow[]>();

  for (const order of orders) {
    // Untuk pesanan lunas, pakai paid_at agar omzet masuk ke bulan pembayaran diterima
    const dateRef =
      order.payment_status === "paid" && order.paid_at
        ? order.paid_at
        : order.created_at;
    const key = getJakartaMonthKey(dateRef);
    monthKeysSet.add(key);
    const list = ordersByMonth.get(key) ?? [];
    list.push(order);
    ordersByMonth.set(key, list);
  }

  for (const ev of events) {
    const key = getJakartaMonthKey(ev.created_at);
    monthKeysSet.add(key);
    const list = eventsByMonth.get(key) ?? [];
    list.push(ev);
    eventsByMonth.set(key, list);
  }

  const sortedMonthKeys = Array.from(monthKeysSet).sort((a, b) =>
    b.localeCompare(a)
  );

  const months = sortedMonthKeys.map((key) =>
    summarizeBucket(
      key,
      formatMonthKeyLabel(key, "long"),
      formatMonthKeyLabel(key, "short"),
      ordersByMonth.get(key) ?? [],
      eventsByMonth.get(key) ?? []
    )
  );

  const allTime = summarizeBucket(
    "all",
    "Semua Waktu",
    "Semua",
    orders,
    events
  );

  return {
    currentMonthKey,
    months,
    allTime,
  };
}
