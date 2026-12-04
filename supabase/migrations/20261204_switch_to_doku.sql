-- ============================================================================
-- MIGRATION: Ubah default payment_provider ke 'doku' pada public.orders
-- (Pesanan lama dengan payment_provider = 'midtrans' tetap tersimpan aman)
-- ============================================================================
ALTER TABLE public.orders
  ALTER COLUMN payment_provider SET DEFAULT 'doku';
