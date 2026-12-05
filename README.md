# Kalapaper — Custom Photo Zine & Pocket Photobook

Aplikasi web e-commerce, kustomisasi buku saku foto, dan ruang kerja produksi cetak untuk **Kalapaper** (*Memories & Stories*) — buku saku photo zine jilid jahit benang manual (*saddle-stitched*), dibangun dengan **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **Supabase**, dan payment gateway **DOKU Checkout** dengan **Gratis Ongkir ke Seluruh Indonesia khusus order via website**.

![Kalapaper — Hero Landing Page](./docs/screenshots/landing-hero.png)

---

## Tampilan Halaman

### 1. Katalog Edisi Zine & Entrypoint Marketplace (`/#katalog` & `/katalog`)
Menampilkan pilihan paket buku saku (*A6 Pocket Zine 24/32 Hal*, *A5 Pocket Zine 24/32 Hal*, dan dukungan multi-katalog untuk produk kertas lainnya) dengan foto studio interaktif (`Cover`, `Dibuka`, & `Foto Full`), swatch warna dinamis per produk (termasuk status stok habis per warna/produk), serta strip entrypoint resmi ke **Shopee**, **Tokopedia**, dan **TikTok Shop** dengan penegasan **Gratis Ongkir khusus order via website**.

![Kalapaper — Katalog Produk](./docs/screenshots/landing-catalog.png)

### 2. Form Pemesanan Custom & Live Cover Preview (`/order`)
Pelanggan dapat menentukan ukuran, jumlah halaman, jumlah eksemplar, warna cover dinamis bertekstur, **Gaya Foto Cover Depan** (*Polos*, *Foto Berbingkai*, atau *Foto Penuh / Full Bleed*), warna cetak isi (*Berwarna* / *Hitam Putih B&W*), tema layout, judul cover depan, teks kolofon belakang, serta mengunggah foto langsung (termasuk arsip `.zip` maks. 50 MB) atau tautan Google Drive sambil melihat **Live Preview Cover & Isi Halaman** secara real-time.

![Kalapaper — Form Pemesanan Custom](./docs/screenshots/order-custom.png)

### 3. Pelacakan Pesanan & Konfirmasi Checkout (`/track` & `/order/success`)
| Cek Status Pesanan (`/track`) | Konfirmasi Pesanan (`/order/success`) |
| :---: | :---: |
| ![Cek Status Pesanan](./docs/screenshots/track-order.png) | ![Konfirmasi Pesanan](./docs/screenshots/order-success.png) |

### 4. Admin Dashboard Bengkel (`/admin` & `/admin/login`)
Dilindungi **Supabase Auth** + allowlist `ADMIN_EMAILS`. Mendukung pengelolaan pesanan website & input **Pesanan Marketplace / Manual** (Shopee, Tokopedia, TikTok Shop, WhatsApp, Offline), **Analitik & Omzet Per Bulan** (kunjungan halaman, pengunjung unik, klik *Pesan Sekarang* & marketplace, serta omzet per saluran), manajemen **Produk, Harga, Stok Habis, & Warna Dinamis**, cetak label pengiriman A6, unduh foto via *signed URL*, dan sinkronisasi status **DOKU**.

![Kalapaper — Admin Dashboard Bengkel](./docs/screenshots/admin-dashboard.png)

### 5. Admin Print Studio (`/admin/studio/[orderId]`)
Ruang kerja produksi pracetak bengkel untuk menata cover (*Polos*, *Foto Berbingkai*, *Foto Penuh* + *Mode Tinta Saja* & tanda lipat/tusuk jarum), **Auto-Layout** seluruh foto dari server maupun unggahan lokal/ZIP, **9 Preset Filter Warna Standar Percetakan** (*Cerah Matte +10%*, *Vivid Cetak*, *Soft Editorial*, *Warm Film*, *Cool / Fuji Tone*, *B&W Klasik*, *B&W High Contrast*, *Sepia Klasik*), *swap* slot, *print pre-flight check*, hingga **Imposisi Cetak Saddle-Stitch** siap print untuk kertas A4/A5.

