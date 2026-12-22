import type {
  BindingType,
  CatalogSeriesFilter,
  CoverColorId,
  CoverImageStyle,
  HardwareColorId,
  LayoutThemeId,
  OrderChannelId,
  OrderStatus,
  PageCount,
  PaymentStatus,
  Product,
  ProductCategory,
  ProductColorOption,
  ProductKind,
  ZinePageCount,
  ZineSize,
} from "@/types/database";

export const PRODUCT_CATEGORIES: Array<{
  id: ProductCategory;
  label: string;
  description: string;
}> = [
  {
    id: "photo_zine",
    label: "Stitch Zine",
    description: "Buku saku foto kustom jilid jahit benang manual",
  },
  {
    id: "archival_binder",
    label: "Archival Binder",
    description: "Album foto hardcover jilid baut buku atau 6-ring yang refillable",
  },
  {
    id: "refill_pack",
    label: "Refill Pack",
    description: "Cetak halaman foto isi ulang tambahan khusus pengguna Binder",
  },
  {
    id: "notebook",
    label: "Notebook & Jurnal",
    description: "Buku catatan & jurnal kertas bertekstur",
  },
  {
    id: "stationery",
    label: "Stationery",
    description: "Kartu pos, pembatas buku, dan perlengkapan tulis",
  },
  {
    id: "art_print",
    label: "Art Print",
    description: "Cetakan foto & ilustrasi kertas matte arsip",
  },
  {
    id: "gift_set",
    label: "Paket Hadiah",
    description: "Bundel kurasi hadiah siap kirim",
  },
];

export interface BindingTypeOption {
  id: BindingType;
  label: string;
  shortLabel: string;
  series: Exclude<CatalogSeriesFilter, "all">;
  tagline: string;
  specSummary: string;
  badges: string[];
  hasCover: boolean;
  hasHardwareColor: boolean;
  pageOptions: PageCount[];
}

export const BINDING_TYPES: BindingTypeOption[] = [
  {
    id: "saddle_stitch",
    label: "Saddle-Stitch Zine (Jahit Benang)",
    shortLabel: "Stitch Zine",
    series: "stitch_zine",
    tagline: "Jilid Jahit Benang · Ringkas, 24/32 Hal, sekali jadi",
    specSummary: "Jilid benang manual, ringan di saku, dibuka datar dengan nyaman",
    badges: ["Jahit Benang"],
    hasCover: true,
    hasHardwareColor: false,
    pageOptions: [24, 32],
  },
  {
    id: "post_bound_binder",
    label: "Post-Bound Archival Binder (Baut Buku)",
    shortLabel: "Post-Bound Binder",
    series: "binder",
    tagline: "Chicago Screw / Baut Buku · 40–60 Hal, hardcover, refillable",
    specSummary: "Bebas paper creep, buka rata, bisa tambah halaman kapan saja",
    badges: ["Hardcover", "Refillable"],
    hasCover: true,
    hasHardwareColor: true,
    pageOptions: [40, 60],
  },
  {
    id: "ring_binder_6",
    label: "6-Ring Binder (Jilid 6-Ring)",
    shortLabel: "6-Ring Binder",
    series: "binder",
    tagline: "Mekanisme 6-Ring · 40 Hal, hardcover, buka-tutup cepat",
    specSummary: "Bebas paper creep, buka rata 180°, susun ulang & tambah halaman praktis",
    badges: ["Hardcover", "Refillable"],
    hasCover: true,
    hasHardwareColor: false,
    pageOptions: [40],
  },
  {
    id: "refill_pack",
    label: "Refill Pack (Isi Ulang Saja)",
    shortLabel: "Refill Pack",
    series: "refill_pack",
    tagline: "Cetak halaman foto tambahan saja tanpa cover — khusus seri Binder",
    specSummary: "Khusus pengguna Binder Kalapaper · kertas matte 120 gsm siap pasang",
    badges: ["Refillable", "Tanpa Cover"],
    hasCover: false,
    hasHardwareColor: false,
    pageOptions: [20],
  },
];

export interface HardwareColorOption {
  id: HardwareColorId;
  name: string;
  shortName: string;
  hex: string;
  ringHex: string;
  description: string;
}

