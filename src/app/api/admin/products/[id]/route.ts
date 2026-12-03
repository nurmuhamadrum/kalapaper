import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isAdminUser,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

/**
 * PATCH /api/admin/products/[id]
 * Memperbarui detail produk, harga, status aktif, badge, atau urutan tampil.
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json({ error: "Layanan penyimpanan data belum aktif." }, { status: 503 });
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

    const { id } = await context.params;
    const body = await request.json();
    const updatePayload: Record<string, unknown> = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name) {
        return NextResponse.json({ error: "Nama produk tidak boleh kosong." }, { status: 400 });
      }
      updatePayload.name = name;
    }

    if (body.size !== undefined) {
      if (body.size !== "A6" && body.size !== "A5") {
        return NextResponse.json({ error: "Ukuran harus A6 atau A5." }, { status: 400 });
      }
      updatePayload.size = body.size;
    }

    if (body.page_count !== undefined) {
      const pages = Number(body.page_count);
      if (pages !== 24 && pages !== 32) {
        return NextResponse.json({ error: "Jumlah halaman harus 24 atau 32." }, { status: 400 });
      }
      updatePayload.page_count = pages;
    }

    if (body.price_idr !== undefined) {
      const price = Number(body.price_idr);
      if (!Number.isFinite(price) || price <= 0) {
        return NextResponse.json({ error: "Harga harus lebih dari 0." }, { status: 400 });
      }
      updatePayload.price_idr = Math.round(price);
    }

    if (body.photo_slot_count !== undefined) {
      updatePayload.photo_slot_count = String(body.photo_slot_count).trim();
    }
    if (body.cover_paper !== undefined) {
      updatePayload.cover_paper = String(body.cover_paper).trim();
    }
    if (body.inner_paper !== undefined) {
      updatePayload.inner_paper = String(body.inner_paper).trim();
    }
    if (body.binding_type !== undefined) {
      updatePayload.binding_type = String(body.binding_type).trim();
    }
    if (body.badge !== undefined) {
      const b = String(body.badge ?? "").trim();
      updatePayload.badge = b.length > 0 ? b : null;
    }
    if (body.description !== undefined) {
      updatePayload.description = String(body.description).trim();
    }
    if (body.is_active !== undefined) {
      updatePayload.is_active = Boolean(body.is_active);
    }
    if (body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))) {
      updatePayload.sort_order = Number(body.sort_order);
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json({ error: "Tidak ada perubahan yang dikirim." }, { status: 400 });
    }

    const dbClient = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createAdminSupabaseClient()
      : supabase;

    const { data: updated, error: updateError } = await dbClient
      .from("products")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single();

    if (updateError) {
      console.error("[Admin Products PATCH] DB error:", updateError);
      return NextResponse.json(
        { error: "Gagal memperbarui produk. Silakan coba lagi." },
        { status: 500 }
      );
    }

    revalidatePath("/");
    revalidatePath("/order");

    return NextResponse.json({ product: updated });
  } catch (error) {
    console.error("[Admin Products PATCH] Error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan saat memperbarui produk." }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/products/[id]
 * Menghapus produk dari tabel products.
 */
export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json({ error: "Layanan penyimpanan data belum aktif." }, { status: 503 });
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

    const { id } = await context.params;
    const dbClient = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createAdminSupabaseClient()
      : supabase;

    const { error: deleteError } = await dbClient
      .from("products")
      .delete()
      .eq("id", id);

    if (deleteError) {
      console.error("[Admin Products DELETE] DB error:", deleteError);
      return NextResponse.json(
        { error: "Gagal menghapus produk. Silakan coba lagi." },
        { status: 500 }
      );
    }

    revalidatePath("/");
    revalidatePath("/order");

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("[Admin Products DELETE] Error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan saat menghapus produk." }, { status: 500 });
  }
}
