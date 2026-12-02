# Kalapaper — Custom Photo Zine & Pocket Photobook

Aplikasi web e-commerce & pemesanan custom untuk **Kalapaper** (*Memories & Stories*) — buku saku photo zine jilid jahit benang manual (*saddle-stitched*), dibangun dengan **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **Supabase**, dan integrasi pembayaran **OrderHero (`https://orderhero.id/`)**.

![Kalapaper — Hero Landing Page](./docs/screenshots/landing-hero.png)

---

## Tampilan Halaman

### 1. Katalog Edisi Zine (`/#katalog`)
Menampilkan pilihan paket buku saku (*A6 Pocket Zine 24 Hal*, *A5 Pocket Zine 24 Hal*, *A5 Pocket Zine 32 Hal*) beserta spesifikasi kertas bertekstur **Concorde / Linen 220 gsm**, isi **Matte Double Side 120 gsm**, dan jilid jahit benang manual.

![Kalapaper — Katalog Produk](./docs/screenshots/landing-catalog.png)

### 2. Form Pemesanan Custom & Live Cover Preview (`/order`)
Pelanggan dapat menentukan ukuran, jumlah halaman, jumlah eksemplar, warna cover bertekstur, tema layout, judul cover depan, teks kolofon belakang, serta mengunggah foto langsung atau melampirkan tautan Google Drive sambil melihat **Live Preview Cover Buku** secara real-time.

![Kalapaper — Form Pemesanan Custom](./docs/screenshots/order-custom.png)

### 3. Pelacakan Pesanan & Konfirmasi Checkout (`/track` & `/order/success`)
| Cek Status Pesanan (`/track`) | Konfirmasi Pesanan (`/order/success`) |
| :---: | :---: |
| ![Cek Status Pesanan](./docs/screenshots/track-order.png) | ![Konfirmasi Pesanan](./docs/screenshots/order-success.png) |

### 4. Login Admin Bengkel (`/admin/login`)
Akses ke dashboard operasional bengkel (`/admin`) dilindungi autentikasi **Supabase Auth** untuk memantau pesanan masuk, status pembayaran OrderHero, mengunduh foto pelanggan via *signed URL*, serta memperbarui progres produksi dan nomor resi.

![Kalapaper — Login Admin Bengkel](./docs/screenshots/admin-login.png)

---

## Fitur Utama

- **Landing Page Editorial (`/`)**: Hero dengan video *auto-play* proses pembuatan zine A5 & A6 (`HeroProcessVideo`), panduan 3 langkah pemesanan, katalog produk dinamis dari tabel `products` Supabase (dengan *fallback* data default), galeri detail kertas & jahitan benang, serta footer kolofon penerbit indie.
- **Form Pemesanan Custom (`/order`)**:
  - **Ukuran & Halaman (Berbasis Kertas A4)**: Kombinasi ukuran `A6` (10,5 × 14,8 cm — ¼ A4, A4 dipotong dua lalu dilipat) / `A5` (14,8 × 21 cm — ½ A4, 1 lembar A4 dilipat dua) dan `24` / `32` halaman, dengan jumlah 1–20 eksemplar.
  - **4 Pilihan Warna Cover Bertekstur (220 gsm)**: *Kuning*, *Biru*, *Hijau*, dan *Merah Muda* (palet pastel Concorde / Linen) — masing-masing dengan warna benang jilid serasi.
  - **4 Tema Template Layout**: *Minimalist Editorial*, *Photo Walk / Travel*, *Couple / Anniversary*, dan *Film Strip*.
  - **Live Preview Cover Buku**: Menampilkan judul cover depan, teks kolofon belakang, ukuran, jumlah halaman, tema, serta kalkulasi total harga secara langsung.
  - **Unggah Foto Fleksibel**: Upload multiple foto langsung ke private bucket **Supabase Storage (`customer-photos`)** (maks. 10 MB per foto; mendukung JPEG, PNG, WebP, HEIC) atau menyertakan tautan folder **Google Drive**.
  - **Checkout OrderHero**: Terhubung ke `POST /api/checkout/orderhero` dengan kode pesanan unik (`KLP-YYYYNNN`, contoh `KLP-2026001`) dan halaman konfirmasi `/order/success?order_id=...`.
- **Webhook Pembayaran OrderHero (`POST /api/webhooks/orderhero`)**: Verifikasi *HMAC-SHA256 signature* atau *static secret token* (`ORDERHERO_WEBHOOK_SECRET`), normalisasi status (`paid`, `expired`, `failed`, `pending_payment`), dan pembaruan otomatis `payment_status` serta `order_status` di Supabase.
- **Cek Status Pesanan Real-Time (`/track`)**: Pelacakan 5 tahap progres (*Menunggu Pembayaran → Pembayaran Diterima → Desain Layout → Proses Cetak & Jahit Tangan → Dikirim*) melalui fungsi RPC `get_order_tracking` yang aman tanpa mengekspos email, nomor WhatsApp, maupun alamat pelanggan.
- **Admin Dashboard Bengkel (`/admin` & `/admin/login`)**: Dilindungi **Supabase Auth** untuk pencarian/filter pesanan, pembaruan status produksi, status pembayaran, nomor resi, catatan admin, dan pembuatan *signed URL* (aktif 15 menit) untuk mengunduh foto pelanggan.