export const HARDWARE_COLORS: HardwareColorOption[] = [
  {
    id: "brass",
    name: "Brass (Kuningan)",
    shortName: "Brass",
    hex: "#B88A3B",
    ringHex: "#8C6523",
    description: "Nuansa kuningan hangat klasik, serasi dengan estetika editorial.",
  },
  {
    id: "silver",
    name: "Silver (Nikel)",
    shortName: "Silver",
    hex: "#C0C5C9",
    ringHex: "#8A9298",
    description: "Kilau logam nikel bersih, netral untuk semua warna cover pastel.",
  },
  {
    id: "matte_black",
    name: "Matte Black",
    shortName: "Matte Black",
    hex: "#262626",
    ringHex: "#111111",
    description: "Hitam doff modern dan tegas, menonjol di atas cover pastel.",
  },
];

export function normalizeBindingType(raw?: string | null): BindingType {
  const clean = (raw ?? "").trim().toLowerCase();
  if (
    clean === "post_bound_binder" ||
    clean.includes("post-bound") ||
    clean.includes("post bound") ||
    clean.includes("chicago") ||
    clean.includes("baut")
  ) {
    return "post_bound_binder";
  }
  if (
    clean === "ring_binder_6" ||
    clean.includes("6-ring") ||
    clean.includes("6 ring") ||
    clean.includes("ring binder")
  ) {
    return "ring_binder_6";
  }
  if (clean === "refill_pack" || clean.includes("refill") || clean.includes("isi ulang")) {
    return "refill_pack";
  }
  return "saddle_stitch";
}

export function getBindingTypeMeta(raw?: string | null): BindingTypeOption {
  const normalized = normalizeBindingType(raw);
  return BINDING_TYPES.find((b) => b.id === normalized) ?? BINDING_TYPES[0];
}

export function getHardwareColorMeta(
  id?: HardwareColorId | string | null
): HardwareColorOption {
  const clean = (id ?? "").trim().toLowerCase();
  return (
    HARDWARE_COLORS.find((h) => h.id === clean) ?? HARDWARE_COLORS[0]
  );
}

export function getCatalogSeriesForProduct(
  product?: Pick<Product, "binding_type" | "category"> | null
): Exclude<CatalogSeriesFilter, "all"> {
  if (!product) return "stitch_zine";
  const binding = normalizeBindingType(product.binding_type);
  if (binding === "refill_pack" || product.category === "refill_pack") {
    return "refill_pack";
  }
  if (
    binding === "post_bound_binder" ||
    binding === "ring_binder_6" ||
    product.category === "archival_binder"
  ) {
    return "binder";
  }
  return "stitch_zine";
}

export const PRODUCT_KINDS: Array<{
  id: ProductKind;
  label: string;
  description: string;
}> = [
  {
    id: "custom_photo_zine",
    label: "Custom Photo Zine",
    description: "Pelanggan pilih cover, tema layout, dan unggah foto",
  },
  {
    id: "custom_cover_only",
    label: "Kustom Teks / Cover Saja",
    description: "Pelanggan pilih warna cover & isi judul/catatan tanpa unggah foto",
  },
  {
    id: "standard_goods",
    label: "Produk Siap Kirim (Non-Custom)",
    description: "Pelanggan langsung pilih jumlah & alamat pengiriman",
  },
];

