import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isAdminUser,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type {
  CoverColorId,
  CoverImageStyle,
  LayoutThemeId,
  OrderChannelId,
  OrderStatus,
  PageCount,
  PaymentStatus,
  PhotoSource,
  PrintColorMode,
  ZineSize,
} from "@/types/database";

const VALID_CHANNELS: OrderChannelId[] = [
  "shopee",
  "tokopedia",
  "tiktok_shop",
  "whatsapp",
  "offline",
];

const VALID_COVER_COLORS: CoverColorId[] = [
  "kuning",
  "biru",
  "hijau",
  "merah_muda",
];

const VALID_COVER_IMAGE_STYLES: CoverImageStyle[] = ["none", "framed", "full"];

const VALID_LAYOUT_THEMES: LayoutThemeId[] = [
  "minimalist_editorial",
  "photo_walk",
  "couple_anniversary",
  "film_strip",
];

const VALID_PRINT_COLOR_MODES: PrintColorMode[] = ["color", "bw"];

const VALID_ORDER_STATUSES: OrderStatus[] = [
  "pending_payment",
  "payment_received",
  "layout_design",
  "printing_stitching",
  "shipped",
  "completed",
  "cancelled",
];

const VALID_PAYMENT_STATUSES: PaymentStatus[] = [
  "pending_payment",
  "paid",
  "expired",
  "failed",
];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * POST /api/admin/orders
 * Membuat pesanan manual dari marketplace (Shopee, Tokopedia, TikTok Shop),
 * WhatsApp/DM, atau transaksi offline agar dapat di-layout & dicetak di Admin Studio.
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
        {
          error:
            "Sesi login habis atau akun tidak memiliki akses admin. Silakan masuk kembali.",
        },
        { status: 401 }
      );
    }

    const body = await request.json();

    const channelRaw =
      typeof body.channel === "string" ? body.channel.trim().toLowerCase() : "shopee";
    const channel: OrderChannelId = VALID_CHANNELS.includes(
      channelRaw as OrderChannelId
    )
      ? (channelRaw as OrderChannelId)
      : "shopee";

    const customerName =
      typeof body.customer_name === "string" ? body.customer_name.trim() : "";
    if (!customerName) {
      return NextResponse.json(
        { error: "Nama pemesan atau username marketplace wajib diisi." },
        { status: 400 }
      );
    }

    const customerEmail =
      typeof body.customer_email === "string" && body.customer_email.trim()
        ? body.customer_email.trim()
        : "-";

    const customerWhatsapp =
      typeof body.customer_whatsapp === "string" && body.customer_whatsapp.trim()
        ? body.customer_whatsapp.trim()
        : "-";

    const isMarketplace = ["shopee", "tokopedia", "tiktok_shop"].includes(channel);
    const shippingAddress =
      typeof body.shipping_address === "string" && body.shipping_address.trim()
        ? body.shipping_address.trim()
        : isMarketplace
          ? "Sesuai label resi marketplace"
          : "-";

    const marketplaceOrderNo =
      typeof body.marketplace_order_no === "string" &&
      body.marketplace_order_no.trim()
        ? body.marketplace_order_no.trim()
        : null;

    const trackingNumber =
      typeof body.tracking_number === "string" && body.tracking_number.trim()
        ? body.tracking_number.trim()
        : null;

    const adminNotes =
      typeof body.admin_notes === "string" && body.admin_notes.trim()
        ? body.admin_notes.trim()
        : null;

    const paymentStatus: PaymentStatus = VALID_PAYMENT_STATUSES.includes(
      body.payment_status
    )
      ? body.payment_status
      : "paid";

    const orderStatus: OrderStatus = VALID_ORDER_STATUSES.includes(
      body.order_status
    )
      ? body.order_status
      : paymentStatus === "paid"
        ? "payment_received"
        : "pending_payment";

    const itemBody = body.item && typeof body.item === "object" ? body.item : {};

    const size: ZineSize = itemBody.size === "A6" ? "A6" : "A5";
    const pageCount: PageCount = Number(itemBody.page_count) === 32 ? 32 : 24;

    const productId =
      typeof itemBody.product_id === "string" &&
      UUID_REGEX.test(itemBody.product_id.trim())
        ? itemBody.product_id.trim()
        : null;

    const productName =
      typeof itemBody.product_name === "string" && itemBody.product_name.trim()
        ? itemBody.product_name.trim()
        : `${size} Pocket Zine ${pageCount} Hal`;

    const coverColor: CoverColorId = VALID_COVER_COLORS.includes(
      itemBody.cover_color
    )
      ? itemBody.cover_color
      : "kuning";

    const coverImageStyle: CoverImageStyle = VALID_COVER_IMAGE_STYLES.includes(
      itemBody.cover_image_style
    )
      ? itemBody.cover_image_style
      : "none";

    const layoutTheme: LayoutThemeId = VALID_LAYOUT_THEMES.includes(
      itemBody.layout_theme
    )
      ? itemBody.layout_theme
      : "minimalist_editorial";

    const printColorMode: PrintColorMode = VALID_PRINT_COLOR_MODES.includes(
      itemBody.print_color_mode
    )
      ? itemBody.print_color_mode
      : "color";

    const coverTitle =
      typeof itemBody.cover_title === "string" && itemBody.cover_title.trim()
        ? itemBody.cover_title.trim().slice(0, 120)
        : "Tanpa Judul";

    const colophonText =
      typeof itemBody.colophon_text === "string" &&
      itemBody.colophon_text.trim()
        ? itemBody.colophon_text.trim().slice(0, 300)
        : null;

    const photoSource: PhotoSource =
      itemBody.photo_source === "gdrive" ? "gdrive" : "upload";

    const gdriveLink =
      photoSource === "gdrive" &&
      typeof itemBody.gdrive_link === "string" &&
      itemBody.gdrive_link.trim()
        ? itemBody.gdrive_link.trim()
        : null;

    if (photoSource === "gdrive" && gdriveLink && !/^https?:\/\//i.test(gdriveLink)) {
      return NextResponse.json(
        { error: "Tautan Google Drive harus diawali https://." },
        { status: 400 }
      );
    }

    const photoUrls =
      photoSource === "upload" && Array.isArray(itemBody.photo_urls)
        ? itemBody.photo_urls.filter(
            (u: unknown): u is string =>
              typeof u === "string" && u.trim().length > 0
          )
        : [];

    const customerNotes =
      typeof itemBody.customer_notes === "string" &&
      itemBody.customer_notes.trim()
        ? itemBody.customer_notes.trim()
        : null;

    const quantity = Math.max(
      1,
      Math.min(100, Math.floor(Number(itemBody.quantity) || 1))
    );
    const unitPrice = Math.floor(Number(itemBody.unit_price) || 0);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      return NextResponse.json(
        { error: "Harga satuan harus lebih besar dari 0." },
        { status: 400 }
      );
    }

    const subtotal = unitPrice * quantity;

    const dbClient = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createAdminSupabaseClient()
      : supabase;

    const { data: createdOrder, error: orderInsertError } = await dbClient
      .from("orders")
      .insert({
        customer_name: customerName,
        customer_email: customerEmail,
        customer_whatsapp: customerWhatsapp,
        shipping_address: shippingAddress,
        total_amount: subtotal,
        payment_provider: channel,
        payment_reference_id: marketplaceOrderNo,
        payment_url: null,
        payment_status: paymentStatus,
        order_status: orderStatus,
        tracking_number: trackingNumber,
        admin_notes: adminNotes,
        paid_at: paymentStatus === "paid" ? new Date().toISOString() : null,
      })
      .select("id")
      .single();

    if (orderInsertError || !createdOrder) {
      console.error("[Admin Create Order] Insert orders error:", orderInsertError);
      return NextResponse.json(
        { error: "Gagal menyimpan pesanan baru. Silakan coba lagi." },
        { status: 500 }
      );
    }

    const { error: itemInsertError } = await dbClient.from("order_items").insert({
      order_id: createdOrder.id,
      product_id: productId,
      product_name: productName,
      size,
      page_count: pageCount,
      cover_color: coverColor,
      cover_image_style: coverImageStyle,
      layout_theme: layoutTheme,
      print_color_mode: printColorMode,
      cover_title: coverTitle,
      colophon_text: colophonText,
      photo_source: photoSource,
      photo_urls: photoUrls,
      gdrive_link: gdriveLink,
      customer_notes: customerNotes,
      quantity,
      unit_price: unitPrice,
      subtotal,
    });

    if (itemInsertError) {
      console.error(
        "[Admin Create Order] Insert order_items error:",
        itemInsertError
      );
      await dbClient.from("orders").delete().eq("id", createdOrder.id);
      return NextResponse.json(
        { error: "Gagal menyimpan detail produk pesanan. Silakan coba lagi." },
        { status: 500 }
      );
    }

    const { data: fullOrder, error: fetchError } = await dbClient
      .from("orders")
      .select("*, order_items(*)")
      .eq("id", createdOrder.id)
      .single();

    if (fetchError || !fullOrder) {
      return NextResponse.json(
        { error: "Pesanan tersimpan, tetapi gagal memuat ulang data pesanan." },
        { status: 500 }
      );
    }

    return NextResponse.json({ order: fullOrder }, { status: 201 });
  } catch (error) {
    console.error("[Admin Create Order] Error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat membuat pesanan manual." },
      { status: 500 }
    );
  }
}
