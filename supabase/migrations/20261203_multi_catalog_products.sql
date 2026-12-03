-- Persiapan arsitektur Multi-Katalog & Multi-Produk Kalapaper
-- Menambahkan kategori, tipe kustomisasi produk, label dimensi, dan foto katalog kustom
-- serta melonggarkan batasan ukuran & jumlah halaman agar dapat menampung produk non-zine.

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'photo_zine',
  ADD COLUMN IF NOT EXISTS product_kind TEXT NOT NULL DEFAULT 'custom_photo_zine'
    CHECK (product_kind IN ('custom_photo_zine', 'custom_cover_only', 'standard_goods')),
  ADD COLUMN IF NOT EXISTS dimensions_label TEXT,
  ADD COLUMN IF NOT EXISTS image_url TEXT;

COMMENT ON COLUMN public.products.category IS
  'Kategori katalog produk, mis: photo_zine, notebook, stationery, art_print, gift_set.';
COMMENT ON COLUMN public.products.product_kind IS
  'Jenis alur pemesanan: custom_photo_zine (upload foto + layout), custom_cover_only (judul/catatan saja), standard_goods (produk fisik siap kirim).';
COMMENT ON COLUMN public.products.dimensions_label IS
  'Label dimensi fisik produk untuk tampilan katalog (mis: 10,5 × 14,8 cm).';
COMMENT ON COLUMN public.products.image_url IS
  'URL foto utama katalog opsional untuk produk di luar template foto zine.';

-- Longgarkan CHECK constraint ukuran & jumlah halaman agar mendukung produk di luar A6/A5 24/32 hal
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_size_check;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_page_count_check;
ALTER TABLE public.products
  ADD CONSTRAINT products_page_count_non_negative CHECK (page_count >= 0);

ALTER TABLE public.order_items DROP CONSTRAINT IF EXISTS order_items_size_check;
ALTER TABLE public.order_items DROP CONSTRAINT IF EXISTS order_items_page_count_check;
ALTER TABLE public.order_items
  ADD CONSTRAINT order_items_page_count_non_negative CHECK (page_count >= 0);
ALTER TABLE public.order_items
  ALTER COLUMN cover_title SET DEFAULT '';
