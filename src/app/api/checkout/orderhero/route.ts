import { NextRequest, NextResponse } from "next/server";
import {
  COVER_COLORS,
  LAYOUT_THEMES,
  VARIANT_PRICING,
  getCoverColorMeta,
  getLayoutThemeMeta,
} from "@/lib/catalog";
import {
  buildOrderHeroPayload,
  createOrderHeroTransaction,
} from "@/lib/orderhero";
import {
  createAdminSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type {
  CoverColorId,
  LayoutThemeId,
  PageCount,
  PhotoSource,
  ZineSize,
} from "@/types/database";

interface CheckoutRequestBody {
  size: ZineSize;
  pageCount: PageCount;
  coverColor: CoverColorId;
  layoutTheme: LayoutThemeId;
  coverTitle: string;
  colophonText?: string;
  photoSource: PhotoSource;
  photoUrls?: string[];
  gdriveLink?: string;
  customerNotes?: string;
  quantity?: number;
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string;
  shippingAddress: string;
}

function generateFallbackOrderCode(): string {
  const year = new Date().getFullYear();
  const randomSeq = String(Math.floor(100 + Math.random() * 900));
  return `KLP-${year}${randomSeq}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<CheckoutRequestBody>;

    // Validasi spesifikasi zine
    const size = body.size;
    const pageCount = Number(body.pageCount) as PageCount;
    const variantKey = `${size}-${pageCount}` as keyof typeof VARIANT_PRICING;
    const variant = VARIANT_PRICING[variantKey];

    if (!size || !variant) {
      return NextResponse.json(
        { error: "Pilihan ukuran atau jumlah halaman tidak valid." },
        { status: 400 }
      );
    }

    const coverColor = body.coverColor;
    if (!coverColor || !COVER_COLORS.some((c) => c.id === coverColor)) {
      return NextResponse.json(
        { error: "Pilihan warna cover tidak valid." },
        { status: 400 }
      );
    }

    const layoutTheme = body.layoutTheme;
    if (!layoutTheme || !LAYOUT_THEMES.some((t) => t.id === layoutTheme)) {
      return NextResponse.json(
        { error: "Pilihan tema template layout tidak valid." },
        { status: 400 }
      );
    }

    const coverTitle = body.coverTitle?.trim();
    if (!coverTitle || coverTitle.length < 2) {
      return NextResponse.json(
        { error: "Judul cover depan wajib diisi (minimal 2 karakter)." },
        { status: 400 }
      );
    }

    const photoSource: PhotoSource =
      body.photoSource === "gdrive" ? "gdrive" : "upload";
    const photoUrls = Array.isArray(body.photoUrls)
      ? body.photoUrls.filter((u): u is string => typeof u === "string" && u.trim().length > 0)
      : [];
    const gdriveLink = body.gdriveLink?.trim() || null;

    if (photoSource === "gdrive" && !gdriveLink) {
      return NextResponse.json(
        { error: "Tautan folder Google Drive wajib diisi." },
        { status: 400 }
      );
    }

    if (photoSource === "upload" && photoUrls.length === 0) {
      return NextResponse.json(
        {
          error:
            "Unggah minimal 1 foto atau pilih metode tautan Google Drive untuk melanjutkan.",
        },
        { status: 400 }
      );
    }

    // Validasi data pemesan
    const customerName = body.customerName?.trim();
    const customerEmail = body.customerEmail?.trim();
    const customerWhatsapp = body.customerWhatsapp?.trim();
    const shippingAddress = body.shippingAddress?.trim();

    if (!customerName || !customerEmail || !customerWhatsapp || !shippingAddress) {
      return NextResponse.json(
        { error: "Mohon lengkapi nama, email, nomor WhatsApp, dan alamat pengiriman." },
        { status: 400 }
      );
    }

    const quantity = Math.max(1, Math.min(20, Number(body.quantity) || 1));
    const unitPrice = variant.price;
    const totalAmount = unitPrice * quantity;

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      request.nextUrl.origin ||
      "http://localhost:3000";

    const coverColorMeta = getCoverColorMeta(coverColor);
    const layoutThemeMeta = getLayoutThemeMeta(layoutTheme);

    let orderId: string | null = null;
    let orderCode = generateFallbackOrderCode();
    let savedToDatabase = false;

    // 1. Simpan pesanan ke Supabase dengan status pending_payment
    if (isSupabaseServerConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const supabaseAdmin = createAdminSupabaseClient();

      // Cari product_id yang cocok bila tersedia di tabel products
      const { data: matchedProduct } = await supabaseAdmin
        .from("products")
        .select("id, name, price_idr")
        .eq("size", size)
        .eq("page_count", pageCount)
        .eq("is_active", true)
        .maybeSingle();

      const resolvedUnitPrice = matchedProduct?.price_idr ?? unitPrice;
      const resolvedTotal = resolvedUnitPrice * quantity;
      const resolvedProductName = matchedProduct?.name ?? variant.name;

      // Insert ke tabel orders (order_code otomatis di-generate oleh DB default generate_order_code())
      const { data: createdOrder, error: orderError } = await supabaseAdmin
        .from("orders")
        .insert({
          customer_name: customerName,
          customer_email: customerEmail,
          customer_whatsapp: customerWhatsapp,
          shipping_address: shippingAddress,
          total_amount: resolvedTotal,
          payment_provider: "orderhero",
          payment_status: "pending_payment",
          order_status: "pending_payment",
        })
        .select("id, order_code, total_amount")
        .single();

      if (orderError || !createdOrder) {
        console.error("[Checkout] Failed to insert order:", orderError);
        return NextResponse.json(
          {
            error:
              "Gagal menyimpan pesanan ke database. Pastikan skema SQL Supabase sudah dijalankan.",
            detail: orderError?.message,
          },
          { status: 500 }
        );
      }

      orderId = createdOrder.id;
      orderCode = createdOrder.order_code;
      savedToDatabase = true;

      // Insert detail kustomisasi zine ke tabel order_items
      const { error: itemError } = await supabaseAdmin.from("order_items").insert({
        order_id: createdOrder.id,
        product_id: matchedProduct?.id ?? null,
        product_name: resolvedProductName,
        size,
        page_count: pageCount,
        cover_color: coverColor,
        layout_theme: layoutTheme,
        cover_title: coverTitle,
        colophon_text: body.colophonText?.trim() || null,
        photo_source: photoSource,
        photo_urls: photoUrls,
        gdrive_link: gdriveLink,
        customer_notes: body.customerNotes?.trim() || null,
        quantity,
        unit_price: resolvedUnitPrice,
        subtotal: resolvedTotal,
      });

      if (itemError) {
        console.error("[Checkout] Failed to insert order_items:", itemError);
      }

      // 2. Buat transaksi / invoice di OrderHero
      const orderHeroPayload = buildOrderHeroPayload({
        orderCode,
        amount: resolvedTotal,
        description: `Kalapaper ${resolvedProductName} — "${coverTitle}" (${coverColorMeta.name}, ${layoutThemeMeta.name})`,
        customer: {
          name: customerName,
          email: customerEmail,
          phone: customerWhatsapp,
          address: shippingAddress,
        },
        items: [
          {
            sku: `KLP-${size}-${pageCount}`,
            name: `${resolvedProductName} (${coverColorMeta.name})`,
            quantity,
            price: resolvedUnitPrice,
          },
        ],
        appUrl,
        metadata: {
          size,
          page_count: pageCount,
          cover_color: coverColor,
          layout_theme: layoutTheme,
        },
      });

      const orderHeroTx = await createOrderHeroTransaction(orderHeroPayload);

      // 3. Simpan payment_reference_id & payment_url ke baris orders
      await supabaseAdmin
        .from("orders")
        .update({
          payment_reference_id: orderHeroTx.referenceId,
          payment_url: orderHeroTx.paymentUrl,
        })
        .eq("id", createdOrder.id);

      return NextResponse.json({
        success: true,
        savedToDatabase,
        order_id: orderId,
        order_code: orderCode,
        total_amount: resolvedTotal,
        payment_provider: "orderhero",
        payment_mode: orderHeroTx.mode,
        payment_reference_id: orderHeroTx.referenceId,
        payment_url: orderHeroTx.paymentUrl,
      });
    }

    // Mode Preview Lokal (ketika Supabase belum dikonfigurasi di .env.local)
    const fallbackPayload = buildOrderHeroPayload({
      orderCode,
      amount: totalAmount,
      description: `Kalapaper ${variant.name} — "${coverTitle}" (${coverColorMeta.name})`,
      customer: {
        name: customerName,
        email: customerEmail,
        phone: customerWhatsapp,
        address: shippingAddress,
      },
      items: [
        {
          sku: `KLP-${size}-${pageCount}`,
          name: `${variant.name} (${coverColorMeta.name})`,
          quantity,
          price: unitPrice,
        },
      ],
      appUrl,
    });

    const orderHeroTx = await createOrderHeroTransaction(fallbackPayload);

    return NextResponse.json({
      success: true,
      savedToDatabase: false,
      demo_mode: true,
      order_id: null,
      order_code: orderCode,
      total_amount: totalAmount,
      payment_provider: "orderhero",
      payment_mode: orderHeroTx.mode,
      payment_reference_id: orderHeroTx.referenceId,
      payment_url: orderHeroTx.paymentUrl,
    });
  } catch (error) {
    console.error("[Checkout] Unexpected error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses checkout. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
