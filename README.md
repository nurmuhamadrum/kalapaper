# Kalapaper — Custom Photo Zine & Pocket Photobook

Aplikasi web e-commerce & pemesanan custom untuk **Kalapaper** (*Memories & Stories*) — buku saku photo zine jilid jahit benang manual (*saddle-stitched*), dibangun dengan **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **Supabase**, dan integrasi payment gateway **Midtrans Snap** dengan **Gratis Ongkir ke Seluruh Indonesia**.

![Kalapaper — Hero Landing Page](./docs/screenshots/landing-hero.png)

---

## Tampilan Halaman

### 1. Katalog Edisi Zine (`/#katalog`)
Menampilkan pilihan 4 paket buku saku (*A6 Pocket Zine 24 Hal*, *A6 Pocket Zine 32 Hal*, *A5 Pocket Zine 24 Hal*, *A5 Pocket Zine 32 Hal*) dengan foto studio interaktif (mode `Cover` & `Dibuka`, pilihan 4 warna cover), spesifikasi kertas bertekstur **Concorde / Linen 220 gsm**, isi **Matte Double Side 120 gsm**, dan jilid jahit benang manual.

![Kalapaper — Katalog Produk](./docs/screenshots/landing-catalog.png)

### 2. Form Pemesanan Custom & Live Cover Preview (`/order`)
Pelanggan dapat menentukan ukuran, jumlah halaman, jumlah eksemplar, warna cover bertekstur, tema layout, judul cover depan, teks kolofon belakang, serta mengunggah foto langsung atau melampirkan tautan Google Drive sambil melihat **Live Preview Cover Buku** secara real-time.

![Kalapaper — Form Pemesanan Custom](./docs/screenshots/order-custom.png)

### 3. Pelacakan Pesanan & Konfirmasi Checkout (`/track` & `/order/success`)
| Cek Status Pesanan (`/track`) | Konfirmasi Pesanan (`/order/success`) |
| :---: | :---: |
| ![Cek Status Pesanan](./docs/screenshots/track-order.png) | ![Konfirmasi Pesanan](./docs/screenshots/order-success.png) |

### 4. Login Admin Bengkel (`/admin/login`)
Akses ke dashboard operasional bengkel (`/admin`) dilindungi autentikasi **Supabase Auth** untuk memantau pesanan masuk, status pembayaran Midtrans, mengunduh foto pelanggan via *signed URL*, serta memperbarui progres produksi dan nomor resi.

![Kalapaper — Login Admin Bengkel](./docs/screenshots/admin-login.png)

---

## Fitur Utama

- **Landing Page Editorial (`/`)**: Hero dengan video *auto-play* proses pembuatan zine A5 & A6 (`HeroProcessVideo`), panduan 3 langkah pemesanan, katalog produk dinamis dari tabel `products` Supabase (dengan *fallback* data default), galeri detail kertas & jahitan benang, serta footer kolofon penerbit indie.
- **Form Pemesanan Custom (`/order`)**:
  - **Ukuran & Halaman (Berbasis Kertas A4)**: Kombinasi ukuran `A6` (10,5 × 14,8 cm — ¼ A4, A4 dipotong dua lalu dilipat) / `A5` (14,8 × 21 cm — ½ A4, 1 lembar A4 dilipat dua) dan `24` / `32` halaman, dengan jumlah 1–20 eksemplar.
  - **4 Pilihan Warna Cover Bertekstur (220 gsm)**: *Kuning*, *Biru*, *Hijau*, dan *Merah Muda* (palet pastel Concorde / Linen) — masing-masing dengan warna benang jilid serasi.
  - **4 Tema Template Layout**: *Minimalist Editorial*, *Photo Walk / Travel*, *Couple / Anniversary*, dan *Film Strip*.
  - **Live Preview Cover Buku**: Menampilkan judul cover depan, teks kolofon belakang, ukuran, jumlah halaman, tema, serta kalkulasi total harga secara langsung.
  - **Unggah Foto Fleksibel & Auto-Hapus 7 Hari**: Upload multiple foto langsung ke private bucket **Supabase Storage (`customer-photos`)** (maks. 10 MB per foto; mendukung JPEG, PNG, WebP, HEIC) atau menyertakan tautan folder **Google Drive**. Foto di Supabase Storage **otomatis terhapus setelah 7 hari** melalui cron job `/api/cron/cleanup-photos` agar ruang penyimpanan tetap hemat.
  - **Checkout Midtrans Snap & Gratis Ongkir**: Terhubung ke `POST /api/checkout/midtrans` yang menyimpan pesanan ke Supabase dengan kode unik (`KLP-YYYYNNN`, contoh `KLP-2026001`), menerapkan **Gratis Ongkir ke Seluruh Indonesia (Rp 0)**, lalu mengarahkan pelanggan ke halaman pembayaran **Midtrans Snap** (QRIS, Virtual Account, E-Wallet, Kartu).
