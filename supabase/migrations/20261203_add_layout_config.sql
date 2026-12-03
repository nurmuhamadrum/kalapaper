-- Tambah kolom draft layout Studio Cetak Admin pada order_items
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS layout_config JSONB DEFAULT NULL;

COMMENT ON COLUMN public.order_items.layout_config IS
  'Draft konfigurasi layout Studio Cetak Admin (cover, halaman, slot foto, crop/zoom/rotasi, opsi cetak).';

-- Pastikan admin terautentikasi dapat memperbarui order_items (mis. simpan draft layout)
DROP POLICY IF EXISTS "Admins can update order_items" ON public.order_items;
CREATE POLICY "Admins can update order_items"
  ON public.order_items
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
