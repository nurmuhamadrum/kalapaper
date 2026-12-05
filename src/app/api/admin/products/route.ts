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
 * GET /api/admin/products
 * Mengambil seluruh daftar produk (aktif & nonaktif) untuk Admin Dashboard.
 */
export async function GET() {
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

    const dbClient = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createAdminSupabaseClient()
      : supabase;

    const { data, error } = await dbClient
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error) {
      console.error("[Admin Products GET] DB error:", error);
      return NextResponse.json(
        { error: "Gagal memuat daftar produk." },
        { status: 500 }
      );
    }

    return NextResponse.json({ products: data ?? [] });
  } catch (error) {
    console.error("[Admin Products GET] Error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan server." }, { status: 500 });
  }
}

/**
 * POST /api/admin/products
 * Menambahkan produk baru ke katalog Supabase.
 */
export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const size = String(body.size ?? "").trim();
    const pageCount = Number(body.page_count);
    const priceIdr = Number(body.price_idr);
    const photoSlotCount = String(body.photo_slot_count ?? "").trim();
    const description = String(body.description ?? "").trim();
    const category = String(body.category ?? "photo_zine").trim() || "photo_zine";
    const productKind =
      body.product_kind === "custom_cover_only" ||
      body.product_kind === "standard_goods"
        ? body.product_kind
        : "custom_photo_zine";
    const dimensionsLabel = body.dimensions_label
      ? String(body.dimensions_label).trim()
      : null;
    const imageUrl = body.image_url ? String(body.image_url).trim() : null;
    const isOutOfStock = Boolean(body.is_out_of_stock);
    const availableColors =
      body.available_colors !== undefined
        ? sanitizeProductColorsInput(body.available_colors)
        : null;

    if (
      !name ||
      !size ||
      !Number.isFinite(pageCount) ||
      pageCount < 0 ||
      !Number.isFinite(priceIdr) ||
      priceIdr <= 0
    ) {
      return NextResponse.json(
        { error: "Nama, ukuran, jumlah halaman (>= 0), dan harga (> 0) wajib diisi dengan benar." },
        { status: 400 }
      );
    }

    const rawSlug = String(body.slug ?? name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const slug = rawSlug || `produk-${size.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${pageCount}-${Date.now()}`;

    const dbClient = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createAdminSupabaseClient()
      : supabase;

    const basePayload = {
      slug,
      name,
      size,
      page_count: Math.round(pageCount),
      photo_slot_count:
        photoSlotCount ||
        (productKind === "custom_photo_zine" ? "20–24 Foto" : "Siap Kirim"),
      cover_paper: String(body.cover_paper ?? "Concorde / Linen 220 gsm").trim(),
      inner_paper: String(body.inner_paper ?? "Matte Double Side 120 gsm").trim(),
      binding_type: String(
        body.binding_type ?? "Jahit Benang Manual (Saddle-Stitched)"
      ).trim(),
      price_idr: Math.round(priceIdr),
      badge: body.badge ? String(body.badge).trim() : null,
      description: description || "Produk kertas buatan bengkel Kalapaper.",
      is_active: body.is_active !== false,
      sort_order: Number.isFinite(Number(body.sort_order))
        ? Number(body.sort_order)
        : 10,
    };

    let { data: created, error: insertError } = await dbClient
      .from("products")
      .insert({
        ...basePayload,
        category,
        product_kind: productKind,
        dimensions_label: dimensionsLabel,
        image_url: imageUrl,
        is_out_of_stock: isOutOfStock,
        available_colors: availableColors,
      })
      .select("*")
      .single();

    if (
      insertError &&
      (insertError.code === "42703" ||
        /category|product_kind|dimensions_label|image_url|is_out_of_stock|available_colors/i.test(
          insertError.message
        ))
    ) {
      const retry = await dbClient
        .from("products")
        .insert({
          ...basePayload,
          category,
          product_kind: productKind,
          dimensions_label: dimensionsLabel,
          image_url: imageUrl,
        })
        .select("*")
        .single();
      created = retry.data;
      insertError = retry.error;

      if (
        insertError &&
        (insertError.code === "42703" ||
          /category|product_kind|dimensions_label|image_url/i.test(
            insertError.message
          ))
      ) {
        const retryBase = await dbClient
          .from("products")
          .insert(basePayload)
          .select("*")
          .single();
        created = retryBase.data;
        insertError = retryBase.error;
      }
    }

    if (insertError) {
      console.error("[Admin Products POST] DB error:", insertError);
      return NextResponse.json(
        { error: "Gagal menambahkan produk baru. Silakan coba lagi." },
        { status: 500 }
      );
    }

    revalidatePath("/");
    revalidatePath("/katalog");
    revalidatePath("/order");

    revalidatePath("/");
    revalidatePath("/order");

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (error) {
    console.error("[Admin Products POST] Error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan saat menambah produk." }, { status: 500 });
  }
}