- **Webhook Pembayaran Midtrans (`POST /api/webhooks/midtrans`)**: Verifikasi `signature_key` **SHA-512** resmi Midtrans (`order_id + status_code + gross_amount + ServerKey`), normalisasi status (`settlement`, `capture`, `pending`, `expire`, `deny`, `cancel`), dan pembaruan otomatis `payment_status` serta `order_status` di Supabase.
- **Cek Status Pesanan Real-Time (`/track`)**: Pelacakan 6 tahap progres (*Menunggu Pembayaran → Pembayaran Diterima → Desain Layout → Proses Cetak & Jahit Tangan → Dikirim → Selesai*) melalui fungsi RPC `get_order_tracking` yang aman tanpa mengekspos email, nomor WhatsApp, maupun alamat pelanggan.
- **Admin Dashboard Bengkel (`/admin` & `/admin/login`)**: Dilindungi **Supabase Auth** untuk pencarian/filter pesanan, konfirmasi pembayaran 1-klik (*"Tandai Lunas (Midtrans)"*), pembaruan status produksi, nomor resi, catatan admin, dan pembuatan *signed URL* (aktif 15 menit) untuk mengunduh foto pelanggan.

---

## Katalog & Varian Harga

| Varian | Ukuran | Kapasitas Foto | Harga Satuan |
| :--- | :--- | :--- | ---: |
| **A6 Pocket Zine 24 Hal** | 10,5 × 14,8 cm (¼ A4) | 20–24 Foto | Rp89.000 |
| **A6 Pocket Zine 32 Hal** *(via `/order`)* | 10,5 × 14,8 cm (¼ A4) | 26–32 Foto | Rp109.000 |
| **A5 Pocket Zine 24 Hal** | 14,8 × 21 cm (½ A4) | 22–28 Foto | Rp129.000 |
| **A5 Pocket Zine 32 Hal** | 14,8 × 21 cm (½ A4) | 28–36 Foto | Rp159.000 |

> Spesifikasi standar seluruh varian: Cover **Concorde / Linen Pastel 220 gsm** (*Kuning*, *Biru*, *Hijau*, *Merah Muda*), kertas isi **Matte Double Side 120 gsm**, jilid **Jahit Benang Manual (Saddle-Stitched)**, **Gratis Ongkir ke Seluruh Indonesia**, estimasi **PO 3–5 hari kerja**. Seluruh ukuran dicetak dari lembar **A4** (`A5` = 1 lembar A4 dilipat dua; `A6` = A4 dipotong dua lalu dilipat).

---

## Tech Stack

