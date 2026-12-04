import { NextRequest, NextResponse } from "next/server";
import {
  normalizeDokuPaymentStatus,
  verifyDokuWebhookSignature,
  type DokuWebhookPayload,
} from "@/lib/doku";
import {
  createAdminSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { OrderStatus } from "@/types/database";

/**
 * POST /api/webhooks/doku
 * Menerima HTTP Notification dari DOKU Checkout, memverifikasi header `Signature`
 * (HMAC-SHA256 + SHA-256 Digest raw body) serta kesesuaian nominal `order.amount`,
 * lalu memperbarui `payment_status` & `order_status` di tabel `public.orders`.
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    if (!rawBody) {
      return NextResponse.json({ error: "Empty request body." }, { status: 400 });
    }

    const clientId = request.headers.get("client-id") ?? "";
    const requestId = request.headers.get("request-id") ?? "";
    const requestTimestamp = request.headers.get("request-timestamp") ?? "";
    const incomingSignature =
      request.headers.get("signature") ??
      request.headers.get("x-signature") ??
      "";
    const requestTarget = request.nextUrl.pathname || "/api/webhooks/doku";

    const isVerified = verifyDokuWebhookSignature({
      clientId,
      requestId,
      requestTimestamp,
      requestTarget,
      rawBody,
      incomingSignature,
    });

    if (!isVerified) {
      return NextResponse.json(
        { error: "Invalid DOKU webhook signature." },
        { status: 401 }
      );
    }

    let payload: DokuWebhookPayload;
    try {
      payload = JSON.parse(rawBody) as DokuWebhookPayload;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const orderCode = payload.order?.invoice_number?.trim().toUpperCase();
    const rawStatus = payload.transaction?.status?.trim();
    const reportedAmountRaw = payload.order?.amount;

    if (!orderCode || !rawStatus) {
      return NextResponse.json(
        { error: "Payload notifikasi DOKU tidak lengkap." },
        { status: 400 }
      );
    }

    const paymentStatus = normalizeDokuPaymentStatus(rawStatus);

    if (!isSupabaseServerConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        {
          received: true,
          warning: "Supabase service role belum dikonfigurasi.",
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
      console.error("[DOKU Webhook] Database lookup error:", fetchError);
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

    const reportedAmount = Math.round(Number(reportedAmountRaw));
    if (
      paymentStatus === "paid" &&
      reportedAmountRaw !== undefined &&
      (!Number.isFinite(reportedAmount) ||
        reportedAmount !== existingOrder.total_amount)
    ) {
      console.error("[DOKU Webhook] Amount mismatch:", {
        orderCode,
        reportedAmount,
        expectedAmount: existingOrder.total_amount,
      });
      return NextResponse.json(
        { error: "Nominal pembayaran tidak sesuai dengan total pesanan." },
        { status: 400 }
      );
    }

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
      payment_provider: "doku",
      payment_status: paymentStatus,
      order_status: nextOrderStatus,
    };

    if (payload.transaction?.original_request_id) {
      updateFields.payment_reference_id = payload.transaction.original_request_id;
    }

    if (paymentStatus === "paid") {
      updateFields.paid_at = payload.transaction?.date || new Date().toISOString();
    }

    const { error: updateError } = await supabaseAdmin
      .from("orders")
      .update(updateFields)
      .eq("id", existingOrder.id);

    if (updateError) {
      console.error("[DOKU Webhook] Update error:", updateError);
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
    console.error("[DOKU Webhook] Unexpected error:", error);
    return NextResponse.json(
      { error: "Internal server error while handling DOKU webhook." },
      { status: 500 }
    );
  }
}
