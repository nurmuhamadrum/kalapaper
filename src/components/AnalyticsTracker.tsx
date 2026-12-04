"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { sendAnalyticsEvent } from "@/lib/analytics";

/**
 * Pelacak kunjungan halaman publik ringan (mounted sekali di RootLayout).
 * Otomatis mengabaikan halaman /admin dan mencegah duplikasi StrictMode.
 */
export function AnalyticsTracker() {
  const pathname = usePathname();
  const lastTrackedRef = useRef<{ path: string; ts: number } | null>(null);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    const now = Date.now();
    const prev = lastTrackedRef.current;
    if (prev && prev.path === pathname && now - prev.ts < 2000) {
      return;
    }

    lastTrackedRef.current = { path: pathname, ts: now };
    sendAnalyticsEvent({
      event_type: "page_view",
      path: pathname,
    });
  }, [pathname]);

  return null;
}