export function getProductCategoryLabel(category?: string | null): string {
  const clean = (category ?? "photo_zine").trim();
  const found = PRODUCT_CATEGORIES.find((c) => c.id === clean);
  if (found) return found.label;
  return clean
    .split(/[_-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function resolveProductKind(
  product?: Pick<Product, "product_kind"> | null
): ProductKind {
  if (
    product?.product_kind === "custom_cover_only" ||
    product?.product_kind === "standard_goods"
  ) {
    return product.product_kind;
  }
  return "custom_photo_zine";
}

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: "default-a6-24",
    slug: "a6-pocket-zine-24",
    name: "A6 Pocket Zine 24 Hal",
    category: "photo_zine",
    product_kind: "custom_photo_zine",
    size: "A6",
    dimensions_label: "10,5 × 14,8 cm",
    page_count: 24,
    photo_slot_count: "20–24 Foto",
    cover_paper: "Concorde / Linen 220 gsm",
    inner_paper: "Matte Double Side 120 gsm",
    binding_type: "saddle_stitch",
    price_idr: 89000,
    badge: "Favorit Pemula",
    description:
      "Ukuran ringkas seukuran saku (10,5 × 14,8 cm). Cocok untuk foto jalan-jalan akhir pekan, kado kecil, atau catatan perjalanan singkat.",
    is_active: true,
    sort_order: 1,
  },
  {
    id: "default-a5-24",
    slug: "a5-pocket-zine-24",
    name: "A5 Pocket Zine 24 Hal",
    category: "photo_zine",
    product_kind: "custom_photo_zine",
    size: "A5",
    dimensions_label: "14,8 × 21 cm",
    page_count: 24,
    photo_slot_count: "22–28 Foto",
    cover_paper: "Concorde / Linen 220 gsm",
    inner_paper: "Matte Double Side 120 gsm",
    binding_type: "saddle_stitch",
    price_idr: 129000,
    badge: "Paling Populer",
    description:
      "Format editorial klasik (14,8 × 21 cm) dengan ruang napas lega untuk detail foto film, teks cerita, dan spread panorama dua halaman.",
    is_active: true,
    sort_order: 2,
  },
  {
    id: "default-a5-32",
    slug: "a5-pocket-zine-32",
    name: "A5 Pocket Zine 32 Hal",
    category: "photo_zine",
    product_kind: "custom_photo_zine",
    size: "A5",
    dimensions_label: "14,8 × 21 cm",
    page_count: 32,
    photo_slot_count: "28–36 Foto",
    cover_paper: "Concorde / Linen 220 gsm",
    inner_paper: "Matte Double Side 120 gsm",
    binding_type: "saddle_stitch",
    price_idr: 159000,
    badge: "Edisi Lengkap",
    description:
      "Kapasitas maksimal untuk merangkum satu perjalanan panjang, perayaan anniversary, atau arsip foto tahunan dalam satu buku jilid tangan.",
    is_active: true,
    sort_order: 3,
  },
  // --- POST-BOUND ARCHIVAL BINDER (CHICAGO SCREW / BAUT BUKU) ---
  {
    id: "default-a6-post-40",
    slug: "a6-post-bound-binder-40",
    name: "A6 Post-Bound Binder 40 Hal",
    category: "archival_binder",
    product_kind: "custom_photo_zine",
    size: "A6",
    dimensions_label: "10,5 × 14,8 cm",
    page_count: 40,
    photo_slot_count: "36–44 Foto",
    cover_paper: "Hardcover Board berlapis Concorde / Linen 220 gsm",
    inner_paper: "Matte Double Side 120 gsm",
    binding_type: "post_bound_binder",
    price_idr: 119000,
    badge: "Hardcover",
    description:
      "Album saku hardcover dengan baut buku Chicago Screw (Brass, Silver, atau Matte Black). Bebas paper creep, buka rata, dan bisa tambah halaman kapan saja.",
    is_active: true,
    sort_order: 10,
  },
  {
    id: "default-a6-post-60",
    slug: "a6-post-bound-binder-60",
    name: "A6 Post-Bound Binder 60 Hal",
    category: "archival_binder",
    product_kind: "custom_photo_zine",
    size: "A6",
    dimensions_label: "10,5 × 14,8 cm",
    page_count: 60,
    photo_slot_count: "54–66 Foto",
    cover_paper: "Hardcover Board berlapis Concorde / Linen 220 gsm",
    inner_paper: "Matte Double Side 120 gsm",
    binding_type: "post_bound_binder",
    price_idr: 149000,
    badge: "Kapasitas Ekstra",
    description:
      "Hardcover saku berkapasitas besar 60 halaman dengan baut buku logam pilihan. Ideal untuk arsip liburan panjang yang tetap ringkas digenggam.",
    is_active: true,
    sort_order: 11,
  },
  {
    id: "default-a5-post-40",
    slug: "a5-post-bound-binder-40",
    name: "A5 Post-Bound Binder 40 Hal",
    category: "archival_binder",
    product_kind: "custom_photo_zine",
    size: "A5",
    dimensions_label: "14,8 × 21 cm",
    page_count: 40,
    photo_slot_count: "36–48 Foto",
    cover_paper: "Hardcover Board berlapis Concorde / Linen 220 gsm",
    inner_paper: "Matte Double Side 120 gsm",
    binding_type: "post_bound_binder",
    price_idr: 159000,
    badge: "Paling Populer",
    description:
      "Album arsip editorial A5 dengan hardcover papan tebal berlapis Concorde/Linen 220 gsm dan baut Chicago Screw. Bebas paper creep, buka rata, dan refillable.",
    is_active: true,
    sort_order: 12,
  },
  {
    id: "default-a5-post-60",
    slug: "a5-post-bound-binder-60",
    name: "A5 Post-Bound Binder 60 Hal",
    category: "archival_binder",
    product_kind: "custom_photo_zine",
    size: "A5",
    dimensions_label: "14,8 × 21 cm",
    page_count: 60,
    photo_slot_count: "54–72 Foto",
    cover_paper: "Hardcover Board berlapis Concorde / Linen 220 gsm",
    inner_paper: "Matte Double Side 120 gsm",
    binding_type: "post_bound_binder",
    price_idr: 189000,
    badge: "Edisi Arsip",
    description:
      "Kapasitas maksimal 60 halaman dalam format hardcover A5 berjilid baut buku. Dirancang untuk arsip keluarga, pre-wedding, dan proyek foto tahunan.",
    is_active: true,
    sort_order: 13,
  },
  // --- 6-RING BINDER (A6 / A5) ---
  {
    id: "default-a6-ring-40",
    slug: "a6-ring-binder-40",
    name: "A6 6-Ring Binder 40 Hal",
    category: "archival_binder",
    product_kind: "custom_photo_zine",
    size: "A6",
    dimensions_label: "10,5 × 14,8 cm",
    page_count: 40,
    photo_slot_count: "36–44 Foto",
    cover_paper: "Hardcover Board berlapis Concorde / Linen 220 gsm",
    inner_paper: "Matte Double Side 120 gsm",
    binding_type: "ring_binder_6",
    price_idr: 129000,
    badge: "Refillable",
    description:
      "Hardcover saku A6 dengan mekanisme 6-ring logam yang mudah dibuka-tutup untuk menyusun ulang foto atau menambah halaman baru kapan saja.",
    is_active: true,
    sort_order: 14,
  },
  {
    id: "default-a5-ring-40",
    slug: "a5-ring-binder-40",
    name: "A5 6-Ring Binder 40 Hal",
    category: "archival_binder",
    product_kind: "custom_photo_zine",
    size: "A5",
    dimensions_label: "14,8 × 21 cm",
    page_count: 40,
    photo_slot_count: "36–48 Foto",
    cover_paper: "Hardcover Board berlapis Concorde / Linen 220 gsm",
    inner_paper: "Matte Double Side 120 gsm",
    binding_type: "ring_binder_6",
    price_idr: 169000,
    badge: "Refillable",
    description:
      "Hardcover A5 berjilid 6-ring untuk tampilan terbuka rata 180° tanpa paper creep. Praktis untuk album bertumbuh yang terus diisi cerita baru.",
    is_active: true,
    sort_order: 15,
  },
  // --- REFILL PACK (CETAK ISI ULANG SAJA - TANPA COVER) ---
  {
    id: "default-a6-refill-20",
    slug: "a6-refill-pack-20",
    name: "A6 Refill Pack 20 Hal",
    category: "refill_pack",
    product_kind: "custom_photo_zine",
    size: "A6",
    dimensions_label: "10,5 × 14,8 cm",
    page_count: 20,
    photo_slot_count: "18–24 Foto",
    cover_paper: "Tanpa Cover (Halaman Isi Saja)",
    inner_paper: "Matte Double Side 120 gsm",
    binding_type: "refill_pack",
    price_idr: 45000,
    badge: "Isi Ulang",
    description:
      "Paket cetak 20 halaman isi tambahan ukuran A6 tanpa cover untuk pengguna Post-Bound atau 6-Ring Binder Kalapaper. Sudah dilubangi siap pasang.",
    is_active: true,
    sort_order: 20,
  },
  {
    id: "default-a5-refill-20",
    slug: "a5-refill-pack-20",
    name: "A5 Refill Pack 20 Hal",
    category: "refill_pack",
    product_kind: "custom_photo_zine",
    size: "A5",
    dimensions_label: "14,8 × 21 cm",
    page_count: 20,
    photo_slot_count: "18–24 Foto",
    cover_paper: "Tanpa Cover (Halaman Isi Saja)",
    inner_paper: "Matte Double Side 120 gsm",
    binding_type: "refill_pack",
    price_idr: 65000,
    badge: "Isi Ulang",
    description:
      "Paket cetak 20 halaman isi tambahan ukuran A5 tanpa cover untuk melengkapi album Archival Binder Anda. Kertas foto matte dua sisi 120 gsm siap pasang.",
    is_active: true,
    sort_order: 21,
  },
];

// Harga dinamis untuk seluruh kombinasi Ukuran (A6 / A5) & Halaman (24 / 32) Saddle-Stitch Zine
export const VARIANT_PRICING: Record<`${ZineSize}-${ZinePageCount}`, { name: string; price: number; photoRange: string; dimensions: string }> = {
  "A6-24": {
    name: "A6 Pocket Zine 24 Hal",
    price: 89000,
    photoRange: "20–24 Foto",
    dimensions: "10,5 × 14,8 cm",
  },
  "A6-32": {
    name: "A6 Pocket Zine 32 Hal",
    price: 109000,
    photoRange: "26–32 Foto",
    dimensions: "10,5 × 14,8 cm",
  },
  "A5-24": {
    name: "A5 Pocket Zine 24 Hal",
    price: 129000,
    photoRange: "22–28 Foto",
    dimensions: "14,8 × 21 cm",
  },
  "A5-32": {
    name: "A5 Pocket Zine 32 Hal",
    price: 159000,
    photoRange: "28–36 Foto",
    dimensions: "14,8 × 21 cm",
  },
};

export interface CoverColorOption {
  id: CoverColorId;
  name: string;
  hex: string;
  textHex: string;
  threadColor: string;
  paperNote: string;
}

export const COVER_COLORS: CoverColorOption[] = [
  {
    id: "kuning",
    name: "Kuning",
    hex: "#D4D49E",
    textHex: "#1E4D36",
    threadColor: "Benang Hijau Pinus",
    paperNote: "Concorde / Linen Pastel 220 gsm",
  },
  {
    id: "biru",
    name: "Biru",
    hex: "#8DCADA",
    textHex: "#1E4D36",
    threadColor: "Benang Hijau Pinus / Putih",
    paperNote: "Concorde / Linen Pastel 220 gsm",
  },
  {
    id: "hijau",
    name: "Hijau",
    hex: "#8EC69C",
    textHex: "#1E4D36",
    threadColor: "Benang Hijau Pinus / Krem",
    paperNote: "Concorde / Linen Pastel 220 gsm",
  },
  {
    id: "merah_muda",
    name: "Merah Muda",
    hex: "#DACFD8",
    textHex: "#1E4D36",
    threadColor: "Benang Hijau Pinus / Krem",
    paperNote: "Concorde / Linen Pastel 220 gsm",
  },
];

export interface LayoutThemeOption {
  id: LayoutThemeId;
  name: string;
  tagline: string;
  description: string;
  bestFor: string;
}

export const COVER_IMAGE_STYLES: Array<{
  id: CoverImageStyle;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: "none",
    label: "Tipografi Polos",
    shortLabel: "Polos",
    description: "Cover kertas bertekstur polos dengan judul editorial di depan.",
  },
  {
    id: "framed",
    label: "Foto Berbingkai (Tidak Full)",
    shortLabel: "Foto Berbingkai",
    description: "Satu foto pilihan dicetak berbingkai rapi dengan tepi warna kertas cover.",
  },
  {
    id: "full",
    label: "Foto Penuh (Full Bleed)",
    shortLabel: "Foto Full",
    description: "Foto pilihan memenuhi seluruh halaman cover depan dari tepi ke tepi.",
  },
];

