# Kalapaper — Custom Photo Zine & Pocket Photobook

Aplikasi web e-commerce & pemesanan custom untuk **Kalapaper** (*Memories & Stories*) — buku saku photo zine jilid jahit benang manual (*saddle-stitched*), dibangun dengan **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase**, dan integrasi pembayaran **OrderHero (`https://orderhero.id/`)**.

## Fitur Utama (MVP)

- **Landing Page (`/`)**: Hero editorial dengan showcase buku saku kuning kunyit, panduan 3 langkah pemesanan, katalog produk (*A6 Pocket Zine 24 Hal*, *A5 Pocket Zine 24 Hal*, *A5 Pocket Zine 32 Hal*), galeri detail cetak & jahitan benang, serta footer kolofon penerbit indie.
- **Form Pemesanan Custom (`/order`)**:
  - Pilihan ukuran (`A6` / `A5`), jumlah halaman (`24` / `32`), jumlah eksemplar, warna cover kertas bertekstur 220 gsm (*Kuning Kunyit*, *Putih Gading*, *Hijau Pinus*, *Hitam Arang*), tema layout (*Minimalist Editorial*, *Photo Walk / Travel*, *Couple / Anniversary*, *Film Strip*), judul cover depan, teks kolofon belakang, serta **Live Preview Cover Buku**.
  - Upload multiple foto langsung ke **Supabase Storage (`customer-photos`)** atau tautan folder **Google Drive**.
  - Checkout ke **OrderHero** via `POST /api/checkout/orderhero` dengan kode pesanan unik (`KLP-2026001`) dan halaman konfirmasi `/order/success?order_id=...`.
- **Webhook Pembayaran OrderHero (`POST /api/webhooks/orderhero`)**: Verifikasi signature/secret (`ORDERHERO_WEBHOOK_SECRET`) dan pembaruan otomatis `payment_status` & `order_status` di Supabase.
- **Cek Status Pesanan (`/track`)**: Pelacakan progres real-time (*Menunggu Pembayaran → Pembayaran Diterima → Desain Layout → Proses Cetak & Jahit Tangan → Dikirim*) melalui fungsi RPC aman `get_order_tracking`.
- **Admin Dashboard (`/admin` & `/admin/login`)**: Dilindungi **Supabase Auth** untuk memantau pesanan masuk, status pembayaran OrderHero, mengunduh foto pelanggan dari Supabase Storage via signed URL, serta mengubah status produksi & nomor resi.

## Menjalankan Proyek Secara Lokal

1. **Instalasi dependensi**
   ```bash
   npm install
   ```

2. **Konfigurasi Environment Variables**
   Salin `.env.example` menjadi `.env.local` lalu lengkapi kredensial Supabase dan OrderHero:
   ```bash
   cp .env.example .env.local
   ```

3. **Setup Database & Storage Supabase**
   - Buka **Supabase Dashboard → SQL Editor**.
   - Jalankan seluruh isi file [`supabase/schema.sql`](./supabase/schema.sql) untuk membuat tabel `products`, `orders`, `order_items`, fungsi `generate_order_code()`, fungsi RPC `get_order_tracking()`, Row Level Security (RLS) policies, seed produk, dan bucket Storage `customer-photos`.
   - Buat akun admin di **Supabase Dashboard → Authentication → Users** untuk masuk ke `/admin`.

4. **Konfigurasi Pembayaran OrderHero**
   - Sesuaikan `ORDERHERO_API_URL`, `ORDERHERO_API_KEY`, `ORDERHERO_WEBHOOK_SECRET`, dan `ORDERHERO_CHECKOUT_FALLBACK_URL` pada `.env.local`.
   - Arahkan webhook callback di dashboard OrderHero ke `https://<domain-anda>/api/webhooks/orderhero`.
   - Struktur payload transaksi dan pemetaan status webhook terisolasi di [`src/lib/orderhero.ts`](./src/lib/orderhero.ts) agar mudah disesuaikan dengan dokumentasi API OrderHero.

5. **Jalankan Development Server**
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000).
