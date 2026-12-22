-- ============================================================================
-- Migrasi: Penambahan Seri Archival Binder (Post-Bound & 6-Ring) + Refill Pack
-- - Tambah kolom binding_type & hardware_color pada order_items
-- - Perbarui RPC get_order_tracking untuk mengembalikan binding_type & hardware_color
-- - Normalisasi binding_type zine eksisting & seed 8 varian Binder + Refill Pack
-- ============================================================================

-- 1. Tambah kolom binding_type & hardware_color pada order_items
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS binding_type TEXT NOT NULL DEFAULT 'saddle_stitch';

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS hardware_color TEXT DEFAULT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'order_items_binding_type_check'
  ) THEN
    ALTER TABLE public.order_items
      ADD CONSTRAINT order_items_binding_type_check
      CHECK (
        binding_type IN (
          'saddle_stitch',
          'post_bound_binder',
          'ring_binder_6',
          'refill_pack'
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'order_items_hardware_color_check'
  ) THEN
    ALTER TABLE public.order_items
      ADD CONSTRAINT order_items_hardware_color_check
      CHECK (
        hardware_color IS NULL
        OR hardware_color IN ('brass', 'silver', 'matte_black')
      );
  END IF;
END $$;

-- 2. Perbarui RPC pelacakan pesanan publik agar menyertakan binding_type & hardware_color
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
            'binding_type', COALESCE(oi.binding_type, 'saddle_stitch'),
            'hardware_color', oi.hardware_color,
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

-- 3. Normalisasi binding_type untuk produk Saddle-Stitch Zine eksisting
UPDATE public.products
SET binding_type = 'saddle_stitch'
WHERE slug IN (
  'a6-pocket-zine-24',
  'a6-pocket-zine-32',
  'a5-pocket-zine-24',
  'a5-pocket-zine-32'
)
AND binding_type ILIKE '%saddle%';

-- 4. Seed 8 varian baru: Post-Bound Archival Binder, 6-Ring Binder, dan Refill Pack
INSERT INTO public.products (
  slug,
  name,
  category,
  product_kind,
  size,
  dimensions_label,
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
    'a6-post-bound-binder-40',
    'A6 Post-Bound Binder 40 Hal',
    'archival_binder',
    'custom_photo_zine',
    'A6',
    '10,5 × 14,8 cm',
    40,
    '36–44 Foto',
    'Hardcover Board berlapis Concorde / Linen 220 gsm',
    'Matte Double Side 120 gsm',
    'post_bound_binder',
    119000,
    'Hardcover',
    'Album saku hardcover dengan baut buku Chicago Screw (Brass, Silver, atau Matte Black). Bebas paper creep, buka rata, dan bisa tambah halaman kapan saja.',
    true,
    10
  ),
  (
    'a6-post-bound-binder-60',
    'A6 Post-Bound Binder 60 Hal',
    'archival_binder',
    'custom_photo_zine',
    'A6',
    '10,5 × 14,8 cm',
    60,
    '54–66 Foto',
    'Hardcover Board berlapis Concorde / Linen 220 gsm',
    'Matte Double Side 120 gsm',
    'post_bound_binder',
    149000,
    'Kapasitas Ekstra',
    'Hardcover saku berkapasitas besar 60 halaman dengan baut buku logam pilihan. Ideal untuk arsip liburan panjang yang tetap ringkas digenggam.',
    true,
    11
  ),
  (
    'a5-post-bound-binder-40',
    'A5 Post-Bound Binder 40 Hal',
    'archival_binder',
    'custom_photo_zine',
    'A5',
    '14,8 × 21 cm',
    40,
    '36–48 Foto',
    'Hardcover Board berlapis Concorde / Linen 220 gsm',
    'Matte Double Side 120 gsm',
    'post_bound_binder',
    159000,
    'Paling Populer',
    'Album arsip editorial A5 dengan hardcover papan tebal berlapis Concorde/Linen 220 gsm dan baut Chicago Screw. Bebas paper creep, buka rata, dan refillable.',
    true,
    12
  ),
  (
    'a5-post-bound-binder-60',
    'A5 Post-Bound Binder 60 Hal',
    'archival_binder',
    'custom_photo_zine',
    'A5',
    '14,8 × 21 cm',
    60,
    '54–72 Foto',
    'Hardcover Board berlapis Concorde / Linen 220 gsm',
    'Matte Double Side 120 gsm',
    'post_bound_binder',
    189000,
    'Edisi Arsip',
    'Kapasitas maksimal 60 halaman dalam format hardcover A5 berjilid baut buku. Dirancang untuk arsip keluarga, pre-wedding, dan proyek foto tahunan.',
    true,
    13
  ),
  (
    'a6-ring-binder-40',
    'A6 6-Ring Binder 40 Hal',
    'archival_binder',
    'custom_photo_zine',
    'A6',
    '10,5 × 14,8 cm',
    40,
    '36–44 Foto',
    'Hardcover Board berlapis Concorde / Linen 220 gsm',
    'Matte Double Side 120 gsm',
    'ring_binder_6',
    129000,
    'Refillable',
    'Hardcover saku A6 dengan mekanisme 6-ring logam yang mudah dibuka-tutup untuk menyusun ulang foto atau menambah halaman baru kapan saja.',
    true,
    14
  ),
  (
    'a5-ring-binder-40',
    'A5 6-Ring Binder 40 Hal',
    'archival_binder',
    'custom_photo_zine',
    'A5',
    '14,8 × 21 cm',
    40,
    '36–48 Foto',
    'Hardcover Board berlapis Concorde / Linen 220 gsm',
    'Matte Double Side 120 gsm',
    'ring_binder_6',
    169000,
    'Refillable',
    'Hardcover A5 berjilid 6-ring untuk tampilan terbuka rata 180° tanpa paper creep. Praktis untuk album bertumbuh yang terus diisi cerita baru.',
    true,
    15
  ),
  (
    'a6-refill-pack-20',
    'A6 Refill Pack 20 Hal',
    'refill_pack',
    'custom_photo_zine',
    'A6',
    '10,5 × 14,8 cm',
    20,
    '18–24 Foto',
    'Tanpa Cover (Halaman Isi Saja)',
    'Matte Double Side 120 gsm',
    'refill_pack',
    45000,
    'Isi Ulang',
    'Paket cetak 20 halaman isi tambahan ukuran A6 tanpa cover untuk pengguna Post-Bound atau 6-Ring Binder Kalapaper. Sudah dilubangi siap pasang.',
    true,
    20
  ),
  (
    'a5-refill-pack-20',
    'A5 Refill Pack 20 Hal',
    'refill_pack',
    'custom_photo_zine',
    'A5',
    '14,8 × 21 cm',
    20,
    '18–24 Foto',
    'Tanpa Cover (Halaman Isi Saja)',
    'Matte Double Side 120 gsm',
    'refill_pack',
    65000,
    'Isi Ulang',
    'Paket cetak 20 halaman isi tambahan ukuran A5 tanpa cover untuk melengkapi album Archival Binder Anda. Kertas foto matte dua sisi 120 gsm siap pasang.',
    true,
    21
  )
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  product_kind = EXCLUDED.product_kind,
  size = EXCLUDED.size,
  dimensions_label = EXCLUDED.dimensions_label,
  page_count = EXCLUDED.page_count,
  photo_slot_count = EXCLUDED.photo_slot_count,
  cover_paper = EXCLUDED.cover_paper,
  inner_paper = EXCLUDED.inner_paper,
  binding_type = EXCLUDED.binding_type,
  price_idr = EXCLUDED.price_idr,
  badge = EXCLUDED.badge,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order;