export function getCoverImageStyleMeta(style?: CoverImageStyle | string | null) {
  return (
    COVER_IMAGE_STYLES.find((s) => s.id === style) ?? COVER_IMAGE_STYLES[0]
  );
}

export const LAYOUT_THEMES: LayoutThemeOption[] = [
  {
    id: "minimalist_editorial",
    name: "Minimalist Editorial",
    tagline: "Margin lega & tipografi tenang",
    description:
      "Satu foto fokus per halaman dengan ruang putih luas dan penomoran halaman ala majalah independen.",
    bestFor: "Portofolio, momen tenang, & arsip visual",
  },
  {
    id: "photo_walk",
    name: "Photo Walk / Travel",
    tagline: "Ritme dinamis & catatan lokasi",
    description:
      "Perpaduan foto penuh satu halaman, kolase dua frame, dan ruang catatan tanggal/kota di sudut halaman.",
    bestFor: "Perjalanan, liburan, & street photography",
  },
  {
    id: "couple_anniversary",
    name: "Couple / Anniversary",
    tagline: "Hangat, intim, & penuh cerita",
    description:
      "Komposisi romantis dengan halaman pembuka surat pendek dan kutipan kenangan di antara spread foto.",
    bestFor: "Hadiah pasangan, pre-wedding, & anniversary",
  },
  {
    id: "film_strip",
    name: "Film Strip",
    tagline: "Nuansa analog 35mm & contact sheet",
    description:
      "Bingkai bernuansa rol film analog lengkap dengan nomor frame dan susunan sekuensial yang nostalgik.",
    bestFor: "Foto kamera analog, disposable, & candid",
  },
];