![Kalapaper — Admin Print Studio](./docs/screenshots/admin-studio.png)

---

## Fitur Utama

- **Landing Page Editorial (`/`)**: Hero dengan video *auto-play* proses jahit tangan (`HeroProcessVideo`), badge *Gratis ongkir khusus order via website*, entrypoint **Shopee / Tokopedia / TikTok Shop**, katalog produk dinamis dari tabel `products` Supabase, galeri lightbox 5 detail hasil cetak (termasuk contoh cover *full bleed*), FAQ, serta halaman **Jurnal & Panduan (`/blog`)**.
- **Form Pemesanan Custom (`/order`)**:
  - **Multi-Katalog & Varian A6/A5**: Mendukung `custom_photo_zine`, `custom_cover_only`, dan `standard_goods` dengan deteksi otomatis kondisi **Stok Habis** (tetap bisa diklik dengan pemberitahuan ramah ke pelanggan & validasi ketat di server).
  - **Warna Cover Dinamis & Gaya Foto Cover**: Pilihan warna per produk (dengan status tersedia/habis per warna), serta opsi cover **Tipografi Polos**, **Foto Berbingkai**, dan **Foto Penuh (Full Bleed)** yang langsung menampilkan foto pertama unggahan pelanggan (atau foto sampel Yogyakarta) pada pratinjau cover.
  - **Cetak Berwarna / B&W & 4 Tema Layout**: *Minimalist Editorial*, *Photo Walk / Travel*, *Couple / Anniversary*, dan *Film Strip*.
  - **Unggah Foto / ZIP & Auto-Hapus 7 Hari**: Upload multiple foto atau file `.zip` (maks. 50 MB) ke private bucket **Supabase Storage (`customer-photos`)** atau tautan **Google Drive**, dengan pembersihan otomatis foto pesanan selesai (> 7 hari) melalui `/api/cron/cleanup-photos`.
- **Payment Gateway DOKU Checkout (`POST /api/checkout/doku` & `POST /api/webhooks/doku`)**:
  - Autentikasi tanda tangan **HMAC-SHA256** resmi DOKU (POST dengan SHA-256 Digest & GET untuk Check Status API).
  - Verifikasi webhook **HMAC-SHA256** (`timingSafeEqual`) + pengecekan kesesuaian nominal `order.amount`, serta sinkronisasi otomatis via **DOKU Check Status API (`GET /orders/v1/status/{invoice_number}`)** pada `/track` dan tombol **"Cek Status DOKU"** di Admin.
- **Admin Dashboard Bengkel (`/admin`)**:
  - **Pesanan Website & Marketplace/Manual**: Input pesanan dari Shopee, Tokopedia, TikTok Shop, WhatsApp, atau Offline langsung dengan tombol **Simpan & Buka Studio**.
  - **Analitik & Omzet Per Bulan**: Pelacakan kunjungan halaman publik, pengunjung unik, klik CTA *Pesan Sekarang* & klik marketplace (`POST /api/analytics/track`), grafik tren bulanan, serta rincian omzet per saluran.
  - **Produk, Stok Habis, & Warna Dinamis**: Ubah harga, kategori, urutan, status stok habis per produk/warna, serta tambah warna kustom dengan color picker yang langsung tersinkron ke `/` dan `/order`.
- **Admin Print Studio (`/admin/studio/[orderId]`)**:
  - Editor Cover + Editor Spread + Imposisi Cetak Saddle-Stitch A4/A5 (*duplex front/back*, tanda potong & lipat).
  - **9 Preset Filter Warna Standar Percetakan** (termasuk *Cerah Matte +10%* untuk kompensasi serapan tinta kertas matte 120 gsm) yang bisa diterapkan per slot, ke cover, atau ke semua halaman sekaligus.
  - Undo/Redo (`Ctrl/Cmd+Z`), navigasi spread via tombol panah, auto-ekstrak arsip `.zip`, dan penyimpanan draft `layout_config` (JSONB) ke Supabase.