---

## Katalog & Varian Harga

| Varian | Ukuran | Kapasitas Foto | Harga Satuan |
| :--- | :--- | :--- | ---: |
| **A6 Pocket Zine 24 Hal** | 10,5 × 14,8 cm (¼ A4) | 20–24 Foto | Rp89.000 |
| **A6 Pocket Zine 32 Hal** *(via `/order`)* | 10,5 × 14,8 cm (¼ A4) | 26–32 Foto | Rp109.000 |
| **A5 Pocket Zine 24 Hal** | 14,8 × 21 cm (½ A4) | 22–28 Foto | Rp129.000 |
| **A5 Pocket Zine 32 Hal** | 14,8 × 21 cm (½ A4) | 28–36 Foto | Rp159.000 |

> Spesifikasi standar seluruh varian: Cover **Concorde / Linen Pastel 220 gsm** (*Kuning*, *Biru*, *Hijau*, *Merah Muda*), kertas isi **Matte Double Side 120 gsm**, jilid **Jahit Benang Manual (Saddle-Stitched)**, estimasi **PO 3–5 hari kerja**. Seluruh ukuran dicetak dari lembar **A4** (`A5` = 1 lembar A4 dilipat dua; `A6` = A4 dipotong dua lalu dilipat).

---

## Tech Stack

- **Framework**: Next.js `16.4` (App Router + Turbopack) & React `19`
- **Bahasa**: TypeScript `5`
- **Styling & Tipografi**: Tailwind CSS `4`, Google Fonts (`Fraunces` & `Plus Jakarta Sans`), ikon `lucide-react`
- **Sistem Warna Editorial**: Ivory `#F5F2EB`, Off-White `#FAF8F3`, Pine `#1E4D36`, Turmeric `#E5A91A`, Charcoal `#2B2B2B`
- **Backend, Auth & Storage**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`, PostgreSQL + RLS + Private Storage Bucket)
- **Payment Gateway**: OrderHero (`https://orderhero.id/`)

---

## Peta Rute & API Endpoints

### Halaman Aplikasi
| Rute | Deskripsi |
| :--- | :--- |
| `/` | Landing page editorial, panduan pemesanan, katalog produk, dan galeri hasil cetak |
| `/order` | Form kustomisasi custom photo zine, upload foto / Google Drive, dan Live Cover Preview |
| `/order/success` | Halaman konfirmasi kode pesanan & status pembayaran pasca-checkout (`?order_id=...`) |
| `/track` | Pelacakan status pembayaran dan progres produksi berdasarkan kode pesanan (`?code=...`) |
| `/admin/login` | Halaman login admin menggunakan Supabase Auth |
| `/admin` | Dashboard operasional admin (kelola pesanan, resi, catatan, dan unduh foto pelanggan) |

### API Route Handlers
| Method & Endpoint | Akses | Fungsi |
| :--- | :--- | :--- |
| `POST /api/checkout/orderhero` | Publik | Validasi custom order, simpan ke `orders` & `order_items`, lalu buat transaksi/URL OrderHero |
| `POST /api/webhooks/orderhero` | Webhook | Verifikasi `ORDERHERO_WEBHOOK_SECRET` (HMAC/token) dan sinkronisasi status pembayaran di DB |
| `GET /api/orders/track?code=...` | Publik | Ambil progres pesanan melalui RPC aman `get_order_tracking` tanpa data sensitif |
| `PATCH /api/admin/orders/[id]` | Admin Auth | Perbarui `order_status`, `payment_status`, `tracking_number`, dan `admin_notes` |
| `POST /api/admin/photos/signed-url` | Admin Auth | Buat *signed URL* sementara (15 menit) untuk foto di private bucket `customer-photos` |

---

## Struktur Direktori

```text
kala-paper/
├── docs/
│   └── screenshots/            # Aset tangkapan layar halaman untuk dokumentasi
├── public/
│   ├── images/                 # Foto produk, galeri cetak, & poster video Hero
│   └── videos/                 # Video auto-play proses pembuatan zine A5 & A6 di Hero
├── src/
│   ├── app/
│   │   ├── admin/              # Halaman /admin & /admin/login
│   │   ├── api/                # Route handlers (checkout, webhooks, track, admin)
│   │   ├── order/              # Halaman /order & /order/success
│   │   ├── track/              # Halaman /track
│   │   ├── globals.css         # Token desain editorial & utility classes
│   │   ├── layout.tsx          # Root layout & Google Fonts (Fraunces + Plus Jakarta Sans)
│   │   └── page.tsx            # Landing page utama
│   ├── components/             # Komponen UI client & server (Navbar, Footer, OrderForm, dll.)
│   ├── lib/
│   │   ├── catalog.ts          # Katalog default, harga varian, warna cover, tema, status meta
│   │   ├── orderhero.ts        # Helper payload transaksi, verifikasi webhook, & mapping status
│   │   └── supabase/           # Client & Server Supabase helpers
│   └── types/
│       └── database.ts         # Definisi tipe TypeScript untuk skema Supabase
├── supabase/
│   ├── migrations/             # Skrip migrasi SQL inkremental untuk DB aktif
│   └── schema.sql              # DDL tabel, sequence order code, RPC tracking, RLS, & storage
└── .env.example                # Template variabel environment
```

