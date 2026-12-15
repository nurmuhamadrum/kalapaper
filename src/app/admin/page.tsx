import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isAdminUser,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { AnalyticsEventRow, Order, Product } from "@/types/database";

export const metadata: Metadata = {
  title: "Admin Dashboard Bengkel",
  description:
    "Dashboard admin Kalapaper untuk memantau pesanan, pembayaran DOKU, unduhan foto, dan status produksi.",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  if (!isSupabaseServerConfigured()) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="max-w-xl w-full paper-card p-8 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-primary text-on-primary border border-ink rounded-full flex items-center justify-center">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted">
                  Supabase Auth Required
                </p>
                <h1 className="font-serif text-2xl font-bold text-pine">
                  Admin Dashboard Belum Terhubung
                </h1>
              </div>
            </div>

            <p className="text-sm text-charcoal/85 leading-relaxed">
              Dashboard admin dilindungi oleh <strong>Supabase Auth</strong>. Untuk mengaktifkan
              login admin, daftar pesanan live, dan unduhan foto pelanggan:
            </p>

            <ol className="list-decimal list-inside space-y-2 text-xs text-charcoal bg-ivory border border-pine/25 p-4 leading-relaxed">
              <li>
                Salin <code className="font-mono font-bold">.env.example</code> menjadi{" "}
                <code className="font-mono font-bold">.env.local</code> dan isi kredensial
                Supabase &amp; DOKU.
              </li>
              <li>
                Jalankan seluruh query di{" "}
                <code className="font-mono font-bold">supabase/schema.sql</code> melalui SQL
                Editor Supabase.
              </li>
              <li>
                Buat akun admin di <strong>Supabase Dashboard &gt; Authentication &gt; Users</strong>.
              </li>
            </ol>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/admin/login"
                className="editorial-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs rounded-sm"
              >
                Buka Halaman Login Admin
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/"
                className="editorial-btn-secondary inline-flex items-center gap-2 px-5 py-2.5 text-xs rounded-sm"
              >
                Kembali ke Beranda
              </Link>
            </div>
          </div>
        </main>
        <Footer />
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

  const dbClient = process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createAdminSupabaseClient()
    : supabase;

  const twelveMonthsAgo = new Date();
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

  const [
    resolvedSearch,
    { data: ordersData },
    { data: productsData },
    { data: analyticsData, error: analyticsError },
  ] = await Promise.all([
    searchParams,
    dbClient
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false }),
    dbClient
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true }),
    dbClient
      .from("analytics_events")
      .select("event_type, path, source, visitor_id, created_at")
      .gte("created_at", twelveMonthsAgo.toISOString())
      .order("created_at", { ascending: false })
      .limit(20000),
  ]);

  const analyticsTableReady = !analyticsError;

  return (
    <AdminDashboardClient
      initialOrders={(ordersData as Order[]) ?? []}
      initialProducts={(productsData as Product[]) ?? []}
      initialAnalyticsEvents={
        analyticsTableReady
          ? ((analyticsData as AnalyticsEventRow[]) ?? [])
          : []
      }
      analyticsTableReady={analyticsTableReady}
      adminEmail={user.email ?? "admin@kalapaper.id"}
      initialSelectedOrderId={resolvedSearch.order ?? null}
    />
  );
}
