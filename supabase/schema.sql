-- ============================================================================
-- KALAPAPER — Supabase PostgreSQL Schema, RLS Policies & Storage Bucket
-- Custom Photo Zine & Pocket Photobook (Saddle-Stitched) + DOKU Checkout Payment
-- ============================================================================

-- Aktifkan ekstensi UUID jika belum aktif
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. TABEL PRODUCTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'photo_zine',
  product_kind TEXT NOT NULL DEFAULT 'custom_photo_zine'
    CHECK (product_kind IN ('custom_photo_zine', 'custom_cover_only', 'standard_goods')),
  size TEXT NOT NULL,
  dimensions_label TEXT,
  page_count INTEGER NOT NULL CHECK (page_count >= 0),
  photo_slot_count TEXT NOT NULL,
  cover_paper TEXT NOT NULL DEFAULT 'Concorde / Linen 220 gsm',
  inner_paper TEXT NOT NULL DEFAULT 'Matte Double Side Photo Paper 120 gsm',
  binding_type TEXT NOT NULL DEFAULT 'Jahit Benang Manual (Saddle-Stitched)',
  image_url TEXT,
  price_idr INTEGER NOT NULL CHECK (price_idr > 0),
  badge TEXT,
  description TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_out_of_stock BOOLEAN NOT NULL DEFAULT false,
  available_colors JSONB DEFAULT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. SEQUENCE & GENERATOR KODE PESANAN UNIK (Contoh: KLP-2026001)
-- ============================================================================
CREATE SEQUENCE IF NOT EXISTS public.order_code_seq START 1;

CREATE OR REPLACE FUNCTION public.generate_order_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  v_year TEXT := TO_CHAR(NOW() AT TIME ZONE 'Asia/Jakarta', 'YYYY');
  v_seq BIGINT := NEXTVAL('public.order_code_seq');
BEGIN
  RETURN 'KLP-' || v_year || LPAD(v_seq::TEXT, 3, '0');
END;
$$;

-- ============================================================================
-- 3. TABEL ORDERS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT NOT NULL UNIQUE DEFAULT public.generate_order_code(),
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_whatsapp TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  total_amount INTEGER NOT NULL CHECK (total_amount > 0),

  -- Integrasi Pembayaran DOKU Checkout (atau saluran marketplace/manual)
  payment_provider TEXT NOT NULL DEFAULT 'doku',
  payment_reference_id TEXT,
  payment_url TEXT,
  payment_status TEXT NOT NULL DEFAULT 'pending_payment'
    CHECK (payment_status IN ('pending_payment', 'paid', 'expired', 'failed')),

  -- Status Produksi Bengkel Kalapaper
  order_status TEXT NOT NULL DEFAULT 'pending_payment'
    CHECK (order_status IN (
      'pending_payment',
      'payment_received',
      'layout_design',
      'printing_stitching',
      'shipped',
      'completed',
      'cancelled'
    )),

  tracking_number TEXT,
  admin_notes TEXT,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_order_code ON public.orders (order_code);
