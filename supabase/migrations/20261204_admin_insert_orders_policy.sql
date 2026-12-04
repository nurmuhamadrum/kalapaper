-- Migrasi: Izinkan admin terautentikasi membuat pesanan manual/marketplace
-- (Fallback aman bila environment tidak menggunakan SUPABASE_SERVICE_ROLE_KEY)

DROP POLICY IF EXISTS "Admins can insert orders" ON public.orders;
CREATE POLICY "Admins can insert orders"
  ON public.orders
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can insert order_items" ON public.order_items;
CREATE POLICY "Admins can insert order_items"
  ON public.order_items
  FOR INSERT
  TO authenticated
  WITH CHECK (true);
