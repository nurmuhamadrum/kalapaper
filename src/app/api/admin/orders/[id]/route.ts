import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isAdminUser,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { OrderStatus, PaymentStatus } from "@/types/database";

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

/**
 * PATCH /api/admin/orders/[id]
 * Memperbarui status produksi, nomor resi, catatan admin, atau status pembayaran.
 * Wajib terautentikasi via Supabase Auth.
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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
        { error: "Sesi login habis atau akun tidak memiliki akses admin. Silakan masuk kembali." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();

    const updatePayload: Record<string, unknown> = {};

    if (body.order_status !== undefined) {
      if (!VALID_ORDER_STATUSES.includes(body.order_status)) {
        return NextResponse.json(
          { error: "Status pengerjaan tidak valid." },
          { status: 400 }
        );
      }
      updatePayload.order_status = body.order_status;
    }

    if (body.payment_status !== undefined) {
      if (!VALID_PAYMENT_STATUSES.includes(body.payment_status)) {
        return NextResponse.json(
          { error: "Status pembayaran tidak valid." },
          { status: 400 }
        );
      }
      updatePayload.payment_status = body.payment_status;
      if (body.payment_status === "paid") {
        updatePayload.paid_at = new Date().toISOString();
      }
    }

    if (body.tracking_number !== undefined) {
      updatePayload.tracking_number =
        typeof body.tracking_number === "string" && body.tracking_number.trim()
          ? body.tracking_number.trim()
          : null;
    }

    if (body.admin_notes !== undefined) {
      updatePayload.admin_notes =
        typeof body.admin_notes === "string" && body.admin_notes.trim()
          ? body.admin_notes.trim()
          : null;
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json(
        { error: "Tidak ada perubahan yang dikirim." },
        { status: 400 }
      );
    }

    const dbClient = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createAdminSupabaseClient()
      : supabase;

    const { data: updatedOrder, error: updateError } = await dbClient
      .from("orders")
      .update(updatePayload)
      .eq("id", id)
      .select("*, order_items(*)")
      .single();

    if (updateError) {
      console.error("[Admin Update Order] DB error:", updateError);
      return NextResponse.json(
        { error: "Gagal memperbarui pesanan. Silakan coba lagi." },
        { status: 500 }
      );
    }

    return NextResponse.json({ order: updatedOrder });
  } catch (error) {
    console.error("[Admin Update Order] Error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memperbarui pesanan." },
      { status: 500 }
    );
  }
}
