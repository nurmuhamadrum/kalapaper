import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isAdminUser,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

const RETENTION_DAYS = 7;

async function isAuthorizedCleanupRequest(request: NextRequest): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization");

  // 1. Jika dipanggil oleh Vercel Cron / scheduler dengan CRON_SECRET
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    return true;
  }

  // 2. Jika dipanggil oleh Vercel Cron tanpa CRON_SECRET diset (hanya saat production header ada)
  if (!cronSecret && request.headers.get("x-vercel-cron")) {
    return true;
  }

  // 3. Jika dipicu manual oleh Admin yang sudah login via Supabase Auth
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (isAdminUser(user)) return true;
    } catch {
      return false;
    }
  }

  return false;
}

const CLEANUP_ELIGIBLE_STATUSES = [
  "shipped",
  "completed",
  "cancelled",
  "pending_payment",
] as const;

async function runCustomerPhotoCleanup() {
  if (!isSupabaseServerConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "Layanan penyimpanan data belum aktif." },
      { status: 503 }
    );
  }

  const supabaseAdmin = createAdminSupabaseClient();
  const cutoffIso = new Date(
    Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  // Cari item pesanan upload yang berumur > 7 hari HANYA pada status aman
  // agar foto pesanan yang masih dalam antrean/produksi aktif tetap terlindungi.
  const { data: expiredItems, error: queryError } = await supabaseAdmin
    .from("order_items")
    .select("id, photo_urls, orders!inner(order_status)")
    .eq("photo_source", "upload")
    .lt("created_at", cutoffIso)
    .in("orders.order_status", [...CLEANUP_ELIGIBLE_STATUSES])
    .not("photo_urls", "eq", "{}");

  if (queryError) {
    console.error("[Photo Cleanup] Query error:", queryError);
    return NextResponse.json(
      { error: "Gagal membaca daftar foto kedaluwarsa. Silakan coba lagi." },
      { status: 500 }
    );
  }

  const rows = (expiredItems ?? []).filter(
    (row) => Array.isArray(row.photo_urls) && row.photo_urls.length > 0
  );

  if (rows.length === 0) {
    return NextResponse.json({
      success: true,
      retentionDays: RETENTION_DAYS,
      deletedFilesCount: 0,
      cleanedOrderItemsCount: 0,
      message:
        "Tidak ada foto pesanan selesai/dibatalkan yang berumur lebih dari 7 hari (foto pesanan dalam produksi aktif tetap dilindungi).",
    });
  }

  const allPaths = rows.flatMap((r) => r.photo_urls as string[]);
  const uniquePaths = Array.from(new Set(allPaths)).filter(
    (p) => typeof p === "string" && !p.startsWith("local-preview/")
  );

  let deletedFilesCount = 0;
  const bucket = supabaseAdmin.storage.from("customer-photos");

  // Hapus file fisik dari Supabase Storage per batch 100 file
  for (let i = 0; i < uniquePaths.length; i += 100) {
    const batch = uniquePaths.slice(i, i + 100);
    const { data: removed, error: removeError } = await bucket.remove(batch);
    if (removeError) {
      console.error("[Photo Cleanup] Storage remove error:", removeError);
    } else {
      deletedFilesCount += removed?.length ?? batch.length;
    }
  }

  // Kosongkan array photo_urls pada baris yang sudah dibersihkan
  const cleanedIds = rows.map((r) => r.id);
  const { error: updateError } = await supabaseAdmin
    .from("order_items")
    .update({ photo_urls: [] })
    .in("id", cleanedIds);

  if (updateError) {
    console.error("[Photo Cleanup] DB update error:", updateError);
  }

  return NextResponse.json({
    success: true,
    retentionDays: RETENTION_DAYS,
    deletedFilesCount,
    cleanedOrderItemsCount: cleanedIds.length,
    cutoffIso,
  });
}

/**
 * GET /api/cron/cleanup-photos (Dipanggil otomatis oleh Vercel Cron setiap hari)
 */
export async function GET(request: NextRequest) {
  if (!(await isAuthorizedCleanupRequest(request))) {
    return NextResponse.json(
      { error: "Sesi login habis atau akun tidak memiliki akses admin. Silakan masuk kembali." },
      { status: 401 }
    );
  }
  return runCustomerPhotoCleanup();
}

/**
 * POST /api/cron/cleanup-photos (Trigger manual dari Admin Dashboard)
 */
export async function POST(request: NextRequest) {
  if (!(await isAuthorizedCleanupRequest(request))) {
    return NextResponse.json(
      { error: "Sesi login habis atau akun tidak memiliki akses admin. Silakan masuk kembali." },
      { status: 401 }
    );
  }
  return runCustomerPhotoCleanup();
}
