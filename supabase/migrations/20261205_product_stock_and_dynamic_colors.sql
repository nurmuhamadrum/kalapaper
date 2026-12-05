-- ============================================================================
-- Migrasi: Kondisi Stok Habis (`is_out_of_stock`) & Warna Dinamis (`available_colors`)
-- pada tabel `public.products` + longgarkan constraint `cover_color` di `order_items`
-- ============================================================================

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_out_of_stock BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS available_colors JSONB DEFAULT NULL;

-- Izinkan ID warna dinamis apa pun (bukan hanya 4 warna bawaan) pada public.order_items
ALTER TABLE public.order_items
  DROP CONSTRAINT IF EXISTS order_items_cover_color_check;

ALTER TABLE public.order_items
  ADD CONSTRAINT order_items_cover_color_check
  CHECK (length(trim(cover_color)) > 0);