export const ORDER_STATUS_STEPS: Array<{
  key: OrderStatus;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    key: "pending_payment",
    label: "Menunggu Pembayaran",
    shortLabel: "Menunggu Bayar",
    description: "Pesanan tercatat. Selesaikan pembayaran via DOKU agar segera masuk antrean.",
  },
  {
    key: "payment_received",
    label: "Pembayaran Diterima",
    shortLabel: "Dibayar",
    description: "Pembayaran terverifikasi. Tim Kalapaper sedang memeriksa kelengkapan foto Anda.",
  },
  {
    key: "layout_design",
    label: "Desain Layout",
    shortLabel: "Layout",
    description: "Foto sedang ditata sesuai tema pilihan, penyelarasan warna, dan pracetak kolofon.",
  },
  {
    key: "printing_stitching",
    label: "Proses Cetak & Jahit Tangan",
    shortLabel: "Cetak & Jahit",
    description: "Dicetak pada kertas matte 120 gsm, dilipat, dan dijahit benang manual (PO 2–3 hari).",
  },
  {
    key: "shipped",
    label: "Dikirim",
    shortLabel: "Dikirim",
    description: "Photo zine dikemas aman dengan amplop kraft & pelindung kaku, lalu diserahkan ke kurir.",
  },
  {
    key: "completed",
    label: "Selesai",
    shortLabel: "Selesai",
    description: "Photo zine telah tiba dan diterima dengan baik. Terima kasih telah mempercayakan ceritamu pada Kalapaper.",
  },
];

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; badgeClass: string }
> = {
  pending_payment: {
    label: "Menunggu Pembayaran",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-300",
  },
  paid: {
    label: "Lunas",
    badgeClass: "bg-primary text-on-primary border-ink/30",
  },
  expired: {
    label: "Kedaluwarsa",
    badgeClass: "bg-surface-soft text-ink border-hairline",
  },
  failed: {
    label: "Gagal",
    badgeClass: "bg-red-100 text-red-900 border-red-400",
  },
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string }
> = {
  pending_payment: {
    label: "Menunggu Pembayaran",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-300",
  },
  payment_received: {
    label: "Pembayaran Diterima",
    badgeClass: "bg-canvas-mint text-ink border-ink/30",
  },
  layout_design: {
    label: "Desain Layout",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-300",
  },
  printing_stitching: {
    label: "Proses Cetak & Jahit Tangan",
    badgeClass: "bg-surface-soft text-ink border-hairline",
  },
  shipped: {
    label: "Dikirim",
    badgeClass: "bg-primary text-on-primary border-ink/30",
  },
  completed: {
    label: "Selesai",
    badgeClass: "bg-ink text-on-dark border-ink",
  },
  cancelled: {
    label: "Dibatalkan",
    badgeClass: "bg-red-100 text-red-900 border-red-400",
  },
};

