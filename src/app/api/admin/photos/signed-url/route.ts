import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

/**
 * POST /api/admin/photos/signed-url
 * Menghasilkan signed URL (masa aktif 15 menit) untuk mengunduh foto pelanggan
 * dari private bucket Supabase Storage `customer-photos`.
 */
export async function POST(request: NextRequest) {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const paths = Array.isArray(body.paths)
      ? body.paths.filter((p: unknown): p is string => typeof p === "string" && p.length > 0)
      : [];

    if (paths.length === 0) {
      return NextResponse.json(
        { error: "Daftar path foto tidak boleh kosong." },
        { status: 400 }
      );
    }

    const storageClient = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createAdminSupabaseClient()
      : supabase;

    const { data, error } = await storageClient.storage
      .from("customer-photos")
      .createSignedUrls(paths, 60 * 15);

    if (error || !data) {
      return NextResponse.json(
        { error: "Gagal membuat tautan unduhan foto.", detail: error?.message },
        { status: 500 }
      );
    }

    const files = data.map((entry, idx) => ({
      path: paths[idx],
      filename: paths[idx].split("/").pop() || `photo-${idx + 1}.jpg`,
      signedUrl: entry.signedUrl,
      error: entry.error,
    }));

    return NextResponse.json({ files });
  } catch (error) {
    console.error("[Admin Signed URL] Error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyiapkan unduhan foto." },
      { status: 500 }
    );
  }
}
