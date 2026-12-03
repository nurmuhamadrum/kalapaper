import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isAdminUser,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

/**
 * POST /api/admin/photos/signed-url
 * Menghasilkan:
 * - `signedUrl`: URL preview gambar di admin dashboard (aktif 2 jam)
 * - `downloadUrl`: URL dengan header `Content-Disposition: attachment`
 *   agar klik tombol Unduh langsung mengunduh file ke perangkat tanpa membuka tab baru.
 */
export async function POST(request: NextRequest) {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json(
      { error: "Layanan penyimpanan data belum aktif." },
      { status: 503 }
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user || !isAdminUser(user)) {
      return NextResponse.json(
        { error: "Sesi login habis atau akun tidak memiliki akses admin. Silakan masuk kembali." },
        { status: 401 }
      );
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

    const bucket = storageClient.storage.from("customer-photos");

    const { data: previewList, error: previewError } = await bucket.createSignedUrls(
      paths,
      60 * 120
    );

    if (previewError || !previewList) {
      console.error("[Admin Signed URL] Preview error:", previewError);
      return NextResponse.json(
        { error: "Gagal menyiapkan tautan unduhan foto pelanggan." },
        { status: 500 }
      );
    }

    const files = await Promise.all(
      previewList.map(async (entry, idx) => {
        const path = paths[idx];
        const filename = path.split("/").pop() || `photo-${idx + 1}.jpg`;
        const { data: dlData } = await bucket.createSignedUrl(path, 60 * 120, {
          download: filename,
        });

        return {
          path,
          filename,
          signedUrl: entry.signedUrl,
          downloadUrl: dlData?.signedUrl ?? entry.signedUrl,
          error: entry.error,
        };
      })
    );

    return NextResponse.json({ files });
  } catch (error) {
    console.error("[Admin Signed URL] Error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyiapkan unduhan foto." },
      { status: 500 }
    );
  }
}
