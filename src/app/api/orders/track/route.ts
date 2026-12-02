import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import { syncOrderPaymentWithMidtrans } from "@/lib/midtrans-sync";
import type { OrderTrackingPayload } from "@/types/database";

/**
 * GET /api/orders/track?code=KLP-2026001
 * Mengambil status pembayaran & progres pengerjaan berdasarkan kode pesanan.
 * Menggunakan fungsi RPC aman `get_order_tracking` (tanpa mengekspos email/WA/alamat).
 */
export async function GET(request: NextRequest) {
  const rawCode = request.nextUrl.searchParams.get("code")?.trim().toUpperCase();

  if (!rawCode) {
    return NextResponse.json(
      { error: "Masukkan kode pesanan (contoh: KLP-2026001)." },
      { status: 400 }
    );
  }

  if (!isSupabaseServerConfigured()) {
    return NextResponse.json(
      {
        error:
          "Database Supabase belum terhubung. Lengkapi .env.local untuk melacak pesanan secara live.",
        demo_hint: true,
      },
      { status: 503 }
    );
  }

  try {
    // Sinkronkan status dengan Midtrans Status API bila pesanan masih pending_payment
    await syncOrderPaymentWithMidtrans(rawCode);

    // Prioritaskan fungsi RPC get_order_tracking (SECURITY DEFINER)
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.rpc("get_order_tracking", {
      p_order_code: rawCode,
    });

    if (!error && data) {
      return NextResponse.json({ order: data as OrderTrackingPayload });
    }

    // Fallback dengan service role jika RPC belum dibuat namun tabel orders sudah ada
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const adminClient = createAdminSupabaseClient();
      const { data: orderRow, error: orderErr } = await adminClient
        .from("orders")
        .select(
          `
          order_code,
          customer_name,
          total_amount,
          payment_provider,
          payment_status,
          payment_url,
          order_status,
          tracking_number,
          paid_at,
          created_at,
          updated_at,
          order_items (
            product_name,
            size,
            page_count,
            cover_color,
            layout_theme,
            cover_title,
            quantity,
            photo_urls,
            photo_source
          )
        `
        )
        .eq("order_code", rawCode)
        .maybeSingle();

      if (orderErr) {
        return NextResponse.json(
          { error: "Gagal mencari pesanan.", detail: orderErr.message },
          { status: 500 }
        );
      }

      if (!orderRow) {
        return NextResponse.json(
          { error: `Pesanan dengan kode "${rawCode}" tidak ditemukan.` },
          { status: 404 }
        );
      }

      const formatted: OrderTrackingPayload = {
        order_code: orderRow.order_code,
        customer_name: orderRow.customer_name,
        total_amount: orderRow.total_amount,
        payment_provider: orderRow.payment_provider,
        payment_status: orderRow.payment_status,
        payment_url:
          orderRow.payment_status === "pending_payment" ? orderRow.payment_url : null,
        order_status: orderRow.order_status,
        tracking_number: orderRow.tracking_number,
        paid_at: orderRow.paid_at,
        created_at: orderRow.created_at,
        updated_at: orderRow.updated_at,
        items: (orderRow.order_items || []).map((item) => ({
          product_name: item.product_name,
          size: item.size,
          page_count: item.page_count,
          cover_color: item.cover_color,
          layout_theme: item.layout_theme,
          cover_title: item.cover_title,
          quantity: item.quantity,
          photo_count: Array.isArray(item.photo_urls) ? item.photo_urls.length : 0,
          photo_source: item.photo_source,
        })),
      };

      return NextResponse.json({ order: formatted });
    }

    return NextResponse.json(
      { error: `Pesanan dengan kode "${rawCode}" tidak ditemukan.` },
      { status: 404 }
    );
  } catch (error) {
    console.error("[Track API] Unexpected error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memeriksa status pesanan." },
      { status: 500 }
    );
  }
}
