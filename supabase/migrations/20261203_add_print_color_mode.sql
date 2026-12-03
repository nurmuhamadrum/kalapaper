-- Tambah pilihan warna cetak halaman isi (Full Color vs Black & White) pada order_items
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS print_color_mode TEXT NOT NULL DEFAULT 'color'
    CHECK (print_color_mode IN ('color', 'bw'));

COMMENT ON COLUMN public.order_items.print_color_mode IS
  'Pilihan warna cetak halaman isi foto: color (Full Color) atau bw (Hitam Putih / Black & White).';
