import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import { syncOrderPaymentWithDoku } from "@/lib/doku-sync";
import { normalizeBindingType } from "@/lib/catalog";
import type { HardwareColorId, OrderTrackingPayload } from "@/types/database";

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
          "Layanan pelacakan sedang dalam pemeliharaan sementara. Silakan coba beberapa saat lagi.",
        demo_hint: true,
      },
      { status: 503 }
    );
  }

  try {
    // Sinkronkan status dengan DOKU Check Status API bila pesanan masih pending_payment
    await syncOrderPaymentWithDoku(rawCode);

    // Prioritaskan fungsi RPC get_order_tracking (SECURITY DEFINER)
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.rpc("get_order_tracking", {
      p_order_code: rawCode,
    });

    if (!error && data) {
      const payload = data as OrderTrackingPayload;
      if (
        payload.items.length > 0 &&
        payload.items.some(
          (it) =>
            it.print_color_mode === undefined ||
            it.cover_image_style === undefined ||
            it.binding_type === undefined
        ) &&
        process.env.SUPABASE_SERVICE_ROLE_KEY
      ) {
        const adminClient = createAdminSupabaseClient();
        const { data: orderMeta } = await adminClient
          .from("orders")
          .select("id")
          .eq("order_code", rawCode)
          .maybeSingle();

        if (orderMeta?.id) {
          let { data: itemModes, error: modeErr } = await adminClient
            .from("order_items")
            .select("print_color_mode, cover_image_style, binding_type, hardware_color")
            .eq("order_id", orderMeta.id)
            .order("created_at", { ascending: true });

          if (
            modeErr &&
            (modeErr.code === "42703" ||
              /binding_type|hardware_color/i.test(modeErr.message))
          ) {
            const retry = await adminClient
              .from("order_items")
              .select("print_color_mode, cover_image_style")
              .eq("order_id", orderMeta.id)
              .order("created_at", { ascending: true });
            itemModes = retry.data as typeof itemModes;
            modeErr = retry.error;
          }

          if (!modeErr && itemModes) {
            payload.items = payload.items.map((it, idx) => {
              const row = itemModes?.[idx] as
                | {
                    print_color_mode?: string;
                    cover_image_style?: string;
                    binding_type?: string;
                    hardware_color?: string | null;
                  }
                | undefined;
              const rawHw = row?.hardware_color;
              const hw: HardwareColorId | null =
                rawHw === "brass" || rawHw === "silver" || rawHw === "matte_black"
                  ? rawHw
                  : null;
              return {
                ...it,
                binding_type: it.binding_type ?? normalizeBindingType(row?.binding_type),
                hardware_color: it.hardware_color ?? hw,
                print_color_mode:
                  row?.print_color_mode === "bw" ? "bw" : "color",
                cover_image_style:
                  row?.cover_image_style === "full" ||
                  row?.cover_image_style === "framed"
                    ? row.cover_image_style
                    : "none",
              };
            });
          }
        }
      }
      return NextResponse.json({ order: payload });
    }

    // Fallback dengan service role jika RPC belum dibuat namun tabel orders sudah ada
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const adminClient = createAdminSupabaseClient();
      const baseSelect = `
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
            binding_type,
            hardware_color,
            cover_color,
            cover_image_style,
            layout_theme,
            print_color_mode,
            cover_title,
            quantity,
            photo_urls,
            photo_source
          )
        `;

      const fallbackSelectWithoutColor = `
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
        `;

      let { data: orderRow, error: orderErr } = await adminClient
        .from("orders")
        .select(baseSelect)
        .eq("order_code", rawCode)
        .maybeSingle();

      if (
        orderErr &&
        (orderErr.code === "42703" ||
          /binding_type|hardware_color|print_color_mode|cover_image_style/i.test(
            orderErr.message
          ))
      ) {
        const retry = await adminClient
          .from("orders")
          .select(fallbackSelectWithoutColor)
          .eq("order_code", rawCode)
          .maybeSingle();
        orderRow = retry.data as typeof orderRow;
        orderErr = retry.error;
      }

      if (orderErr) {
        console.error("[Track API] Order lookup error:", orderErr);
        return NextResponse.json(
          { error: "Gagal memuat status pesanan saat ini. Silakan coba beberapa saat lagi." },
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
        items: (orderRow.order_items || []).map((item) => {
          const ext = item as typeof item & {
            binding_type?: string;
            hardware_color?: string | null;
          };
          const rawHw = ext.hardware_color;
          const hardwareColor: HardwareColorId | null =
            rawHw === "brass" || rawHw === "silver" || rawHw === "matte_black"
              ? rawHw
              : null;
          return {
            product_name: item.product_name,
            size: item.size,
            page_count: item.page_count,
            binding_type: normalizeBindingType(ext.binding_type),
            hardware_color: hardwareColor,
            cover_color: item.cover_color,
            cover_image_style:
              item.cover_image_style === "full" || item.cover_image_style === "framed"
                ? item.cover_image_style
                : "none",
            layout_theme: item.layout_theme,
            print_color_mode: item.print_color_mode === "bw" ? "bw" : "color",
            cover_title: item.cover_title,
            quantity: item.quantity,
            photo_count: Array.isArray(item.photo_urls) ? item.photo_urls.length : 0,
            photo_source: item.photo_source,
          };
        }),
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
      { error: "Gagal memuat status pesanan saat ini. Silakan coba beberapa saat lagi." },
      { status: 500 }
    );
  }
}
