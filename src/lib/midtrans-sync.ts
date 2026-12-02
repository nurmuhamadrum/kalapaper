import { getMidtransTransactionStatus, isMidtransConfigured } from "@/lib/midtrans";
import {
  createAdminSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { OrderStatus } from "@/types/database";

/**
 * Menyinkronkan status pembayaran order dengan Midtrans Core Status API
 * apabila status di Supabase masih `pending_payment`.
 * Sangat berguna untuk environment localhost (yang tidak dapat menerima webhook)
 * maupun sebagai pengaman jika notifikasi webhook Midtrans terlambat.
 */
export async function syncOrderPaymentWithMidtrans(orderCode: string) {
  if (
    !isMidtransConfigured() ||
    !isSupabaseServerConfigured() ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return null;
  }

  const cleanCode = orderCode.trim().toUpperCase();
  const supabaseAdmin = createAdminSupabaseClient();

  const { data: order, error } = await supabaseAdmin
    .from("orders")
    .select("id, order_code, payment_status, order_status")
    .eq("order_code", cleanCode)
    .maybeSingle();

  if (error || !order || order.payment_status !== "pending_payment") {
    return null;
  }

  const mtStatus = await getMidtransTransactionStatus(cleanCode);
  if (!mtStatus || !mtStatus.paymentStatus || mtStatus.paymentStatus === "pending_payment") {
    return null;
  }

  let nextOrderStatus: OrderStatus = order.order_status as OrderStatus;
  if (mtStatus.paymentStatus === "paid") {
    if (
      order.order_status === "pending_payment" ||
      order.order_status === "cancelled"
    ) {
      nextOrderStatus = "payment_received";
    }
  } else if (mtStatus.paymentStatus === "expired" || mtStatus.paymentStatus === "failed") {
    if (order.order_status === "pending_payment") {
      nextOrderStatus = "cancelled";
    }
  }

  const updateFields: Record<string, unknown> = {
    payment_provider: "midtrans",
    payment_status: mtStatus.paymentStatus,
    order_status: nextOrderStatus,
  };

  if (mtStatus.transactionId) {
    updateFields.payment_reference_id = mtStatus.transactionId;
  }

  if (mtStatus.paymentStatus === "paid") {
    updateFields.paid_at = mtStatus.paidAt || new Date().toISOString();
  }

  const { data: updatedOrder, error: updateError } = await supabaseAdmin
    .from("orders")
    .update(updateFields)
    .eq("id", order.id)
    .select("*, order_items(*)")
    .single();

  if (updateError) {
    console.error("[Midtrans Sync] Failed to update order:", updateError);
    return null;
  }

  return updatedOrder;
}