export interface OrderChannelOption {
  id: OrderChannelId;
  label: string;
  shortLabel: string;
  badgeClass: string;
  placeholderRef: string;
  isMarketplace: boolean;
}

export const ORDER_CHANNELS: OrderChannelOption[] = [
  {
    id: "doku",
    label: "Website (DOKU)",
    shortLabel: "Website",
    badgeClass: "bg-offwhite text-pine border-pine/30",
    placeholderRef: "KLP-...",
    isMarketplace: false,
  },
  {
    id: "midtrans",
    label: "Website (Midtrans)",
    shortLabel: "Website",
    badgeClass: "bg-offwhite text-pine border-pine/30",
    placeholderRef: "KLP-...",
    isMarketplace: false,
  },
  {
    id: "shopee",
    label: "Shopee",
    shortLabel: "Shopee",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-300",
    placeholderRef: "Contoh: 261204A8X9K2P",
    isMarketplace: true,
  },
  {
    id: "tokopedia",
    label: "Tokopedia",
    shortLabel: "Tokopedia",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-300",
    placeholderRef: "Contoh: INV/20261204/MPL/...",
    isMarketplace: true,
  },
  {
    id: "tiktok_shop",
    label: "TikTok Shop",
    shortLabel: "TikTok Shop",
    badgeClass: "bg-charcoal text-ivory border-charcoal",
    placeholderRef: "Contoh: 577123456789012",
    isMarketplace: true,
  },
  {
    id: "whatsapp",
    label: "WhatsApp / DM",
    shortLabel: "WhatsApp",
    badgeClass: "bg-canvas-mint text-ink border-ink/30",
    placeholderRef: "Opsional (mis. WA-0412)",
    isMarketplace: false,
  },
  {
    id: "offline",
    label: "Offline / Langsung",
    shortLabel: "Offline",
    badgeClass: "bg-ivory text-charcoal border-charcoal/30",
    placeholderRef: "Opsional (mis. POPUP-01)",
    isMarketplace: false,
  },
];

