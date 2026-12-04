import { getDokuOrderStatus, isDokuConfigured } from "@/lib/doku";
import {
  createAdminSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { OrderStatus } from "@/types/database";

/**
 * Menyinkronkan status pembayaran order dengan DOKU Check Status API
 * apabila status di Supabase masih `pending_payment` dan saluran pembayarannya `doku`.
 * Sangat berguna untuk environment localhost maupun pengaman jika webhook DOKU terlambat.
 */
export async function syncOrderPaymentWithDoku(orderCode: string) {
  if (
    !isDokuConfigured() ||
    !isSupabaseServerConfigured() ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return null;
  }

  const cleanCode = orderCode.trim().toUpperCase();
  const supabaseAdmin = createAdminSupabaseClient();

  const { data: order, error } = await supabaseAdmin
    .from("orders")
    .select("id, order_code, payment_provider, payment_status, order_status")
    .eq("order_code", cleanCode)
    .maybeSingle();

  if (
    error ||
    !order ||
    order.payment_status !== "pending_payment" ||
    (order.payment_provider || "doku") !== "doku"
  ) {
    return null;
  }

  const dokuStatus = await getDokuOrderStatus(cleanCode);
  if (
    !dokuStatus ||
    !dokuStatus.paymentStatus ||
    dokuStatus.paymentStatus === "pending_payment"
  ) {
    return null;
  }

  let nextOrderStatus: OrderStatus = order.order_status as OrderStatus;
  if (dokuStatus.paymentStatus === "paid") {
    if (
      order.order_status === "pending_payment" ||
      order.order_status === "cancelled"
    ) {
      nextOrderStatus = "payment_received";
    }
  } else if (
    dokuStatus.paymentStatus === "expired" ||
    dokuStatus.paymentStatus === "failed"
  ) {
    if (order.order_status === "pending_payment") {
      nextOrderStatus = "cancelled";
    }
  }

  const updateFields: Record<string, unknown> = {
    payment_provider: "doku",
    payment_status: dokuStatus.paymentStatus,
    order_status: nextOrderStatus,
  };

  if (dokuStatus.referenceId) {
    updateFields.payment_reference_id = dokuStatus.referenceId;
  }

  if (dokuStatus.paymentStatus === "paid") {
    updateFields.paid_at = dokuStatus.paidAt || new Date().toISOString();
  }

  const { data: updatedOrder, error: updateError } = await supabaseAdmin
    .from("orders")
    .update(updateFields)
    .eq("id", order.id)
    .select("*, order_items(*)")
    .single();

  if (updateError) {
    console.error("[DOKU Sync] Failed to update order:", updateError);
    return null;
  }

  return updatedOrder;
}