---

## Menjalankan Proyek Secara Lokal

### 1. Instalasi Dependensi
```bash
npm install
```

### 2. Konfigurasi Environment Variables
Salin [`.env.example`](./.env.example) menjadi `.env.local` lalu lengkapi kredensial Supabase dan OrderHero:
```bash
cp .env.example .env.local
```

| Variabel | Wajib | Keterangan |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_APP_URL` | Ya | Base URL aplikasi untuk redirect & callback OrderHero (default lokal: `http://localhost:3000`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Ya | Project URL dari **Supabase Dashboard → Project Settings → API** |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Ya | Public anon key Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Ya | Service role key untuk API server (`/api/checkout/orderhero` & `/api/webhooks/orderhero`) |
| `ORDERHERO_API_URL` | Opsional* | Endpoint pembuatan transaksi OrderHero (default: `https://orderhero.id/api/v1/transactions`) |
| `ORDERHERO_API_KEY` | Opsional* | API Key OrderHero (`Bearer` / `X-API-Key`) |
| `ORDERHERO_WEBHOOK_SECRET` | Produksi | Rahasia verifikasi webhook callback OrderHero |
| `ORDERHERO_CHECKOUT_FALLBACK_URL` | Opsional | URL fallback checkout OrderHero bila API key belum aktif atau saat pengujian lokal |

*\*Jika `ORDERHERO_API_KEY` belum diisi, sistem otomatis berjalan dalam mode `fallback_redirect` ke `ORDERHERO_CHECKOUT_FALLBACK_URL` dengan query parameter pesanan lengkap. Jika Supabase belum dikonfigurasi, katalog publik tetap tampil memakai data default dan checkout berjalan dalam mode preview lokal.*

### 3. Setup Database & Storage Supabase
1. Buka **Supabase Dashboard → SQL Editor**.
2. Jalankan seluruh isi file [`supabase/schema.sql`](./supabase/schema.sql) untuk membuat:
   - Tabel `products`, `orders`, dan `order_items` beserta trigger `updated_at`.
   - Sequence & fungsi `generate_order_code()` (`KLP-YYYYNNN`).
   - Fungsi RPC aman `get_order_tracking(p_order_code)`.
   - Kebijakan Row Level Security (RLS).
   - Private Storage bucket `customer-photos` (maks. 10 MB/file) + policy unggah & akses admin.
   - Seed data 3 produk katalog awal.
3. Buat akun admin melalui **Supabase Dashboard → Authentication → Users** untuk masuk ke `/admin`.
4. *(Jika memperbarui dari skema warna cover lama)* Jalankan [`supabase/migrations/20261202_update_cover_colors.sql`](./supabase/migrations/20261202_update_cover_colors.sql) di **SQL Editor** untuk memperbarui constraint `order_items.cover_color` ke 4 warna baru (`kuning`, `biru`, `hijau`, `merah_muda`).

### 4. Konfigurasi Pembayaran OrderHero
- Arahkan URL webhook callback di dashboard OrderHero ke `https://<domain-anda>/api/webhooks/orderhero`.
- Struktur payload transaksi dan pemetaan status webhook terisolasi di [`src/lib/orderhero.ts`](./src/lib/orderhero.ts) agar mudah disesuaikan dengan skema API akun OrderHero Anda.

### 5. Mengganti Video Proses di Hero *(Opsional)*
Video *auto-play* pada Hero Section dimuat dari `public/videos/hero-zine-process.mp4` dengan gambar poster `public/images/hero-video-poster.jpg` melalui komponen [`HeroProcessVideo.tsx`](./src/components/HeroProcessVideo.tsx). Saat rekaman asli proses pembuatan zine A5 & A6 sudah siap, cukup ganti kedua file tersebut (disarankan rasio portrait `3:4`, codec H.264 `yuv420p`, `-movflags +faststart`, tanpa audio atau muted).

### 6. Jalankan Development Server
```bash
npm run dev
```
Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Skrip Tersedia

| Perintah | Deskripsi |
| :--- | :--- |
| `npm run dev` | Menjalankan development server Next.js (Turbopack) |
| `npm run build` | Membangun bundle produksi Next.js |
| `npm run start` | Menjalankan server produksi hasil build |
| `npm run lint` | Menjalankan pemeriksaan ESLint |
