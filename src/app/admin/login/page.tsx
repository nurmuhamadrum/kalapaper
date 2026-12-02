import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginClient } from "@/components/AdminLoginClient";
import {
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Login Admin Bengkel",
  description: "Halaman autentikasi admin Kalapaper menggunakan Supabase Auth.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLoginPage() {
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        redirect("/admin");
      }
    } catch {
      // Lanjutkan render halaman login
    }
  }

  return <AdminLoginClient />;
}