CREATE INDEX IF NOT EXISTS idx_orders_payment_reference_id ON public.orders (payment_reference_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders (created_at DESC);

-- ============================================================================
-- 4. TABEL ORDER_ITEMS (Detail Customisasi Photo Zine)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  size TEXT NOT NULL,
  page_count INTEGER NOT NULL CHECK (page_count >= 0),
  cover_color TEXT NOT NULL CHECK (
    length(trim(cover_color)) > 0
  ),
  cover_image_style TEXT NOT NULL DEFAULT 'none' CHECK (
    cover_image_style IN ('none', 'framed', 'full')
  ),
  layout_theme TEXT NOT NULL CHECK (
    layout_theme IN ('minimalist_editorial', 'photo_walk', 'couple_anniversary', 'film_strip')
  ),
  print_color_mode TEXT NOT NULL DEFAULT 'color' CHECK (
    print_color_mode IN ('color', 'bw')
  ),
  cover_title TEXT NOT NULL,
  colophon_text TEXT,
  photo_source TEXT NOT NULL DEFAULT 'upload' CHECK (photo_source IN ('upload', 'gdrive')),
  photo_urls TEXT[] NOT NULL DEFAULT '{}',
  gdrive_link TEXT,
  customer_notes TEXT,
  layout_config JSONB DEFAULT NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price INTEGER NOT NULL CHECK (unit_price > 0),
  subtotal INTEGER NOT NULL CHECK (subtotal > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items (order_id);

-- ============================================================================
-- 5. TRIGGER UPDATED_AT OTOMATIS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- PRODUCTS: Publik dapat melihat produk aktif; Admin terautentikasi punya akses penuh
DROP POLICY IF EXISTS "Public can view active products" ON public.products;
CREATE POLICY "Public can view active products"
  ON public.products
  FOR SELECT
  USING (is_active = true);

DROP POLICY IF EXISTS "Admins can manage products" ON public.products;
CREATE POLICY "Admins can manage products"
  ON public.products
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ORDERS: Admin terautentikasi dapat melihat & mengelola semua pesanan.
-- Catatan: Pembuatan order & webhook dilakukan lewat API Route server (service_role),
-- sedangkan pelacakan pelanggan publik memakai fungsi RPC get_order_tracking agar
-- alamat/email/WhatsApp pelanggan tidak terekspos ke publik.
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;
CREATE POLICY "Admins can view all orders"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can update orders" ON public.orders;
CREATE POLICY "Admins can update orders"
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can insert orders" ON public.orders;
CREATE POLICY "Admins can insert orders"
  ON public.orders
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- ORDER_ITEMS: Admin terautentikasi dapat melihat & mengelola semua item pesanan
DROP POLICY IF EXISTS "Admins can view all order_items" ON public.order_items;
CREATE POLICY "Admins can view all order_items"
  ON public.order_items
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can update order_items" ON public.order_items;
CREATE POLICY "Admins can update order_items"
  ON public.order_items
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can insert order_items" ON public.order_items;
CREATE POLICY "Admins can insert order_items"
  ON public.order_items
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- ============================================================================
-- 7. FUNGSI RPC PELACAKAN PESANAN PUBLIK (AMAN TANPA MENGEKSPOS DATA PRIBADI)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_order_tracking(p_order_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'order_code', o.order_code,
    'customer_name', o.customer_name,
    'total_amount', o.total_amount,
    'payment_provider', o.payment_provider,
    'payment_status', o.payment_status,
    'payment_url', CASE WHEN o.payment_status = 'pending_payment' THEN o.payment_url ELSE NULL END,
    'order_status', o.order_status,
    'tracking_number', o.tracking_number,
    'paid_at', o.paid_at,
    'created_at', o.created_at,
    'updated_at', o.updated_at,
    'items', COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'product_name', oi.product_name,
            'size', oi.size,
            'page_count', oi.page_count,
            'cover_color', oi.cover_color,
            'cover_image_style', COALESCE(oi.cover_image_style, 'none'),
            'layout_theme', oi.layout_theme,
            'print_color_mode', COALESCE(oi.print_color_mode, 'color'),
            'cover_title', oi.cover_title,
            'quantity', oi.quantity,
            'photo_count', COALESCE(array_length(oi.photo_urls, 1), 0),
            'photo_source', oi.photo_source
          )
        )
        FROM public.order_items oi
        WHERE oi.order_id = o.id
      ),
      '[]'::jsonb
    )
  )
  INTO v_result
  FROM public.orders o
  WHERE UPPER(o.order_code) = UPPER(TRIM(p_order_code))
  LIMIT 1;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_order_tracking(TEXT) TO anon, authenticated;

-- ============================================================================
-- 8. SUPABASE STORAGE BUCKET: customer-photos
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'customer-photos',
  'customer-photos',
  false,
  52428800, -- Maks 50 MB (untuk arsip ZIP; foto satuan dibatasi 10 MB di aplikasi)
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
    'application/zip',
    'application/x-zip-compressed'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Policy Storage: Pelanggan (anon/authenticated) boleh mengunggah foto ke folder orders/
