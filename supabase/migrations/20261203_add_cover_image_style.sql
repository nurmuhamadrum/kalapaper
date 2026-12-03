-- Tambah pilihan gaya foto cover depan (Tipografi Polos / Foto Berbingkai / Foto Full)
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS cover_image_style TEXT NOT NULL DEFAULT 'none'
    CHECK (cover_image_style IN ('none', 'framed', 'full'));

COMMENT ON COLUMN public.order_items.cover_image_style IS
  'Gaya tampilan foto pada cover depan: none (Tipografi Polos), framed (Foto Berbingkai / Tidak Full), full (Foto Penuh / Full Bleed).';

-- Perbarui RPC get_order_tracking agar mengembalikan cover_image_style juga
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
