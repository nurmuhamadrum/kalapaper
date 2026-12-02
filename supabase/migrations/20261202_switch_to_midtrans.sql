-- ============================================================================
-- MIGRATION: Ubah default payment_provider ke 'midtrans' pada public.orders
-- Jalankan satu kali di Supabase Dashboard -> SQL Editor.
-- ============================================================================

ALTER TABLE public.orders
  ALTER COLUMN payment_provider SET DEFAULT 'midtrans';