export const MANUAL_ORDER_CHANNELS: OrderChannelOption[] = ORDER_CHANNELS.filter(
  (c) => c.id !== "doku" && c.id !== "midtrans"
);

export function getOrderChannelMeta(
  provider?: string | null
): OrderChannelOption {
  const clean = (provider ?? "doku").trim().toLowerCase();
  const found = ORDER_CHANNELS.find((c) => c.id === clean);
  if (found) return found;
  return {
    id: "offline",
    label: clean
      .split(/[_-]+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" "),
    shortLabel: clean.toUpperCase(),
    badgeClass: "bg-ivory text-charcoal border-charcoal/30",
    placeholderRef: "Nomor referensi",
    isMarketplace: false,
  };
}

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

const LEGACY_COVER_COLOR_MAP: Record<string, CoverColorId> = {
  kuning_kunyit: "kuning",
  putih_gading: "kuning",
  hijau_pinus: "hijau",
  hitam_arang: "biru",
};

export const BUILT_IN_COVER_COLOR_IDS = new Set<string>([
  "kuning",
  "biru",
  "hijau",
  "merah_muda",
]);

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export function pickContrastTextOnCover(hex: string): "pine" | "ivory" {
  const clean = HEX_COLOR_REGEX.test(hex) ? hex.slice(1) : "D4D49E";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.52 ? "ivory" : "pine";
}

export function textOnCoverToHex(
  tone?: "pine" | "ivory" | "charcoal",
  coverHex = "#D4D49E"
): string {
  const resolved = tone ?? pickContrastTextOnCover(coverHex);
  if (resolved === "ivory") return "#FAF8F3";
  if (resolved === "charcoal") return "#2B2B2B";
  return "#1E4D36";
}

export function getDefaultProductColors(): ProductColorOption[] {
  return COVER_COLORS.map((c) => ({
    id: c.id,
    name: c.name,
    hex: c.hex,
    textOnCover: "pine",
    description: c.paperNote,
    image_url: null,
    in_stock: true,
  }));
}

