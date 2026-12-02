-- ============================================================================
-- MIGRATION: Seed varian ke-4 (A6 Pocket Zine 32 Hal) ke public.products
-- Agar keempat varian harga dapat dikelola langsung melalui Admin Dashboard.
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
VALUES (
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
)
ON CONFLICT (slug) DO NOTHING;
