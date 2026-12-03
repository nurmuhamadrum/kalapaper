import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export function isSupabaseServerConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project-ref")
  );
}

/**
 * Memeriksa apakah user Supabase Auth termasuk daftar admin yang diizinkan.
 * Jika env `ADMIN_EMAILS` diset (dipisahkan koma), hanya email tersebut yang dianggap admin.
 * Jika `ADMIN_EMAILS` belum diset, semua user terautentikasi dianggap admin (kompatibel mundur).
 */
export function isAdminUser(
  user: { email?: string | null } | null | undefined
): boolean {
  if (!user) return false;
  const raw = process.env.ADMIN_EMAILS?.trim();
  if (!raw) return true;

  const allowed = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (allowed.length === 0) return true;
  return Boolean(user.email && allowed.includes(user.email.trim().toLowerCase()));
}

/**
 * Supabase client untuk Server Components & Server Actions menggunakan @supabase/ssr.
 * Membaca & memperbarui cookie sesi Auth secara aman.
 */
export async function createServerSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY wajib diisi."
    );
  }

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Aman diabaikan saat dipanggil dari Server Component murni (read-only cookie store)
        }
      },
    },
  });
}

/**
 * Supabase Admin Client (Service Role) khusus untuk operasi backend terpercaya:
 * - Pembuatan pesanan & order_items di /api/checkout/midtrans
 * - Pembaruan status pembayaran dari webhook /api/webhooks/midtrans
 * - Signed URL download foto di dashboard admin
 */
export function createAdminSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi untuk operasi server."
    );
  }

  return createSupabaseClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
