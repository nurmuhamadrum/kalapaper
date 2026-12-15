import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { AdminPrintStudioClient } from "@/components/studio/AdminPrintStudioClient";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isAdminUser,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { Order } from "@/types/database";

export const metadata: Metadata = {
  title: "Studio Layout & Cetak Bengkel",
  description:
    "Ruang kerja produksi Kalapaper untuk auto-layout, edit cover, imposisi jilid saddle-stitch, dan cetak cover & halaman zine.",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default async function AdminPrintStudioPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ item?: string }>;
}) {
  if (!isSupabaseServerConfigured()) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center p-6">
        <div className="max-w-lg w-full paper-card p-8 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary text-on-primary border border-ink rounded-full flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold text-pine">
                Supabase Belum Terhubung
              </h1>
              <p className="text-xs text-muted">
                Konfigurasi Supabase Auth diperlukan untuk mengakses Studio Bengkel.
              </p>
            </div>
          </div>
          <Link
            href="/admin"
            className="editorial-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs rounded-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Admin Bengkel
          </Link>
        </div>
      </div>
    );
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminUser(user)) {
    redirect("/admin/login");
  }

  const [{ orderId }, resolvedSearch] = await Promise.all([params, searchParams]);

  const dbClient = process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createAdminSupabaseClient()
    : supabase;

  const { data: orderData, error: orderError } = await dbClient
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", orderId)
    .single();

  if (orderError || !orderData) {
    notFound();
  }

  const order = orderData as Order;
  const items = order.order_items ?? [];
  if (items.length === 0) {
    notFound();
  }

  const activeItem =
    items.find((it) => it.id === resolvedSearch.item) ?? items[0];

  return (
    <AdminPrintStudioClient
      order={order}
      items={items}
      initialItem={activeItem}
      adminEmail={user.email ?? "admin@kalapaper.id"}
    />
  );
}