---

## Tech Stack

- **Framework**: Next.js `16.4` (App Router) & React `19`
- **Bahasa**: TypeScript `5`
- **Styling & Tipografi**: Tailwind CSS `4`, Google Fonts (`Fraunces` & `Plus Jakarta Sans`), ikon `lucide-react`
- **Sistem Warna Editorial**: Ivory `#F5F2EB`, Off-White `#FAF8F3`, Pine `#1E4D36`, Turmeric `#E5A91A`, Charcoal `#2B2B2B`
- **Backend, Auth & Storage**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`, PostgreSQL + RLS + Private Storage Bucket)
- **Payment Gateway**: DOKU Checkout (`https://doku.com/`)

---

## Peta Rute & API Endpoints

### Halaman Aplikasi
| Rute | Deskripsi |
| :--- | :--- |
| `/` | Landing page editorial, katalog produk, entrypoint marketplace, galeri lightbox, & FAQ |
| `/katalog` | Halaman katalog lengkap dengan filter kategori & pencarian |
| `/order` | Form kustomisasi photo zine / produk, upload foto/ZIP atau Google Drive, & Live Preview |
| `/order/success` | Halaman konfirmasi kode pesanan & verifikasi status pembayaran pasca-checkout (`?order_id=...`) |
| `/track` | Pelacakan status pembayaran dan progres produksi berdasarkan kode pesanan (`?code=...`) |
| `/blog` & `/blog/[slug]` | Jurnal & panduan persiapan foto, kertas cover, dan ide hadiah photo zine |
| `/terms` & `/privacy` | Syarat & ketentuan pemesanan serta kebijakan privasi foto 7 hari |
| `/admin/login` | Halaman login admin menggunakan Supabase Auth |
| `/admin` | Dashboard operasional admin (Pesanan, Analitik & Omzet Bulanan, Produk & Harga) |
| `/admin/studio/[orderId]` | Admin Print Studio (Editor Cover, Spread Auto-Layout, 9 Filter Cetak, & Imposisi Saddle-Stitch) |

### API Route Handlers
| Method & Endpoint | Akses | Fungsi |
| :--- | :--- | :--- |
| `POST /api/checkout/doku` | Publik | Validasi pesanan, cek stok & warna dinamis, simpan ke Supabase, lalu buat sesi **DOKU Checkout** |
| `POST /api/webhooks/doku` | Webhook | Verifikasi signature **HMAC-SHA256** & nominal DOKU lalu perbarui status pesanan |
| `GET /api/orders/track?code=...` | Publik | Sinkronisasi status DOKU (bila `pending_payment`) & ambil progres via RPC `get_order_tracking` |
| `POST /api/analytics/track` | Publik | Catat kunjungan halaman publik (`page_view`) & klik CTA `/order` / marketplace (`order_cta_click`) |
| `POST /api/admin/orders` | Admin Auth | Buat pesanan manual dari marketplace (Shopee, Tokopedia, TikTok Shop, WhatsApp, Offline) |
| `PATCH /api/admin/orders/[id]` | Admin Auth | Perbarui `order_status`, `payment_status`, `tracking_number`, dan `admin_notes` |
| `PATCH /api/admin/orders/[id]/layout` | Admin Auth | Simpan draft `layout_config` dari Admin Print Studio ke `order_items` |
| `POST /api/admin/orders/[id]/sync` | Admin Auth | Sinkronisasi manual status pembayaran pesanan dari **DOKU Check Status API** |
| `GET / POST /api/admin/products` & `PATCH / DELETE /api/admin/products/[id]` | Admin Auth | CRUD produk katalog, harga, status aktif, **stok habis**, dan **warna cover dinamis** |
| `POST /api/admin/photos/signed-url` | Admin Auth | Buat *signed URL* & *direct download URL* untuk foto di bucket `customer-photos` |
| `GET / POST /api/cron/cleanup-photos` | Cron / Admin | Auto-hapus file foto pelanggan berumur > **7 hari** untuk pesanan terminal/belum dibayar |

