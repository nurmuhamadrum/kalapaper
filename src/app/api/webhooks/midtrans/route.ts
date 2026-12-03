import { NextRequest, NextResponse } from "next/server";
import {
  normalizeMidtransPaymentStatus,
  verifyMidtransWebhookSignature,
  type MidtransWebhookPayload,
} from "@/lib/midtrans";
import {
  createAdminSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { OrderStatus } from "@/types/database";

/**
 * POST /api/webhooks/midtrans
 * Menerima HTTP Notification dari Midtrans (settlement / capture / pending / expire / deny / cancel),
 * memverifikasi `signature_key` SHA-512 resmi Midtrans, lalu memperbarui `payment_status`
 * dan `order_status` di tabel `public.orders` Supabase secara otomatis.
 */
export async function POST(request: NextRequest) {
  try {
    let payload: MidtransWebhookPayload;
    try {
      payload = (await request.json()) as MidtransWebhookPayload;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const orderCode = payload.order_id?.trim().toUpperCase();
    const statusCode = payload.status_code ? String(payload.status_code) : "";
    const grossAmount = payload.gross_amount ? String(payload.gross_amount) : "";

    if (!orderCode || !statusCode || !grossAmount || !payload.transaction_status) {
      return NextResponse.json(
        {
          error:
            "Payload notifikasi Midtrans tidak lengkap (wajib order_id, status_code, gross_amount, transaction_status).",
        },
        { status: 400 }
      );
    }

    const isVerified = verifyMidtransWebhookSignature({
      orderId: orderCode,
      statusCode,
      grossAmount,
      signatureKey: payload.signature_key,
    });

    if (!isVerified) {
      return NextResponse.json(
        { error: "Invalid Midtrans webhook signature_key." },
        { status: 401 }
      );
    }

    const paymentStatus = normalizeMidtransPaymentStatus(
      payload.transaction_status,
      payload.fraud_status
    );

    if (!paymentStatus) {
      return NextResponse.json(
        {
          received: true,
          ignored: true,
          transaction_status: payload.transaction_status,
        },
        { status: 200 }
      );
    }

    if (!isSupabaseServerConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        {
          received: true,
          warning: "Supabase service role belum dikonfigurasi; status tidak ditulis ke DB.",
          parsed: { orderCode, paymentStatus },
        },
        { status: 200 }
      );
    }

    const supabaseAdmin = createAdminSupabaseClient();
    const { data: existingOrder, error: fetchError } = await supabaseAdmin
      .from("orders")
      .select("id, order_code, total_amount, payment_status, order_status")
      .eq("order_code", orderCode)
      .maybeSingle();

    if (fetchError) {
      console.error("[Midtrans Webhook] Database lookup error:", fetchError);
      return NextResponse.json(
        { error: "Gagal mengambil data pesanan dari database." },
        { status: 500 }
      );
    }

    if (!existingOrder) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan.", order_code: orderCode },
        { status: 404 }
      );
    }

    const reportedAmount = Math.round(Number(grossAmount));
    if (
      paymentStatus === "paid" &&
      (!Number.isFinite(reportedAmount) ||
        reportedAmount !== existingOrder.total_amount)
    ) {
      console.error("[Midtrans Webhook] Amount mismatch:", {
        orderCode,
        reportedAmount,
        expectedAmount: existingOrder.total_amount,
      });
      return NextResponse.json(
        { error: "Nominal pembayaran tidak sesuai dengan total pesanan." },
        { status: 400 }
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
      payment_provider: "midtrans",
      payment_status: paymentStatus,
      order_status: nextOrderStatus,
    };

    if (payload.transaction_id) {
      updateFields.payment_reference_id = payload.transaction_id;
    }

    if (paymentStatus === "paid") {
      updateFields.paid_at = payload.settlement_time || new Date().toISOString();
    }

    const { error: updateError } = await supabaseAdmin
      .from("orders")
      .update(updateFields)
      .eq("id", existingOrder.id);

    if (updateError) {
      console.error("[Midtrans Webhook] Update error:", updateError);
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
    console.error("[Midtrans Webhook] Unexpected error:", error);
    return NextResponse.json(
      { error: "Internal server error while handling Midtrans webhook." },
      { status: 500 }
    );
  }
}
