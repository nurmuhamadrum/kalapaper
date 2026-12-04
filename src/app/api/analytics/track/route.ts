import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { AnalyticsEventType } from "@/types/database";

const VALID_EVENT_TYPES: AnalyticsEventType[] = [
  "page_view",
  "order_cta_click",
];

const BOT_UA_REGEX =
  /bot|crawl|spider|slurp|mediapartners|headless|lighthouse|pingdom|uptime|curl|wget|python-requests/i;

/**
 * POST /api/analytics/track
 * Mencatat kunjungan halaman publik (`page_view`) & klik tombol CTA menuju `/order` (`order_cta_click`).
 * Dirancang non-blocking dan tidak pernah mengganggu pengalaman pengunjung.
 */
export async function POST(request: NextRequest) {
  if (!isSupabaseServerConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ tracked: false });
  }

  try {
    const userAgent = request.headers.get("user-agent") ?? "";
    if (BOT_UA_REGEX.test(userAgent)) {
      return NextResponse.json({ tracked: false, reason: "bot" });
    }

    const rawText = await request.text();
    if (!rawText) {
      return NextResponse.json({ tracked: false });
    }

    const body = JSON.parse(rawText) as {
      event_type?: string;
      path?: string;
      source?: string | null;
      visitor_id?: string | null;
    };

    const eventType = body.event_type as AnalyticsEventType;
    if (!VALID_EVENT_TYPES.includes(eventType)) {
      return NextResponse.json({ tracked: false }, { status: 400 });
    }

    const rawPath =
      typeof body.path === "string" && body.path.trim()
        ? body.path.trim().split("?")[0]
        : "/";

    // Jangan catat aktivitas di halaman internal admin atau API
    if (rawPath.startsWith("/admin") || rawPath.startsWith("/api")) {
      return NextResponse.json({ tracked: false, reason: "ignored_path" });
    }

    const cleanPath = rawPath.slice(0, 200);
    const cleanSource =
      typeof body.source === "string" && body.source.trim()
        ? body.source.trim().slice(0, 80)
        : null;
    const cleanVisitorId =
      typeof body.visitor_id === "string" && body.visitor_id.trim()
        ? body.visitor_id.trim().slice(0, 64)
        : null;

    const adminSupabase = createAdminSupabaseClient();
    const { error } = await adminSupabase.from("analytics_events").insert({
      event_type: eventType,
      path: cleanPath,
      source: cleanSource,
      visitor_id: cleanVisitorId,
    });

    if (error) {
      // Graceful fallback bila tabel belum dimigrasi
      if (
        error.code === "42P01" ||
        error.message.toLowerCase().includes("analytics_events")
      ) {
        return NextResponse.json({ tracked: false, migrationRequired: true });
      }
      console.error("[Analytics Track] DB error:", error);
      return NextResponse.json({ tracked: false });
    }

    return NextResponse.json({ tracked: true });
  } catch {
    return NextResponse.json({ tracked: false });
  }
}
