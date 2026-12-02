import { NextRequest, NextResponse } from "next/server";
import {
  extractOrderHeroWebhookFields,
  verifyOrderHeroWebhook,
  type OrderHeroWebhookPayload,
} from "@/lib/orderhero";
import {
  createAdminSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { OrderStatus } from "@/types/database";

/**
 * POST /api/webhooks/orderhero
 * Menerima callback status pembayaran dari OrderHero (paid / expired / failed),
 * memverifikasi ORDERHERO_WEBHOOK_SECRET, lalu memperbarui payment_status & order_status
 * di tabel public.orders Supabase secara otomatis.
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();

    const signatureHeader =
      request.headers.get("x-orderhero-signature") ||
      request.headers.get("x-callback-signature") ||
      request.headers.get("x-signature");

    const secretHeader =
      request.headers.get("x-orderhero-secret") ||
      request.headers.get("x-callback-token") ||
      request.headers.get("x-webhook-secret") ||
      request.headers.get("authorization");

    const isVerified = verifyOrderHeroWebhook({
      rawBody,
      signatureHeader,
      secretHeader,
    });

    if (!isVerified) {
      return NextResponse.json(
        { error: "Invalid OrderHero webhook signature or secret." },
        { status: 401 }
      );
    }

    let payload: OrderHeroWebhookPayload;
    try {
      payload = JSON.parse(rawBody) as OrderHeroWebhookPayload;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    const { orderCode, referenceId, paymentStatus, paidAt } =
      extractOrderHeroWebhookFields(payload);

    if ((!orderCode && !referenceId) || !paymentStatus) {
      return NextResponse.json(
        {
          error:
            "Payload tidak lengkap. Wajib menyertakan order_id/order_code atau reference_id serta status pembayaran yang valid.",
        },
        { status: 400 }
      );
    }

    if (!isSupabaseServerConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        {
          received: true,
          warning: "Supabase service role belum dikonfigurasi; status tidak ditulis ke DB.",
          parsed: { orderCode, referenceId, paymentStatus },
        },
        { status: 200 }
      );
    }

    const supabaseAdmin = createAdminSupabaseClient();

    // Cari pesanan berdasarkan order_code atau payment_reference_id
    let orderQuery = supabaseAdmin
      .from("orders")
      .select("id, order_code, payment_status, order_status");

    if (orderCode) {
      orderQuery = orderQuery.eq("order_code", orderCode.trim().toUpperCase());
    } else if (referenceId) {
      orderQuery = orderQuery.eq("payment_reference_id", referenceId);
    }

    const { data: existingOrder, error: fetchError } = await orderQuery.maybeSingle();

    if (fetchError) {
      console.error("[OrderHero Webhook] Database lookup error:", fetchError);
      return NextResponse.json(
        { error: "Gagal mengambil data pesanan dari database." },
        { status: 500 }
      );
    }

    if (!existingOrder) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan.", orderCode, referenceId },
        { status: 404 }
      );
    }

    // Tentukan pembaruan order_status tanpa menimpa progres produksi yang sudah berjalan
    let nextOrderStatus: OrderStatus = existingOrder.order_status as OrderStatus;
    if (paymentStatus === "paid") {
      if (
        existingOrder.order_status === "pending_payment" ||
        existingOrder.order_status === "cancelled"
      ) {
        nextOrderStatus = "payment_received";
      }
    } else if (paymentStatus === "expired" || paymentStatus === "failed") {
      if (existingOrder.order_status === "pending_payment") {
        nextOrderStatus = "cancelled";
      }
    }

    const updateFields: Record<string, unknown> = {
      payment_status: paymentStatus,
      order_status: nextOrderStatus,
    };

    if (referenceId) {
      updateFields.payment_reference_id = referenceId;
    }

    if (paymentStatus === "paid") {
      updateFields.paid_at = paidAt || new Date().toISOString();
    }

    const { error: updateError } = await supabaseAdmin
      .from("orders")
      .update(updateFields)
      .eq("id", existingOrder.id);

    if (updateError) {
      console.error("[OrderHero Webhook] Update error:", updateError);
      return NextResponse.json(
        { error: "Gagal memperbarui status pesanan." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      received: true,
      order_code: existingOrder.order_code,
      payment_status: paymentStatus,
      order_status: nextOrderStatus,
    });
  } catch (error) {
    console.error("[OrderHero Webhook] Unexpected error:", error);
    return NextResponse.json(
      { error: "Internal server error while handling OrderHero webhook." },
      { status: 500 }
    );
  }
}