DROP POLICY IF EXISTS "Customers can upload photos to customer-photos" ON storage.objects;
CREATE POLICY "Customers can upload photos to customer-photos"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    bucket_id = 'customer-photos'
    AND (storage.foldername(name))[1] = 'orders'
  );

-- Policy Storage: Hanya Admin terautentikasi yang dapat melihat/mengunduh foto pelanggan
DROP POLICY IF EXISTS "Admins can read customer photos" ON storage.objects;
CREATE POLICY "Admins can read customer photos"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'customer-photos');

DROP POLICY IF EXISTS "Admins can delete customer photos" ON storage.objects;
CREATE POLICY "Admins can delete customer photos"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'customer-photos');

-- ============================================================================
-- 9. SEED DATA KATALOG PRODUK KALAPAPER
-- ============================================================================
INSERT INTO public.products (
  slug,
  name,
  size,
  page_count,
  photo_slot_count,
  cover_paper,
  inner_paper,
  binding_type,
  price_idr,
  badge,
  description,
  is_active,
  sort_order
)
VALUES
  (
    'a6-pocket-zine-24',
    'A6 Pocket Zine 24 Hal',
    'A6',
    24,
    '20–24 Foto',
    'Concorde / Linen 220 gsm',
    'Matte Double Side 120 gsm',
    'Jahit Benang Manual (Saddle-Stitched)',
    89000,
    'Favorit Pemula',
    'Ukuran ringkas seukuran saku (10,5 × 14,8 cm). Cocok untuk foto jalan-jalan akhir pekan, kado kecil, atau catatan perjalanan singkat.',
    true,
    1
  ),
  (
    'a6-pocket-zine-32',
    'A6 Pocket Zine 32 Hal',
    'A6',
    32,
    '26–32 Foto',
    'Concorde / Linen 220 gsm',
    'Matte Double Side 120 gsm',
    'Jahit Benang Manual (Saddle-Stitched)',
    109000,
    NULL,
    'Format saku lebih tebal (10,5 × 14,8 cm) untuk merangkum lebih banyak momen tanpa mengorbankan ukuran ringkas.',
    false,
    2
  ),
  (
    'a5-pocket-zine-24',
    'A5 Pocket Zine 24 Hal',
    'A5',
    24,
    '22–28 Foto',
    'Concorde / Linen 220 gsm',
    'Matte Double Side 120 gsm',
    'Jahit Benang Manual (Saddle-Stitched)',
    129000,
    'Paling Populer',
    'Format editorial klasik (14,8 × 21 cm) dengan ruang napas lega untuk detail foto film, teks cerita, dan spread panorama dua halaman.',
    true,
    3
  ),
  (
    'a5-pocket-zine-32',
    'A5 Pocket Zine 32 Hal',
    'A5',
    32,
    '28–36 Foto',
    'Concorde / Linen 220 gsm',
    'Matte Double Side 120 gsm',
    'Jahit Benang Manual (Saddle-Stitched)',
    159000,
    'Edisi Lengkap',
    'Kapasitas maksimal untuk merangkum satu perjalanan panjang, perayaan anniversary, atau arsip foto tahunan dalam satu buku jilid tangan.',
    true,
    4
  )
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  size = EXCLUDED.size,
  page_count = EXCLUDED.page_count,
  photo_slot_count = EXCLUDED.photo_slot_count,
  price_idr = EXCLUDED.price_idr,
  badge = EXCLUDED.badge,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order;

-- ============================================================================
-- 10. TABEL ANALYTICS_EVENTS (Kunjungan Halaman & Klik CTA "Pesan Sekarang")
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL CHECK (event_type IN ('page_view', 'order_cta_click')),
  path TEXT NOT NULL DEFAULT '/',
  source TEXT,
  visitor_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at
  ON public.analytics_events (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_events_type_created
  ON public.analytics_events (event_type, created_at DESC);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view analytics events" ON public.analytics_events;
CREATE POLICY "Admins can view analytics events"
  ON public.analytics_events
  FOR SELECT
  TO authenticated
  USING (true);