---

## Menjalankan Proyek Secara Lokal

### 1. Instalasi Dependensi
```bash
npm install
```

### 2. Konfigurasi Environment Variables
Salin [`.env.example`](./.env.example) menjadi `.env.local` lalu lengkapi kredensial Supabase dan DOKU:
```bash
cp .env.example .env.local
```

| Variabel | Wajib | Keterangan |
| :--- | :---: | :--- |
| `NEXT_APP_URL` | Ya | Base URL aplikasi untuk callback redirect DOKU & pelacakan (produksi: `https://domain-anda.com`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Ya | Project URL dari **Supabase Dashboard → Project Settings → API** |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Ya | Public anon key Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Ya | Service role key untuk API server (`/api/checkout/doku`, `/api/webhooks/doku`, admin, & analitik) |
| `DOKU_IS_PRODUCTION` | Ya | Set `false` untuk **Sandbox** (`sandbox.doku.com`), atau `true` untuk **Production** (`dashboard.doku.com`) |
| `DOKU_CLIENT_ID` | Ya* | `Client-Id` dari **DOKU Dashboard → Integration → Credentials** |
| `DOKU_SECRET_KEY` | Ya* | `Secret Key` dari **DOKU Dashboard → Integration → Credentials** |
| `ADMIN_EMAILS` | Disarankan | Daftar email admin yang diizinkan mengakses `/admin` (pisahkan koma) |
| `CRON_SECRET` | Opsional | Bearer token untuk endpoint cron `/api/cron/cleanup-photos` |
| `NEXT_PUBLIC_SHOPEE_URL` / `NEXT_PUBLIC_TOKOPEDIA_URL` / `NEXT_PUBLIC_TIKTOK_SHOP_URL` | Opsional | URL toko resmi marketplace (default mengarah ke `@kalapaperid`) |

*\*Jika `DOKU_CLIENT_ID` / `DOKU_SECRET_KEY` belum diisi, checkout berjalan dalam mode `preview` lokal menuju `/order/success` tanpa error.*

### 3. Setup Database & Storage Supabase
1. Buka **Supabase Dashboard → SQL Editor** dan jalankan seluruh isi [`supabase/schema.sql`](./supabase/schema.sql) untuk instalasi baru.
2. Untuk memperbarui database yang sudah berjalan, jalankan file migrasi inkremental di [`supabase/migrations/`](./supabase/migrations/) sesuai kebutuhan (termasuk `20261204_analytics_events.sql`, `20261204_switch_to_doku.sql`, dan `20261205_product_stock_and_dynamic_colors.sql`).
3. Buat akun admin melalui **Supabase Dashboard → Authentication → Users** lalu masukkan emailnya ke `ADMIN_EMAILS`.

### 4. Konfigurasi Pembayaran DOKU Checkout
1. Ambil `Client-Id` & `Secret Key` dari **DOKU Dashboard** (pastikan cocok dengan `DOKU_IS_PRODUCTION=false` untuk Sandbox atau `true` untuk Production).
2. Di **DOKU Dashboard → Settings → Payment Settings** (per kanal pembayaran aktif: Virtual Account, QRIS, e-Wallet, Cards) dan **Settings → Accept Payments → Checkout Appearance → Expired Settings**, atur **Notification URL** ke:
   `https://<domain-anda>/api/webhooks/doku`
3. Pengaturan payload, signature HMAC-SHA256, verifikasi webhook, dan Check Status API terisolasi di [`src/lib/doku.ts`](./src/lib/doku.ts) dan [`src/lib/doku-sync.ts`](./src/lib/doku-sync.ts).

### 5. Jalankan Development Server
```bash
npm run dev
```
Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Skrip Tersedia

| Perintah | Deskripsi |
| :--- | :--- |
| `npm run dev` | Menjalankan development server Next.js |
| `npm run build` | Membangun bundle produksi Next.js |
| `npm run start` | Menjalankan server produksi hasil build |
| `npm run lint` | Menjalankan pemeriksaan ESLint |