export function sanitizeProductColorsInput(
  raw: unknown
): ProductColorOption[] | null {
  if (!Array.isArray(raw)) return null;
  const seen = new Set<string>();
  const cleaned: ProductColorOption[] = [];

  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const name = String(item.name ?? "").trim();
    if (!name) continue;

    const rawId = String(item.id ?? name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_")
      .replace(/^_+|_+$/g, "");
    const id = rawId || `warna_${cleaned.length + 1}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const rawHex = String(item.hex ?? "").trim();
    const hex = HEX_COLOR_REGEX.test(rawHex) ? rawHex.toUpperCase() : "#D4D49E";

    const rawTone = item.textOnCover;
    const textOnCover: "pine" | "ivory" | "charcoal" =
      rawTone === "ivory" || rawTone === "charcoal" || rawTone === "pine"
        ? rawTone
        : pickContrastTextOnCover(hex);

    const imageUrl =
      typeof item.image_url === "string" && item.image_url.trim().length > 0
        ? item.image_url.trim()
        : null;

    const description =
      typeof item.description === "string" && item.description.trim().length > 0
        ? item.description.trim()
        : undefined;

    cleaned.push({
      id,
      name: name.slice(0, 48),
      hex,
      textOnCover,
      ...(description ? { description } : {}),
      image_url: imageUrl,
      in_stock: item.in_stock !== false,
    });
  }

  return cleaned.length > 0 ? cleaned : null;
}

export function resolveProductColors(
  product?: Pick<Product, "available_colors"> | null
): ProductColorOption[] {
  const sanitized = sanitizeProductColorsInput(product?.available_colors);
  return sanitized ?? getDefaultProductColors();
}

export function isProductEffectivelyOutOfStock(
  product?: Pick<
    Product,
    "is_out_of_stock" | "available_colors" | "product_kind"
  > | null
): boolean {
  if (!product) return false;
  if (product.is_out_of_stock === true) return true;
  const kind = resolveProductKind(product);
  if (kind === "standard_goods") return false;
  const colors = resolveProductColors(product);
  return colors.length > 0 && colors.every((c) => c.in_stock === false);
}

export function getCoverColorMeta(
  id: CoverColorId | string,
  customColors?: ProductColorOption[] | null
): CoverColorOption {
  const mappedId = LEGACY_COVER_COLOR_MAP[id] ?? id;

  if (customColors && customColors.length > 0) {
    const matchedCustom = customColors.find((c) => c.id === mappedId);
    if (matchedCustom) {
      const builtIn = COVER_COLORS.find((c) => c.id === matchedCustom.id);
      return {
        id: matchedCustom.id,
        name: matchedCustom.name,
        hex: matchedCustom.hex,
        textHex: textOnCoverToHex(matchedCustom.textOnCover, matchedCustom.hex),
        threadColor: builtIn?.threadColor ?? "Benang Jahit Tangan Kalapaper",
        paperNote:
          matchedCustom.description ||
          builtIn?.paperNote ||
          "Concorde / Linen 220 gsm",
      };
    }
  }

  const builtIn = COVER_COLORS.find((c) => c.id === mappedId);
  if (builtIn) return builtIn;

  const cleanLabel = String(mappedId || "Cover Kustom")
    .split(/[_-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  return {
    id: mappedId,
    name: cleanLabel || "Cover Kustom",
    hex: "#D4D49E",
    textHex: "#1E4D36",
    threadColor: "Benang Jahit Tangan Kalapaper",
    paperNote: "Concorde / Linen 220 gsm",
  };
}

export function getLayoutThemeMeta(id: LayoutThemeId): LayoutThemeOption {
  return LAYOUT_THEMES.find((t) => t.id === id) ?? LAYOUT_THEMES[0];
}

export function buildVariantPricingMap(products?: Product[]) {
  const map: Record<
    `${ZineSize}-${ZinePageCount}`,
    { name: string; price: number; photoRange: string; dimensions: string }
  > = {
    "A6-24": { ...VARIANT_PRICING["A6-24"] },
    "A6-32": { ...VARIANT_PRICING["A6-32"] },
    "A5-24": { ...VARIANT_PRICING["A5-24"] },
    "A5-32": { ...VARIANT_PRICING["A5-32"] },
  };

  if (products && products.length > 0) {
    for (const p of products) {
      if (
        resolveProductKind(p) !== "custom_photo_zine" ||
        normalizeBindingType(p.binding_type) !== "saddle_stitch" ||
        (p.category && p.category !== "photo_zine")
      ) {
        continue;
      }
      const key = `${p.size}-${p.page_count}` as `${ZineSize}-${ZinePageCount}`;
      if (map[key]) {
        map[key] = {
          ...map[key],
          name: p.name,
          price: p.price_idr,
          photoRange: p.photo_slot_count,
          dimensions: p.dimensions_label || map[key].dimensions,
        };
      }
    }
  }

  return map;
}

export function findCatalogVariantProduct(
  products: Product[] | undefined,
  bindingType: BindingType,
  size: ZineSize,
  pageCount: number
): Product | null {
  const matchInList = (list: Product[]) =>
    list.find(
      (p) =>
        normalizeBindingType(p.binding_type) === bindingType &&
        p.size.toUpperCase() === size &&
        p.page_count === pageCount
    ) ?? null;

  if (products && products.length > 0) {
    const found = matchInList(products);
    if (found) return found;
  }

  return matchInList(DEFAULT_PRODUCTS);
}