- **Framework**: Next.js `16.4` (App Router + Turbopack) & React `19`
- **Bahasa**: TypeScript `5`
- **Styling & Tipografi**: Tailwind CSS `4`, Google Fonts (`Fraunces` & `Plus Jakarta Sans`), ikon `lucide-react`
- **Sistem Warna Editorial**: Ivory `#F5F2EB`, Off-White `#FAF8F3`, Pine `#1E4D36`, Turmeric `#E5A91A`, Charcoal `#2B2B2B`
- **Backend, Auth & Storage**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`, PostgreSQL + RLS + Private Storage Bucket)
- **Payment Gateway**: Midtrans Snap (`https://midtrans.com/`)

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
| `POST /api/checkout/midtrans` | Publik | Validasi custom order, simpan ke `orders` & `order_items`, lalu buat transaksi Snap Midtrans (`redirect_url`) |
| `POST /api/webhooks/midtrans` | Webhook | Verifikasi `signature_key` SHA-512 Midtrans dan sinkronisasi status pembayaran di Supabase |
| `GET /api/orders/track?code=...` | Publik | Ambil progres pesanan melalui RPC aman `get_order_tracking` tanpa data sensitif |
| `PATCH /api/admin/orders/[id]` | Admin Auth | Perbarui `order_status`, `payment_status`, `tracking_number`, dan `admin_notes` |
| `POST /api/admin/photos/signed-url` | Admin Auth | Buat *signed URL* & *direct download URL* (`Content-Disposition: attachment`) untuk foto di `customer-photos` |
| `GET /api/cron/cleanup-photos` | Cron / Admin | Auto-hapus file foto pelanggan berumur lebih dari **7 hari** di Supabase Storage (dijadwalkan di `vercel.json`) |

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
│   │   ├── midtrans.ts         # Helper Midtrans Snap API, verifikasi SHA-512, & mapping status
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
Salin [`.env.example`](./.env.example) menjadi `.env.local` lalu lengkapi kredensial Supabase dan Midtrans:
```bash
cp .env.example .env.local
```

| Variabel | Wajib | Keterangan |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_APP_URL` | Ya | Base URL aplikasi untuk redirect finish Midtrans & pelacakan (default lokal: `http://localhost:3000`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Ya | Project URL dari **Supabase Dashboard → Project Settings → API** |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Ya | Public anon key Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Ya | Service role key untuk API server (`/api/checkout/midtrans` & `/api/webhooks/midtrans`) |
| `MIDTRANS_IS_PRODUCTION` | Ya | Set `false` untuk mode **Sandbox** testing, atau `true` untuk **Production** |
| `MIDTRANS_SERVER_KEY` | Ya* | Server Key dari **Midtrans Dashboard → Settings → Access Keys** |
| `NEXT_MIDTRANS_CLIENT_KEY` | Opsional | Client Key Midtrans |

*\*Jika `MIDTRANS_SERVER_KEY` belum diisi, checkout berjalan dalam mode `preview` lokal menuju halaman konfirmasi `/order/success`. Jika Supabase belum dikonfigurasi, katalog publik tetap tampil memakai data default.*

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
4. *(Jika memperbarui dari skema warna cover lama)* Jalankan [`supabase/migrations/20261202_update_cover_colors.sql`](./supabase/migrations/20261202_update_cover_colors.sql) di **SQL Editor**.
5. *(Jika memperbarui dari payment provider lama)* Jalankan [`supabase/migrations/20261202_switch_to_midtrans.sql`](./supabase/migrations/20261202_switch_to_midtrans.sql) di **SQL Editor**.

### 4. Konfigurasi Pembayaran Midtrans
1. Masuk ke **Midtrans Dashboard** (Sandbox / Production) → **Settings → Access Keys**, salin `Server Key` ke `MIDTRANS_SERVER_KEY` pada `.env.local`.
2. Buka **Settings → Configuration → Payment Notification URL**, lalu arahkan ke `https://<domain-anda>/api/webhooks/midtrans`.
3. Pengaturan payload Snap dan verifikasi signature SHA-512 terisolasi di [`src/lib/midtrans.ts`](./src/lib/midtrans.ts).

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
