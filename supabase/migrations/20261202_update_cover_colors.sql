-- ============================================================================
-- MIGRATION: Update pilihan warna cover (cover_color) pada public.order_items
-- Menyesuaikan ketersediaan kertas Concorde / Linen 220 gsm:
--   kuning, biru, hijau, merah_muda
-- Jalankan file ini satu kali di Supabase Dashboard -> SQL Editor.
-- ============================================================================

BEGIN;

-- 1. Lepas constraint lama jika masih ada
ALTER TABLE public.order_items
  DROP CONSTRAINT IF EXISTS order_items_cover_color_check;

-- 2. Petakan nilai warna lama (bila ada data pesanan uji coba sebelumnya)
UPDATE public.order_items
SET cover_color = 'kuning'
WHERE cover_color IN ('kuning_kunyit', 'putih_gading');

UPDATE public.order_items
SET cover_color = 'hijau'
WHERE cover_color = 'hijau_pinus';

UPDATE public.order_items
SET cover_color = 'biru'
WHERE cover_color = 'hitam_arang';

-- 3. Tambahkan constraint baru untuk 4 warna cover aktif
ALTER TABLE public.order_items
  ADD CONSTRAINT order_items_cover_color_check
  CHECK (cover_color IN ('kuning', 'biru', 'hijau', 'merah_muda'));

COMMIT;
