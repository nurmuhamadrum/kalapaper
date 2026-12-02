import { DEFAULT_PRODUCTS } from "@/lib/catalog";
import {
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { Product } from "@/types/database";

/**
 * Mengambil daftar produk aktif dari Supabase (urut `sort_order`),
 * dengan fallback ke `DEFAULT_PRODUCTS` jika Supabase belum terkonfigurasi.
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

    return data as Product[];
  } catch {
    return DEFAULT_PRODUCTS;
  }
}
