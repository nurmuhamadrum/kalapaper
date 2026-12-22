import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * GET /api/health
 * Endpoint keep-alive ringan untuk menjaga koneksi Supabase tetap aktif
 * (mencegah auto-pause 7 hari pada Supabase Free Tier) sekaligus memantau kesehatan aplikasi.
 */
export async function GET() {
  const timestamp = new Date().toISOString();

  if (!isSupabaseServerConfigured()) {
    return NextResponse.json(
      {
        ok: true,
        supabase: "not_configured",
        timestamp,
      },
      { status: 200 }
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from("products")
      .select("id")
      .limit(1);

    if (error) {
      console.error("[Health Check] Supabase query error:", error.message);
      return NextResponse.json(
        {
          ok: false,
          supabase: "error",
          timestamp,
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        supabase: "awake",
        timestamp,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err) {
    console.error("[Health Check] Unexpected error:", err);
    return NextResponse.json(
      {
        ok: false,
        supabase: "unreachable",
        timestamp,
      },
      { status: 503 }
    );
  }
}
