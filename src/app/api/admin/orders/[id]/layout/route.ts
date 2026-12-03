import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isAdminUser,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { ZineLayoutConfig } from "@/types/database";

/**
 * PATCH /api/admin/orders/[id]/layout
 * Menyimpan draft konfigurasi layout Studio Cetak Admin ke kolom order_items.layout_config.
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi." },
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
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: orderId } = await context.params;
    const body = (await request.json()) as {
      orderItemId?: string;
      layoutConfig?: ZineLayoutConfig;
    };

    if (!body.orderItemId || !body.layoutConfig) {
      return NextResponse.json(
        { error: "orderItemId dan layoutConfig wajib dikirim." },
        { status: 400 }
      );
    }

    const dbClient = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createAdminSupabaseClient()
      : supabase;

    const payloadWithTimestamp: ZineLayoutConfig = {
      ...body.layoutConfig,
      updatedAt: new Date().toISOString(),
    };

    const { data: updatedItem, error: updateError } = await dbClient
      .from("order_items")
      .update({ layout_config: payloadWithTimestamp })
      .eq("id", body.orderItemId)
      .eq("order_id", orderId)
      .select("*")
      .single();

    if (updateError) {
      const missingColumn =
        updateError.code === "42703" ||
        updateError.message.toLowerCase().includes("layout_config");

      if (missingColumn) {
        return NextResponse.json({
          savedToDb: false,
          migrationRequired: true,
          message:
            "Kolom layout_config belum ada di database. Draft tetap tersimpan di browser — jalankan migrasi SQL 20261203_add_layout_config.sql agar tersinkron ke Supabase.",
        });
      }

      return NextResponse.json(
        {
          error: "Gagal menyimpan draft layout ke database.",
          detail: updateError.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      savedToDb: true,
      orderItem: updatedItem,
    });
  } catch (error) {
    console.error("[Admin Save Layout] Error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan draft layout." },
      { status: 500 }
    );
  }
}
