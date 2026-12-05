import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { sanitizeProductColorsInput } from "@/lib/catalog";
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
      const size = String(body.size).trim();
      if (!size) {
        return NextResponse.json({ error: "Ukuran produk tidak boleh kosong." }, { status: 400 });
      }
      updatePayload.size = size;
    }

    if (body.page_count !== undefined) {
      const pages = Number(body.page_count);
      if (!Number.isFinite(pages) || pages < 0) {
        return NextResponse.json({ error: "Jumlah halaman minimal 0." }, { status: 400 });
      }
      updatePayload.page_count = Math.round(pages);
    }

    if (body.category !== undefined) {
      updatePayload.category = String(body.category ?? "photo_zine").trim() || "photo_zine";
    }
    if (body.product_kind !== undefined) {
      if (
        body.product_kind === "custom_photo_zine" ||
        body.product_kind === "custom_cover_only" ||
        body.product_kind === "standard_goods"
      ) {
        updatePayload.product_kind = body.product_kind;
      }
    }
    if (body.dimensions_label !== undefined) {
      const dim = String(body.dimensions_label ?? "").trim();
      updatePayload.dimensions_label = dim.length > 0 ? dim : null;
    }
    if (body.image_url !== undefined) {
      const img = String(body.image_url ?? "").trim();
      updatePayload.image_url = img.length > 0 ? img : null;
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
    if (body.is_out_of_stock !== undefined) {
      updatePayload.is_out_of_stock = Boolean(body.is_out_of_stock);
    }
    if (body.available_colors !== undefined) {
      updatePayload.available_colors =
        body.available_colors === null
          ? null
          : sanitizeProductColorsInput(body.available_colors);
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

    let { data: updated, error: updateError } = await dbClient
      .from("products")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single();

    if (
      updateError &&
      (updateError.code === "42703" ||
        /category|product_kind|dimensions_label|image_url|is_out_of_stock|available_colors/i.test(
          updateError.message
        ))
    ) {
      const fallbackPayload = { ...updatePayload };
      delete fallbackPayload.is_out_of_stock;
      delete fallbackPayload.available_colors;

      if (
        /category|product_kind|dimensions_label|image_url/i.test(
          updateError.message
        )
      ) {
        delete fallbackPayload.category;
        delete fallbackPayload.product_kind;
        delete fallbackPayload.dimensions_label;
        delete fallbackPayload.image_url;
      }

      if (Object.keys(fallbackPayload).length > 0) {
        const retry = await dbClient
          .from("products")
          .update(fallbackPayload)
          .eq("id", id)
          .select("*")
          .single();
        updated = retry.data;
        updateError = retry.error;
      } else {
        return NextResponse.json(
          {
            error:
              "Kolom stok/warna dinamis belum aktif di database. Jalankan migrasi SQL 20261205_product_stock_and_dynamic_colors.sql di Supabase.",
          },
          { status: 400 }
        );
      }
    }

    if (updateError) {
      console.error("[Admin Products PATCH] DB error:", updateError);
      return NextResponse.json(
        { error: "Gagal memperbarui produk. Silakan coba lagi." },
        { status: 500 }
      );
    }

    revalidatePath("/");
    revalidatePath("/katalog");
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
