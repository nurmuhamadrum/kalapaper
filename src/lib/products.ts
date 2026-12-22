import { DEFAULT_PRODUCTS, normalizeBindingType } from "@/lib/catalog";
import {
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { Product } from "@/types/database";

const BINDER_AND_REFILL_SLUGS = DEFAULT_PRODUCTS.filter(
  (p) => normalizeBindingType(p.binding_type) !== "saddle_stitch"
).map((p) => p.slug);

/**
 * Mengambil daftar produk aktif dari Supabase (urut `sort_order`),
 * dengan fallback ke `DEFAULT_PRODUCTS` jika Supabase belum terkonfigurasi.
 * Jika database sudah terhubung namun seed Seri Binder & Refill Pack belum
 * pernah dijalankan, varian default Binder & Refill digabungkan sementara
 * agar katalog dan form pemesanan tetap dapat langsung digunakan.
 */
export async function getActiveProducts(): Promise<Product[]> {
  if (!isSupabaseServerConfigured()) {
    return DEFAULT_PRODUCTS;
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error || !data || data.length === 0) {
      return DEFAULT_PRODUCTS;
    }

    const dbProducts = data as Product[];
    const hasBinderOrRefillActive = dbProducts.some(
      (p) => normalizeBindingType(p.binding_type) !== "saddle_stitch"
    );

    if (hasBinderOrRefillActive) {
      return dbProducts;
    }

    // Cek apakah produk binder/refill memang belum ada sama sekali di tabel
    // (belum menjalankan migrasi seed) vs sengaja dinonaktifkan admin.
    const { count } = await supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .in("slug", BINDER_AND_REFILL_SLUGS);

    if ((count ?? 0) === 0) {
      const fallbackBinders = DEFAULT_PRODUCTS.filter(
        (p) => normalizeBindingType(p.binding_type) !== "saddle_stitch"
      );
      return [...dbProducts, ...fallbackBinders].sort(
        (a, b) => a.sort_order - b.sort_order
      );
    }

    return dbProducts;
  } catch {
    return DEFAULT_PRODUCTS;
  }
}
