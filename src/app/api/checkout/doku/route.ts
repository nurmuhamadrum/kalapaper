import { NextRequest, NextResponse } from "next/server";
import {
  LAYOUT_THEMES,
  VARIANT_PRICING,
  getCoverColorMeta,
  isProductEffectivelyOutOfStock,
  resolveProductColors,
  resolveProductKind,
} from "@/lib/catalog";
import {
  DokuApiError,
  buildDokuCheckoutPayload,
  createDokuCheckoutSession,
} from "@/lib/doku";
import {
  createAdminSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type {
  CoverColorId,
  CoverImageStyle,
  LayoutThemeId,
  PageCount,
  PhotoSource,
  PrintColorMode,
  ProductColorOption,
  ZineSize,
} from "@/types/database";

interface CheckoutRequestBody {
  productId?: string;
  productSlug?: string;
  size: ZineSize | string;
  pageCount: PageCount | number;
  coverColor: CoverColorId;
  coverImageStyle?: CoverImageStyle;
  layoutTheme: LayoutThemeId;
  printColorMode?: PrintColorMode;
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

    const supabaseAdmin =
      isSupabaseServerConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY
        ? createAdminSupabaseClient()
        : null;

    type MatchedCatalogProduct = {
      id: string;
      slug: string;
      name: string;
      size: string;
      page_count: number;
      price_idr: number;
      product_kind?: "custom_photo_zine" | "custom_cover_only" | "standard_goods";
      is_out_of_stock?: boolean;
      available_colors?: ProductColorOption[] | null;
    };

    const resolveCatalogProduct = async (): Promise<MatchedCatalogProduct | null> => {
      if (!supabaseAdmin || (!body.productId && !body.productSlug)) {
        return null;
      }
      let query = supabaseAdmin.from("products").select("*").eq("is_active", true);
      if (body.productId) {
        query = query.eq("id", body.productId);
      } else if (body.productSlug) {
        query = query.eq("slug", body.productSlug);
      }
      const { data: prodRow } = await query.maybeSingle();
      return (prodRow as MatchedCatalogProduct | null) ?? null;
    };

    const matchedCatalogProduct = await resolveCatalogProduct();

    const resolvedKind = resolveProductKind(matchedCatalogProduct);
    const size = String(matchedCatalogProduct?.size ?? body.size ?? "").trim();
    const pageCount = Number(matchedCatalogProduct?.page_count ?? body.pageCount);
    const variantKey = `${size}-${pageCount}` as keyof typeof VARIANT_PRICING;
    const variant = VARIANT_PRICING[variantKey];

    if (!matchedCatalogProduct && (!size || !variant)) {
      return NextResponse.json(
        { error: "Pilihan ukuran atau jumlah halaman tidak valid." },
        { status: 400 }
      );
    }

    if (matchedCatalogProduct && isProductEffectivelyOutOfStock(matchedCatalogProduct)) {
      return NextResponse.json(
        { error: "Maaf, stok produk ini sedang habis. Silakan pilih produk lain yang tersedia." },
        { status: 400 }
      );
    }

    const productColors = resolveProductColors(matchedCatalogProduct);
    const coverColor = String(body.coverColor ?? productColors[0]?.id ?? "kuning").trim();
    if (resolvedKind !== "standard_goods") {
      const matchedColor = productColors.find((c) => c.id === coverColor);
      if (!matchedColor) {
        return NextResponse.json(
          { error: "Pilihan warna cover tidak tersedia untuk produk ini." },
          { status: 400 }
        );
      }
      if (matchedColor.in_stock === false) {
        return NextResponse.json(
          { error: `Maaf, stok warna cover "${matchedColor.name}" sedang habis. Silakan pilih warna lain.` },
          { status: 400 }
        );
      }
    }

    const layoutTheme = body.layoutTheme ?? "minimalist_editorial";
    if (
      resolvedKind === "custom_photo_zine" &&
      !LAYOUT_THEMES.some((t) => t.id === layoutTheme)
    ) {
      return NextResponse.json(
        { error: "Pilihan tema template layout tidak valid." },
        { status: 400 }
      );
    }

    const rawCoverTitle = body.coverTitle?.trim() || "";
    if (resolvedKind !== "standard_goods" && rawCoverTitle.length < 2) {
      return NextResponse.json(
        { error: "Judul cover depan wajib diisi (minimal 2 karakter)." },
        { status: 400 }
      );
    }
    const coverTitle =
      rawCoverTitle || matchedCatalogProduct?.name || "Pesanan Kalapaper";

    const photoSource: PhotoSource =
      body.photoSource === "gdrive" ? "gdrive" : "upload";
    const photoUrls = Array.isArray(body.photoUrls)
      ? body.photoUrls.filter((u): u is string => typeof u === "string" && u.trim().length > 0)
      : [];
    const gdriveLink = body.gdriveLink?.trim() || null;

    if (resolvedKind === "custom_photo_zine") {
      if (photoSource === "gdrive") {
        if (!gdriveLink) {
          return NextResponse.json(
            { error: "Tautan folder Google Drive wajib diisi." },
            { status: 400 }
          );
        }
        if (!/^https?:\/\/\S+/i.test(gdriveLink)) {
          return NextResponse.json(
            { error: "Tautan Google Drive harus diawali dengan https:// yang valid." },
            { status: 400 }
          );
        }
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
    }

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

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return NextResponse.json(
        { error: "Format alamat email belum valid." },
        { status: 400 }
      );
    }

    if (customerWhatsapp.replace(/\D/g, "").length < 9) {
      return NextResponse.json(
        { error: "Nomor WhatsApp minimal 9 digit angka." },
        { status: 400 }
      );
    }

    const quantity = Math.max(1, Math.min(20, Number(body.quantity) || 1));
    const unitPrice = matchedCatalogProduct?.price_idr ?? variant?.price ?? 0;
    const totalAmount = unitPrice * quantity; // Gratis ongkir seluruh Indonesia khusus website

    const envAppUrl = process.env.NEXT_APP_URL?.trim() || "";
    const envIsLocal = /localhost|127\.0\.0\.1/i.test(envAppUrl);
    const requestOrigin = request.nextUrl.origin || "";
    const vercelUrl = process.env.VERCEL_URL?.trim()
      ? `https://${process.env.VERCEL_URL.trim().replace(/^https?:\/\//i, "")}`
      : "";

    const appUrl =
      envAppUrl && !envIsLocal
        ? envAppUrl
        : requestOrigin && !/localhost|127\.0\.0\.1/i.test(requestOrigin)
          ? requestOrigin
          : vercelUrl || envAppUrl || requestOrigin || "http://localhost:3000";

    const coverColorMeta = getCoverColorMeta(coverColor, productColors);

    let orderId: string | null = null;
    let orderCode = generateFallbackOrderCode();
    let savedToDatabase = false;

    // 1. Simpan pesanan ke Supabase dengan status pending_payment
    if (supabaseAdmin) {
      const matchedProduct =
        matchedCatalogProduct ??
        (
          await supabaseAdmin
            .from("products")
            .select("id, name, price_idr")
            .eq("size", size)
            .eq("page_count", pageCount)
            .eq("is_active", true)
            .maybeSingle()
        ).data;

      const resolvedUnitPrice = matchedProduct?.price_idr ?? unitPrice;
      const resolvedTotal = resolvedUnitPrice * quantity;
      const resolvedProductName =
        matchedProduct?.name ?? variant?.name ?? `Produk ${size}`;

      const { data: createdOrder, error: orderError } = await supabaseAdmin
        .from("orders")
        .insert({
          customer_name: customerName,
          customer_email: customerEmail,
          customer_whatsapp: customerWhatsapp,
          shipping_address: shippingAddress,
          total_amount: resolvedTotal,
          payment_provider: "doku",
          payment_status: "pending_payment",
          order_status: "pending_payment",
        })
        .select("id, order_code, total_amount")
        .single();

      if (orderError || !createdOrder) {
        console.error("[DOKU Checkout] Failed to insert order:", orderError);
        return NextResponse.json(
          {
            error: "Pesanan belum berhasil disimpan saat ini. Silakan coba beberapa saat lagi.",
          },
          { status: 500 }
        );
      }

      orderId = createdOrder.id;
      orderCode = createdOrder.order_code;
      savedToDatabase = true;

      const printColorMode: PrintColorMode =
        body.printColorMode === "bw" ? "bw" : "color";
      const coverImageStyle: CoverImageStyle =
        body.coverImageStyle === "full" || body.coverImageStyle === "framed"
          ? body.coverImageStyle
          : "none";
      const baseCustomerNotes = body.customerNotes?.trim() || null;

      const baseItemPayload = {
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
        customer_notes: baseCustomerNotes,
        quantity,
        unit_price: resolvedUnitPrice,
        subtotal: resolvedTotal,
      };

      const { error: itemError } = await supabaseAdmin.from("order_items").insert({
        ...baseItemPayload,
        print_color_mode: printColorMode,
        cover_image_style: coverImageStyle,
      });

      let finalItemError = itemError;

      if (finalItemError) {
        const missingOptionalCol =
          finalItemError.code === "42703" ||
          /print_color_mode|cover_image_style/i.test(finalItemError.message);

        if (missingOptionalCol) {
          const tags: string[] = [];
          if (printColorMode === "bw") tags.push("[Cetak Hitam Putih / B&W]");
          if (coverImageStyle === "full") tags.push("[Cover Foto Full]");
          if (coverImageStyle === "framed") tags.push("[Cover Foto Berbingkai]");
          const fallbackNotes =
            tags.length > 0
              ? `${tags.join(" ")}${baseCustomerNotes ? ` ${baseCustomerNotes}` : ""}`
              : baseCustomerNotes;

          const { error: retryError } = await supabaseAdmin
            .from("order_items")
            .insert({
              ...baseItemPayload,
              customer_notes: fallbackNotes,
            });
          finalItemError = retryError;
        }
      }

      if (finalItemError) {
        console.error(
          "[DOKU Checkout] Failed to insert order_items, rolling back order:",
          finalItemError
        );
        await supabaseAdmin.from("orders").delete().eq("id", createdOrder.id);
        return NextResponse.json(
          {
            error: "Gagal menyimpan detail pesanan. Silakan coba beberapa saat lagi.",
          },
          { status: 500 }
        );
      }

      // 2. Buat sesi pembayaran DOKU Checkout
      const dokuPayload = buildDokuCheckoutPayload({
        orderCode,
        productSlug: matchedCatalogProduct?.slug || `KLP-${size}-${pageCount}`,
        productName:
          resolvedKind === "standard_goods"
            ? resolvedProductName
            : `${resolvedProductName} - ${coverColorMeta.name}`,
        quantity,
        unitPrice: resolvedUnitPrice,
        totalAmount: resolvedTotal,
        customerName,
        customerEmail,
        customerWhatsapp,
        shippingAddress,
        appUrl,
      });

      let dokuSession;
      try {
        dokuSession = await createDokuCheckoutSession(dokuPayload, appUrl);
      } catch (dokuErr) {
        console.error("[DOKU Checkout] Payment session failed, rolling back order:", dokuErr);
        await supabaseAdmin.from("orders").delete().eq("id", createdOrder.id);
        throw dokuErr;
      }

      // 3. Simpan payment_reference_id & payment_url ke orders
      await supabaseAdmin
        .from("orders")
        .update({
          payment_reference_id: dokuSession.referenceId,
          payment_url: dokuSession.paymentUrl,
        })
        .eq("id", createdOrder.id);

      return NextResponse.json({
        success: true,
        savedToDatabase,
        order_id: orderId,
        order_code: orderCode,
        total_amount: resolvedTotal,
        payment_provider: "doku",
        payment_mode: dokuSession.mode,
        payment_reference_id: dokuSession.referenceId,
        payment_url: dokuSession.paymentUrl,
      });
    }

    // Mode Preview Lokal (ketika Supabase belum dikonfigurasi di .env.local)
    const fallbackProductName =
      matchedCatalogProduct?.name ?? variant?.name ?? `Produk ${size}`;
    const dokuPayload = buildDokuCheckoutPayload({
      orderCode,
      productSlug: matchedCatalogProduct?.slug || `KLP-${size}-${pageCount}`,
      productName:
        resolvedKind === "standard_goods"
          ? fallbackProductName
          : `${fallbackProductName} - ${coverColorMeta.name}`,
      quantity,
      unitPrice,
      totalAmount,
      customerName,
      customerEmail,
      customerWhatsapp,
      shippingAddress,
      appUrl,
    });

    const dokuSession = await createDokuCheckoutSession(dokuPayload, appUrl);

    return NextResponse.json({
      success: true,
      savedToDatabase: false,
      demo_mode: true,
      order_id: null,
      order_code: orderCode,
      total_amount: totalAmount,
      payment_provider: "doku",
      payment_mode: dokuSession.mode,
      payment_reference_id: dokuSession.referenceId,
      payment_url: dokuSession.paymentUrl,
    });
  } catch (error) {
    console.error("[DOKU Checkout] Unexpected error:", error);
    if (error instanceof DokuApiError) {
      return NextResponse.json(
        {
          error: `Pembayaran DOKU belum dapat diproses (${error.status}): ${error.dokuMessage}`,
        },
        { status: 502 }
      );
    }
    return NextResponse.json(
      {
        error:
          "Layanan pembayaran sedang mengalami gangguan sementara. Silakan coba beberapa saat lagi.",
      },
      { status: 500 }
    );
  }
}
