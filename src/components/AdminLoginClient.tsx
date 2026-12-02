"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Loader2, Lock } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export function AdminLoginClient() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const supabaseConfigured = isSupabaseConfigured();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!supabaseConfigured) {
      setErrorMsg(
        "Supabase belum dikonfigurasi. Lengkapi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY pada file .env.local terlebih dahulu."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg(
          error.message === "Invalid login credentials"
            ? "Email atau kata sandi salah. Periksa kembali akun admin Anda di Supabase Auth."
            : error.message
        );
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal masuk ke dashboard admin."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link href="/" className="inline-block">
            <BrandLogo variant="stacked" size="md" showSubtext />
          </Link>
        </div>

        <div className="paper-card p-7 sm:p-8 space-y-6">
          <div className="space-y-1 text-center border-b border-dashed border-pine/30 pb-4">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.2em] font-bold text-pine">
              <Lock className="w-3.5 h-3.5 text-turmeric" />
              Supabase Auth
            </span>
            <h1 className="font-serif text-2xl font-bold text-pine">
              Masuk Admin Bengkel
            </h1>
            <p className="text-xs text-muted">
              Kelola pesanan masuk, status pembayaran OrderHero, dan unduhan foto pelanggan.
            </p>
          </div>

          {!supabaseConfigured && (
            <div className="bg-turmeric/20 border border-pine/40 p-4 text-xs text-charcoal space-y-1.5 leading-relaxed">
              <p className="font-bold text-pine">Konfigurasi Supabase Diperlukan</p>
              <p>
                Salin <code className="font-mono bg-ivory px-1">.env.example</code> menjadi{" "}
                <code className="font-mono bg-ivory px-1">.env.local</code>, jalankan{" "}
                <code className="font-mono bg-ivory px-1">supabase/schema.sql</code>, lalu buat
                user admin pada menu <strong>Authentication &gt; Users</strong> di Supabase
                Dashboard.
              </p>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 bg-red-50 border border-red-400 text-red-900 p-3 text-xs leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="adminEmail"
                className="block text-xs font-bold uppercase tracking-wider text-pine mb-1.5"
              >
                Email Admin
              </label>
              <input
                id="adminEmail"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@kalapaper.id"
                className="w-full px-4 py-3 bg-ivory border-[1.5px] border-pine/50 focus:border-pine focus:outline-none text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="adminPassword"
                className="block text-xs font-bold uppercase tracking-wider text-pine mb-1.5"
              >
                Kata Sandi
              </label>
              <input
                id="adminPassword"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 bg-ivory border-[1.5px] border-pine/50 focus:border-pine focus:outline-none text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="editorial-btn-primary w-full py-3.5 text-sm inline-flex items-center justify-center gap-2 rounded-sm disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Memverifikasi...
                </>
              ) : (
                "Masuk ke Dashboard"
              )}
            </button>
          </form>
        </div>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-pine hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Toko Kalapaper
          </Link>
        </div>
      </div>
    </div>
  );
}
