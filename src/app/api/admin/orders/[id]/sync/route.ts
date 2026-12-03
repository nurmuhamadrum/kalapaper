import { NextRequest, NextResponse } from "next/server";
import { syncOrderPaymentWithMidtrans } from "@/lib/midtrans-sync";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isAdminUser,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

/**
 * POST /api/admin/orders/[id]/sync
 * Menarik status pembayaran terbaru langsung dari Midtrans Core Status API
 * untuk pesanan tertentu dan memperbarui database bila sudah terbayar/kedaluwarsa.
 */
export async function POST(
  _request: NextRequest,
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
    const dbClient = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createAdminSupabaseClient()
      : supabase;

    const { data: order, error: fetchError } = await dbClient
      .from("orders")
      .select("*, order_items(*)")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !order) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    const updatedOrder = await syncOrderPaymentWithMidtrans(order.order_code);

    return NextResponse.json({
      synced: Boolean(updatedOrder),
      order: updatedOrder ?? order,
    });
  } catch (error) {
    console.error("[Admin Sync Midtrans] Error:", error);
    return NextResponse.json(
      { error: "Gagal menyinkronkan status dengan Midtrans." },
      { status: 500 }
    );
  }
}
