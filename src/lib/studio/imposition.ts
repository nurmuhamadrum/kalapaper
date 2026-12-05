import type {
  CoverLayoutConfig,
  DuplexPrintMode,
  LayoutThemeId,
  OrderItem,
  PageCount,
  PageLayoutConfig,
  PageTemplateId,
  PhotoFilterId,
  PhotoFitMode,
  PhotoOrientation,
  PhotoSlotConfig,
  PrintPaperMode,
  ZineLayoutConfig,
  ZineSize,
} from "@/types/database";

export interface StudioPhoto {
  id: string;
  name: string;
  url: string;
  source: "storage" | "zip" | "local";
  width?: number;
  height?: number;
  aspectRatio?: number;
  orientation?: PhotoOrientation;
}

export interface PhotoFilterOption {
  id: PhotoFilterId;
  label: string;
  shortLabel: string;
  description: string;
  css?: string;
}

/**
 * Katalog preset filter warna standar percetakan (kompensasi kertas matte 120 gsm,
 * penguatan CMYK, tonal film, hingga hitam-putih kontras tinggi).
 */
export const PHOTO_FILTERS: PhotoFilterOption[] = [
  {
    id: "none",
    label: "Normal (Asli)",
    shortLabel: "Normal",
    description: "Warna asli foto tanpa koreksi",
    css: undefined,
  },
  {
    id: "matte_bright",
    label: "Cerah Matte (+10%)",
    shortLabel: "Cerah Matte",
    description: "Kompensasi serapan tinta kertas matte agar tidak gelap",
    css: "brightness(1.1) contrast(1.06) saturate(1.06)",
  },
  {
    id: "vivid_cmyk",
    label: "Vivid Cetak",
    shortLabel: "Vivid",
    description: "Menguatkan saturasi & kontras untuk gamut cetak CMYK",
    css: "brightness(1.04) contrast(1.1) saturate(1.18)",
  },
  {
    id: "natural_soft",
    label: "Soft Editorial",
    shortLabel: "Soft",
    description: "Melembutkan bayangan keras, cocok untuk potret & pastel",
    css: "brightness(1.06) contrast(0.95) saturate(0.92)",
  },
  {
    id: "warm",
    label: "Warm Film",
    shortLabel: "Warm",
    description: "Nuansa hangat keemasan ala film analog Kodak Gold",
    css: "sepia(18%) saturate(1.12) contrast(1.03)",
  },
  {
    id: "cool_fuji",
    label: "Cool / Fuji Tone",
    shortLabel: "Cool",
    description: "Nuansa sejuk bersih untuk street, arsitektur, & lanskap",
    css: "brightness(1.03) contrast(1.05) saturate(0.96) hue-rotate(-6deg)",
  },
  {
    id: "bw",
    label: "B&W Klasik",
    shortLabel: "B&W",
    description: "Hitam putih standar dengan gradasi abu-abu seimbang",
    css: "grayscale(100%) contrast(1.08)",
  },
  {
    id: "bw_high",
    label: "B&W High Contrast",
    shortLabel: "B&W Kontras",
    description: "Hitam pekat & highlight tegas agar tidak datar di kertas matte",
    css: "grayscale(100%) contrast(1.26) brightness(1.03)",
  },
  {
    id: "sepia_vintage",
    label: "Sepia Klasik",
    shortLabel: "Sepia",
    description: "Nuansa foto arsip klasik bernuansa cokelat hangat",
    css: "sepia(55%) contrast(1.06) brightness(1.02) saturate(0.92)",
  },
];

export function getPhotoFilterMeta(filter?: PhotoFilterId | null): PhotoFilterOption {
  return PHOTO_FILTERS.find((f) => f.id === filter) ?? PHOTO_FILTERS[0];
}

export function getPhotoFilterCss(filter?: PhotoFilterId | null): string | undefined {
  return getPhotoFilterMeta(filter).css;
}

export function classifyOrientation(
  width: number,
  height: number
): PhotoOrientation {
  if (!width || !height) return "square";
  const ratio = width / height;
  if (ratio > 1.08) return "landscape";
  if (ratio < 0.92) return "portrait";
  return "square";
}

export function checkPhotoPrintResolution(
  photo: StudioPhoto | undefined,
  size: ZineSize,
  options?: { isPanorama?: boolean; zoom?: number }
): { isLowRes: boolean; detail?: string } {
  if (!photo?.width || !photo?.height) {
    return { isLowRes: false };
  }
  const zoomScale = (options?.zoom ?? 100) / 100;
  const effW = photo.width / zoomScale;
  const effH = photo.height / zoomScale;
  const effLong = Math.max(effW, effH);

  const isLowRes = options?.isPanorama
    ? size === "A5"
      ? effW < 1600
      : effW < 1150
    : size === "A5"
      ? effLong < 900
      : effLong < 650;

  return isLowRes
    ? { isLowRes: true, detail: `${photo.width}×${photo.height} px` }
    : { isLowRes: false };
}

export interface PageTemplateMeta {
  id: PageTemplateId;
  label: string;
  slotCount: number;
  description: string;
}

export const PAGE_TEMPLATES: PageTemplateMeta[] = [
  {
    id: "single_editorial",
    label: "Editorial 1 Foto",
    slotCount: 1,
    description: "Satu foto utama dengan margin lega & ruang caption di bawah.",
  },
  {
    id: "landscape_editorial",
    label: "Editorial Lanskap",
    slotCount: 1,
    description: "Foto horizontal tampil utuh di tengah halaman vertikal dengan ruang putih lega.",
  },
  {
    id: "full_bleed",
    label: "Penuh Halaman",
    slotCount: 1,
    description: "Foto memenuhi seluruh bidang halaman zine.",
  },
  {
    id: "two_stack",
    label: "2 Foto Bertumpuk",
    slotCount: 2,
    description: "Dua foto lanskap tersusun vertikal dalam satu halaman.",
  },
  {
    id: "two_grid",
    label: "2 Foto Berdampingan",
    slotCount: 2,
    description: "Dua foto potret sejajar kiri dan kanan.",
  },
  {
    id: "polaroid_note",
    label: "Bingkai Kenangan",
    slotCount: 1,
    description: "Foto dengan bingkai bawah lega dan catatan miring hangat.",
  },
  {
    id: "film_strip",
    label: "Strip Film 35mm",
    slotCount: 2,
    description: "Dua frame dalam bingkai negatif film analog bernomor.",
  },
  {
    id: "panorama_left",
    label: "Panorama Kiri",
    slotCount: 1,
    description: "Paruh kiri foto horizontal yang membentang 2 halaman spread.",
  },
  {
    id: "panorama_right",
    label: "Panorama Kanan",
    slotCount: 1,
    description: "Paruh kanan foto horizontal yang membentang 2 halaman spread.",
  },
  {
    id: "title_page",
    label: "Halaman Pembuka",
    slotCount: 0,
    description: "Judul edisi zine & pengantar di halaman pertama.",
  },
  {
    id: "quote_page",
    label: "Kata-Kata / Kutipan",
    slotCount: 0,
    description: "Halaman jeda berisi kutipan atau catatan cerita yang bisa diedit.",
  },
  {
    id: "closing_note",
    label: "Kolofon Penutup",
    slotCount: 0,
    description: "Catatan penutup & kredit cetakan tangan di halaman akhir.",
  },
  {
    id: "blank",
    label: "Halaman Kosong",
    slotCount: 0,
    description: "Halaman jeda bersih tanpa foto atau teks.",
  },
];

export function getSlotCountForTemplate(template: PageTemplateId): number {
  return PAGE_TEMPLATES.find((t) => t.id === template)?.slotCount ?? 1;
}

export function createDefaultSlot(
  photoId: string | null = null,
  fit: PhotoFitMode = "cover",
  filter: PhotoFilterId = "none"
): PhotoSlotConfig {
  return {
    photoId,
    zoom: 100,
    posX: 50,
    posY: 50,
    rotation: 0,
    filter,
    fit,
  };
}

export interface SaddleStitchSheet {
  /** 1 = lembar terluar dekat cover, N/4 = lembar tengah (centerfold) */
  sheetNumber: number;
  front: { left: number; right: number };
  back: { left: number; right: number };
}

/**
 * Menghitung imposisi saddle-stitch (jahit tengah) untuk buku 24 atau 32 halaman.
 * Rumus lembar k (0..S-1, S = N/4):
 * - Depan: [Kiri = N - 2k, Kanan = 1 + 2k]
 * - Belakang: [Kiri = 2 + 2k, Kanan = N - 1 - 2k]
 */
export function buildSaddleStitchSheets(pageCount: PageCount): SaddleStitchSheet[] {
  const sheetCount = pageCount / 4;
  const sheets: SaddleStitchSheet[] = [];

  for (let k = 0; k < sheetCount; k++) {
    sheets.push({
      sheetNumber: k + 1,
      front: {
        left: pageCount - 2 * k,
        right: 1 + 2 * k,
      },
      back: {
        left: 2 + 2 * k,
        right: pageCount - 1 - 2 * k,
      },
    });
  }

  return sheets;
}

export interface PhysicalPrintHalf {
  label: string;
  sheetNumber: number;
  leftPage: number;
  rightPage: number;
}

export interface PhysicalPrintSheet {
  key: string;
  sheetIndex: number;
  side: "front" | "back";
  label: string;
  pageWidthMm: number;
  pageHeightMm: number;
  orientation: "landscape" | "portrait";
  halves: PhysicalPrintHalf[];
}

export function getDefaultPaperMode(size: ZineSize): PrintPaperMode {
  return size === "A5" ? "a4_landscape" : "a4_portrait_2up";
}

export function getAllowedPaperModes(size: ZineSize): Array<{
  id: PrintPaperMode;
  label: string;
  detail: string;
}> {
  if (size === "A5") {
    return [
      {
        id: "a4_landscape",
        label: "A4 Landscape (297 × 210 mm)",
        detail: "Standar bengkel A5 — 1 lembar lipat per A4, langsung lipat & jahit.",
      },
    ];
  }

  return [
    {
      id: "a4_portrait_2up",
      label: "A4 Portrait 2-Up (210 × 297 mm)",
      detail: "Hemat kertas — 1 A4 isi 2 lipatan atas & bawah, lalu potong tengah.",
    },
    {
      id: "a5_precut",
      label: "A5 Landscape Pre-Cut (210 × 148 mm)",
      detail: "Untuk kertas A4 yang sudah dipotong dua sebelum masuk printer.",
    },
  ];
}

export interface PrinterGuide {
  paperLabel: string;
  scaleNote: string;
  marginNote: string;
  duplexFlip: string;
  postPrintSteps: string[];
}

export function getPrinterGuide(
  size: ZineSize,
  paperMode: PrintPaperMode
): PrinterGuide {
  if (size === "A5" || paperMode === "a4_landscape") {
    return {
      paperLabel: "A4 Landscape (297 × 210 mm)",
      scaleNote: "100% / Actual Size (Jangan Fit to Page)",
      marginNote: "None / 0 mm (Borderless jika printer mendukung)",
      duplexFlip: "Flip on Short Edge (Balik Sisi Pendek)",
      postPrintSteps: [
        "Tumpuk seluruh lembar berurutan (Lembar 1 paling luar, Lembar tengah paling dalam).",
        "Lipat dua memanjang di garis tengah & ratakan dengan bone folder.",
        "Tusuk 3 titik benang di punggung lipatan lalu jahit saddle-stitch manual.",
      ],
    };
  }

  if (paperMode === "a4_portrait_2up") {
    return {
      paperLabel: "A4 Portrait (210 × 297 mm)",
      scaleNote: "100% / Actual Size (Jangan Fit to Page)",
      marginNote: "None / 0 mm",
      duplexFlip: "Flip on Long Edge (Balik Sisi Panjang)",
      postPrintSteps: [
        "Potong lurus di garis putus horizontal tengah (148,5 mm) menjadi 2 lembar A5 per A4.",
        "Susun urutan sesuai nomor Lipatan (Lipatan 1 terluar, lipatan terakhir paling tengah).",
        "Gabungkan dengan cover, lipat di garis tengah vertikal, lalu tusuk 3 titik & jahit benang.",
      ],
    };
  }

  return {
    paperLabel: "A5 Landscape (210 × 148 mm)",
    scaleNote: "100% / Actual Size",
    marginNote: "None / 0 mm",
    duplexFlip: "Flip on Short Edge (Balik Sisi Pendek)",
    postPrintSteps: [
      "Tumpuk semua lembar A5 sesuai nomor Lipatan (1 paling luar, terakhir paling tengah).",
      "Gabungkan dengan cover, lipat tengah, dan jahit benang manual pada 3 titik punggung.",
    ],
  };
}

/**
 * Menyusun lembar fisik siap print berdasarkan mode kertas & mode duplex (Auto / Depan / Belakang).
 */
export function buildPhysicalPrintSheets(params: {
  pageCount: PageCount;
  size: ZineSize;
  paperMode: PrintPaperMode;
  duplexMode: DuplexPrintMode;
  reverseBackOrder?: boolean;
}): PhysicalPrintSheet[] {
  const {
    pageCount,
    size,
    paperMode: requestedPaperMode,
    duplexMode,
    reverseBackOrder = false,
  } = params;

  const paperMode: PrintPaperMode =
    size === "A5" ? "a4_landscape" : requestedPaperMode === "a4_landscape" ? "a4_portrait_2up" : requestedPaperMode;

  const foldSheets = buildSaddleStitchSheets(pageCount);
  const frontSheets: PhysicalPrintSheet[] = [];
  const backSheets: PhysicalPrintSheet[] = [];

  if (paperMode === "a4_portrait_2up") {
    const physicalCount = Math.ceil(foldSheets.length / 2);
    for (let i = 0; i < physicalCount; i++) {
      const top = foldSheets[i * 2];
      const bottom = foldSheets[i * 2 + 1];

      const frontHalves: PhysicalPrintHalf[] = [
        {
          label: `Lipatan ${top.sheetNumber}`,
          sheetNumber: top.sheetNumber,
          leftPage: top.front.left,
          rightPage: top.front.right,
        },
      ];
      const backHalves: PhysicalPrintHalf[] = [
        {
          label: `Lipatan ${top.sheetNumber}`,
          sheetNumber: top.sheetNumber,
          leftPage: top.back.left,
          rightPage: top.back.right,
        },
      ];

      if (bottom) {
        frontHalves.push({
          label: `Lipatan ${bottom.sheetNumber}`,
          sheetNumber: bottom.sheetNumber,
          leftPage: bottom.front.left,
          rightPage: bottom.front.right,
        });
        backHalves.push({
          label: `Lipatan ${bottom.sheetNumber}`,
          sheetNumber: bottom.sheetNumber,
          leftPage: bottom.back.left,
          rightPage: bottom.back.right,
        });
      }

      const lipatanNames = bottom
        ? `Lipatan ${top.sheetNumber} & ${bottom.sheetNumber}`
        : `Lipatan ${top.sheetNumber}`;

      frontSheets.push({
        key: `a4p-${i + 1}-front`,
        sheetIndex: i + 1,
        side: "front",
        label: `A4 #${i + 1} — Sisi Depan (${lipatanNames})`,
        pageWidthMm: 210,
        pageHeightMm: 297,
        orientation: "portrait",
        halves: frontHalves,
      });

      backSheets.push({
        key: `a4p-${i + 1}-back`,
        sheetIndex: i + 1,
        side: "back",
        label: `A4 #${i + 1} — Sisi Belakang (${lipatanNames})`,
        pageWidthMm: 210,
        pageHeightMm: 297,
        orientation: "portrait",
        halves: backHalves,
      });
    }
  } else {
    const isA5Precut = paperMode === "a5_precut";
    const pageWidthMm = isA5Precut ? 210 : 297;
    const pageHeightMm = isA5Precut ? 148 : 210;

    foldSheets.forEach((sheet, idx) => {
      const sheetTag = isA5Precut ? `A5 #${idx + 1}` : `A4 #${idx + 1}`;
      frontSheets.push({
        key: `sheet-${sheet.sheetNumber}-front`,
        sheetIndex: idx + 1,
        side: "front",
        label: `${sheetTag} — Sisi Depan (Hal ${sheet.front.left} | ${sheet.front.right})`,
        pageWidthMm,
        pageHeightMm,
        orientation: "landscape",
        halves: [
          {
            label: `Lipatan ${sheet.sheetNumber}`,
            sheetNumber: sheet.sheetNumber,
            leftPage: sheet.front.left,
            rightPage: sheet.front.right,
          },
        ],
      });

      backSheets.push({
        key: `sheet-${sheet.sheetNumber}-back`,
        sheetIndex: idx + 1,
        side: "back",
        label: `${sheetTag} — Sisi Belakang (Hal ${sheet.back.left} | ${sheet.back.right})`,
        pageWidthMm,
        pageHeightMm,
        orientation: "landscape",
        halves: [
          {
            label: `Lipatan ${sheet.sheetNumber}`,
            sheetNumber: sheet.sheetNumber,
            leftPage: sheet.back.left,
            rightPage: sheet.back.right,
          },
        ],
      });
    });
  }

  if (duplexMode === "front") {
    return frontSheets;
  }

  if (duplexMode === "back") {
    return reverseBackOrder ? [...backSheets].reverse() : backSheets;
  }

  // "all": selang-seling Depan 1, Belakang 1, Depan 2, Belakang 2, ...
  const interleaved: PhysicalPrintSheet[] = [];
  for (let i = 0; i < frontSheets.length; i++) {
    interleaved.push(frontSheets[i]);
    if (backSheets[i]) {
      interleaved.push(backSheets[i]);
    }
  }
  return interleaved;
}

export function naturalSortPhotos(a: StudioPhoto, b: StudioPhoto): number {
  return a.name.localeCompare(b.name, undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

function isLandscapePhoto(photo?: StudioPhoto | null): boolean {
  return photo?.orientation === "landscape";
}

function getThemeSingleTemplate(
  theme: LayoutThemeId,
  innerIndex: number,
  photo?: StudioPhoto | null
): PageTemplateId {
  if (isLandscapePhoto(photo)) {
    if (theme === "couple_anniversary") {
      return "polaroid_note";
    }
    return "landscape_editorial";
  }

  switch (theme) {
    case "photo_walk":
      return innerIndex % 2 === 0 ? "full_bleed" : "single_editorial";
    case "couple_anniversary":
      return "polaroid_note";
    case "film_strip":
      return "single_editorial";
    case "minimalist_editorial":
    default:
      return innerIndex % 5 === 4 ? "full_bleed" : "single_editorial";
  }
}

function getThemeDoubleTemplate(
  theme: LayoutThemeId,
  innerIndex: number,
  photoA?: StudioPhoto | null,
  photoB?: StudioPhoto | null
): PageTemplateId {
  if (theme === "film_strip") {
    return "film_strip";
  }

  // Jika ada foto horizontal, hindari 2 kolom berdampingan (two_grid) yang memotong sisi kiri/kanan
  if (isLandscapePhoto(photoA) || isLandscapePhoto(photoB)) {
    return "two_stack";
  }

  switch (theme) {
    case "photo_walk":
      return innerIndex % 2 === 0 ? "two_grid" : "two_stack";
    case "couple_anniversary":
      return "two_stack";
    case "minimalist_editorial":
    default:
      return "two_stack";
  }
}

export interface ThemeQuoteEntry {
  label: string;
  text: string;
}

export const THEME_QUOTES: Record<LayoutThemeId, ThemeQuoteEntry[]> = {
  minimalist_editorial: [
    {
      label: "Catatan Jeda",
      text: "Hal-hal kecil yang sempat kita lihat, lalu kita simpan pelan-pelan di atas kertas.",
    },
    {
      label: "Ruang Hening",
      text: "Tidak semua cerita butuh kalimat panjang; sebagian cukup diingat lewat cahaya dan jeda.",
    },
    {
      label: "Arsip Pagi",
      text: "Waktu berjalan lebih cepat dari ingatan, itulah sebabnya kita mencetaknya satu per satu.",
    },
    {
      label: "Lembar Berikutnya",
      text: "Setiap halaman menyimpan potongan hari yang pernah terasa biasa saja, namun kini berharga.",
    },
    {
      label: "Jejak Cahaya",
      text: "Di antara riuh keseharian, selalu ada sudut tenang yang layak dilihat kembali.",
    },
    {
      label: "Fragmen",
      text: "Yang tertinggal bukan sekadar gambar, melainkan suasana saat tombol rana ditekan.",
    },
    {
      label: "Jarak & Waktu",
      text: "Buku saku ini dibuat untuk dibuka pelan-pelan saat kita ingin mengingat ke mana saja kaki pernah melangkah.",
    },
    {
      label: "Edisi Terbatas",
      text: "Dicetak untuk satu cerita yang tidak ingin hilang di galeri ponsel.",
    },
  ],
  photo_walk: [
    {
      label: "Jeda Perjalanan",
      text: "Jalan kaki membawa kita melihat sudut kota yang selalu terlewat saat terburu-buru.",
    },
    {
      label: "Catatan Trotoar",
      text: "Setiap belokan punya cahayanya sendiri, menunggu untuk diperhatikan barang sebentar.",
    },
    {
      label: "Pemberhentian",
      text: "Bukan tentang seberapa jauh jaraknya, tapi berapa banyak cerita yang sempat kita temui di tengah jalan.",
    },
    {
      label: "Peta Kecil",
      text: "Langkah kaki, secangkir kopi di pinggir jalan, dan langit sore yang berganti warna.",
    },
    {
      label: "Catatan Kota",
      text: "Tempat-tempat baru selalu terasa akrab ketika kita memotretnya tanpa rencana.",
    },
    {
      label: "Menuju Sore",
      text: "Ketika bayangan mulai memanjang, jalan pulang sering kali menjadi bagian terbaik dari perjalanan.",
    },
    {
      label: "Luar Ruang",
      text: "Angin, suara kendaraan, dan obrolan singkat yang ikut terekam di antara frame foto.",
    },
    {
      label: "Jejak Langkah",
      text: "Semoga selalu ada alasan baru untuk keluar rumah dan membawa kamera.",
    },
  ],
  couple_anniversary: [
    {
      label: "Untuk Kita",
      text: "Terima kasih sudah tumbuh bersama lewat hari-hari yang sederhana sampai hari-hari yang penuh tawa.",
    },
    {
      label: "Di Antara Kita",
      text: "Pulang ternyata bukan selalu soal tempat, melainkan siapa yang berjalan di sebelah kita.",
    },
    {
      label: "Catatan Kecil",
      text: "Dari percakapan larut malam sampai perjalanan singkat akhir pekan, semuanya layak kita simpan.",
    },
    {
      label: "Berdua",
      text: "Banyak hal berubah seiring waktu, tetapi cara kita menertawakan hal-hal kecil selalu terasa sama.",
    },
    {
      label: "Surat Pendek",
      text: "Semoga bertahun-tahun lagi saat halaman ini dibuka, kita masih mengingat hangatnya hari ini.",
    },
    {
      label: "Satu Cerita",
      text: "Tidak harus selalu momen besar; hari biasa bersamamu pun selalu ingin kurekam.",
    },
    {
      label: "Janji Sederhana",
      text: "Mari mengumpulkan lebih banyak foto, cerita, dan perjalanan baru di halaman-halaman berikutnya.",
    },
    {
      label: "Kenangan Baik",
      text: "Disimpan di kertas agar suatu hari nanti bisa kita buka bersama sambil duduk santai.",
    },
  ],
  film_strip: [
    {
      label: "ROLL NOTE // 35MM",
      text: "Satu rol, tiga puluh enam kesempatan untuk menangkap momen yang tidak bisa diulang.",
    },
    {
      label: "CONTACT SHEET",
      text: "Kadang foto yang paling kita sukai justru muncul dari frame yang diambil tanpa banyak berpikir.",
    },
    {
      label: "EXPOSURE LOG",
      text: "Cahaya sore, sedikit grain, dan warna jujur apa adanya seperti saat kejadian.",
    },
    {
      label: "DARKROOM NOTE",
      text: "Menunggu hasil cuci cetak selalu mengajarkan kita untuk menikmati jeda sebelum melihat kenangan.",
    },
    {
      label: "SHUTTER 1/125",
      text: "Sepersekian detik yang membeku, lalu hidup kembali setiap kali lembar ini dibalik.",
    },
    {
      label: "FRAME BY FRAME",
      text: "Tidak ada tombol hapus pada film; setiap jepretan punya tempatnya sendiri.",
    },
    {
      label: "END OF ROLL",
      text: "Gulung film sampai habis, lalu susun ceritanya berurutan dari awal hingga akhir.",
    },
    {
      label: "ISO 400",
      text: "Untuk momen spontan, tawa mendadak, dan cahaya jalanan yang hangat.",
    },
  ],
};

export function getThemeQuote(
  theme: LayoutThemeId,
  index: number
): ThemeQuoteEntry {
  const list = THEME_QUOTES[theme] ?? THEME_QUOTES.minimalist_editorial;
  const safeIndex = Math.abs(index) % list.length;
  return list[safeIndex];
}

function isDefaultThemeQuote(text?: string): boolean {
  const normalized = text?.trim();
  if (!normalized) return false;
  return Object.values(THEME_QUOTES).some((entries) =>
    entries.some((entry) => entry.text === normalized)
  );
}

/**
 * Menerapkan tema baru ke seluruh halaman yang sudah ada TANPA menghapus
 * susunan foto, crop/zoom, fokus, rotasi, filter, caption manual, atau spread panorama.
 */
export function applyThemeToLayout(
  layout: ZineLayoutConfig,
  nextTheme: LayoutThemeId,
  photoMap: Record<string, StudioPhoto>
): ZineLayoutConfig {
  let quoteCursor = 0;

  const updatedPages: PageLayoutConfig[] = layout.pages.map((pg, idx) => {
    if (
      pg.template === "title_page" ||
      pg.template === "closing_note" ||
      pg.template === "blank" ||
      pg.template === "panorama_left" ||
      pg.template === "panorama_right"
    ) {
      return pg;
    }

    if (pg.template === "quote_page") {
      if (!pg.caption?.trim() || isDefaultThemeQuote(pg.caption)) {
        const nextQuote = getThemeQuote(nextTheme, quoteCursor++);
        return {
          ...pg,
          heading: nextQuote.label,
          caption: nextQuote.text,
        };
      }
      quoteCursor++;
      return pg;
    }

    if (pg.slots.length >= 2) {
      const photoA = pg.slots[0]?.photoId
        ? photoMap[pg.slots[0].photoId]
        : undefined;
      const photoB = pg.slots[1]?.photoId
        ? photoMap[pg.slots[1].photoId]
        : undefined;
      const nextTemplate = getThemeDoubleTemplate(nextTheme, idx, photoA, photoB);
      return {
        ...pg,
        template: nextTemplate,
      };
    }

    if (pg.slots.length === 1) {
      const photo = pg.slots[0]?.photoId
        ? photoMap[pg.slots[0].photoId]
        : undefined;
      const nextTemplate = getThemeSingleTemplate(nextTheme, idx, photo);
      const nextSlots = pg.slots.map((slot, sIdx) => {
        if (sIdx !== 0) return slot;
        return {
          ...slot,
          fit:
            nextTemplate === "landscape_editorial"
              ? ("contain" as const)
              : nextTemplate === "full_bleed"
                ? ("cover" as const)
                : isLandscapePhoto(photo) && nextTemplate === "polaroid_note"
                  ? ("contain" as const)
                  : slot.fit ?? ("cover" as const),
        };
      });

      return {
        ...pg,
        template: nextTemplate,
        slots: nextSlots,
      };
    }

    return pg;
  });

  return {
    ...layout,
    theme: nextTheme,
    pages: updatedPages,
    updatedAt: new Date().toISOString(),
  };
}

type PlannedInnerEntry =
  | { kind: "landscape_pair"; photos: [StudioPhoto, StudioPhoto] }
  | { kind: "landscape_single"; photos: [StudioPhoto] }
  | { kind: "portrait_single"; photos: [StudioPhoto] }
  | { kind: "portrait_pair"; photos: [StudioPhoto, StudioPhoto] }
  | { kind: "mixed_pair"; photos: [StudioPhoto, StudioPhoto] };

/**
 * Menghasilkan layout awal / auto-layout untuk seluruh halaman zine sesuai spesifikasi order:
 * - Foto horizontal (landscape) diprioritaskan 2 foto bertumpuk per halaman (two_stack / film_strip),
 *   dan tidak pernah dibuat full halaman.
 * - Jika kapasitas halaman masih longgar, sebagian pasangan landscape dipecah merata ke landscape_editorial
 *   dan halaman sisa diisi quote_page (kata-kata sesuai tema) yang disebar merata agar tidak ada halaman kosong.
 */
export function generateAutoLayout(
  item: OrderItem,
  photos: StudioPhoto[],
  existingCover?: Partial<CoverLayoutConfig>,
  overrideTheme?: LayoutThemeId
): ZineLayoutConfig {
  const theme = overrideTheme ?? item.layout_theme;
  const pageCount = item.page_count;
  const innerCount = pageCount - 2; // Hal 2..N-1
  const defaultPhotoFilter: PhotoFilterId =
    item.print_color_mode === "bw" ? "bw" : "none";

  const resolvedCoverImageStyle =
    existingCover?.imageStyle ?? item.cover_image_style ?? "none";
  const resolvedCoverPhotoId =
    existingCover?.photoId !== undefined
      ? existingCover.photoId
      : resolvedCoverImageStyle !== "none"
        ? (photos[0]?.id ?? null)
        : null;

  const cover: CoverLayoutConfig = {
    title: existingCover?.title ?? item.cover_title ?? "Untitled Story",
    subtitle: existingCover?.subtitle ?? "",
    colophon: existingCover?.colophon ?? item.colophon_text ?? "",
    coverColor: existingCover?.coverColor ?? item.cover_color,
    titleSize: existingCover?.titleSize ?? "md",
    titleAlign: existingCover?.titleAlign ?? "center",
    showLogo: existingCover?.showLogo ?? true,
    inkOnlyPrint: existingCover?.inkOnlyPrint ?? true,
    showFoldAndStitchMarks: existingCover?.showFoldAndStitchMarks ?? true,
    a6CoverCopies: existingCover?.a6CoverCopies ?? 1,
    imageStyle: resolvedCoverImageStyle,
    photoId: resolvedCoverPhotoId,
    imageZoom: existingCover?.imageZoom ?? 100,
    imagePosX: existingCover?.imagePosX ?? 50,
    imagePosY: existingCover?.imagePosY ?? 50,
    imageFilter: existingCover?.imageFilter ?? defaultPhotoFilter,
    imageTextTone: existingCover?.imageTextTone ?? "light",
    imageOverlay: existingCover?.imageOverlay ?? "soft",
  };

  // Tahap 1: Pasangkan foto landscape berdua per halaman sesuai urutan foto
  const used = new Array<boolean>(photos.length).fill(false);
  const planned: PlannedInnerEntry[] = [];

  for (let idx = 0; idx < photos.length; idx++) {
    if (used[idx]) continue;
    const photo = photos[idx];
    used[idx] = true;

    if (isLandscapePhoto(photo)) {
      let partnerIdx = -1;
      for (let j = idx + 1; j < photos.length; j++) {
        if (!used[j] && isLandscapePhoto(photos[j])) {
          partnerIdx = j;
          break;
        }
      }

      if (partnerIdx !== -1) {
        used[partnerIdx] = true;
        planned.push({
          kind: "landscape_pair",
          photos: [photo, photos[partnerIdx]],
        });
      } else {
        planned.push({
          kind: "landscape_single",
          photos: [photo],
        });
      }
    } else {
      planned.push({
        kind: "portrait_single",
        photos: [photo],
      });
    }
  }

  // Tahap 2: Bila total entri halaman melebihi jumlah halaman isi (innerCount),
  // gabungkan portrait_single menjadi 2-foto per halaman hingga muat
  while (planned.length > innerCount) {
    let firstIdx = -1;
    let secondIdx = -1;

    // Prioritaskan pasangan portrait_single yang bersebelahan
    for (let k = 0; k < planned.length - 1; k++) {
      if (
        planned[k].kind === "portrait_single" &&
        planned[k + 1].kind === "portrait_single"
      ) {
        firstIdx = k;
        secondIdx = k + 1;
        break;
      }
    }

    // Jika tidak bersebelahan, cari dua portrait_single mana saja
    if (firstIdx === -1) {
      for (let k = 0; k < planned.length; k++) {
        if (planned[k].kind === "portrait_single") {
          if (firstIdx === -1) {
            firstIdx = k;
          } else {
            secondIdx = k;
            break;
          }
        }
      }
    }

    if (firstIdx !== -1 && secondIdx !== -1) {
      const a = planned[firstIdx].photos[0];
      const b = planned[secondIdx].photos[0];
      planned[firstIdx] = { kind: "portrait_pair", photos: [a, b] };
      planned.splice(secondIdx, 1);
      continue;
    }

    // Cadangan terakhir: gabungkan landscape_single + portrait_single bila keduanya ada
    const lIdx = planned.findIndex((e) => e.kind === "landscape_single");
    const pIdx = planned.findIndex((e) => e.kind === "portrait_single");
    if (lIdx !== -1 && pIdx !== -1) {
      const first = Math.min(lIdx, pIdx);
      const second = Math.max(lIdx, pIdx);
      planned[first] = {
        kind: "mixed_pair",
        photos: [planned[first].photos[0], planned[second].photos[0]],
      };
      planned.splice(second, 1);
      continue;
    }

    break;
  }

  // Tahap 3: Jika halaman masih longgar, sebarkan foto & hindari semua menumpuk di depan:
  // cadangkan 2-4 jeda kutipan, lalu pecah sebagian pasangan landscape ke landscape_editorial
  if (photos.length > 0 && planned.length < innerCount) {
    const desiredQuoteReserve = Math.min(
      4,
      Math.max(2, Math.round(innerCount * 0.18))
    );
    const targetPhotoPages = Math.max(
      planned.length,
      innerCount - desiredQuoteReserve
    );

    let splitFromMiddleToggle = true;
    while (planned.length < targetPhotoPages) {
      const pairIndices: number[] = [];
      for (let idx = 0; idx < planned.length; idx++) {
        if (planned[idx].kind === "landscape_pair") {
          pairIndices.push(idx);
        }
      }
      if (pairIndices.length === 0) break;

      // Pilih pasangan secara bergantian dari tengah/tengah-akhir agar two_stack tetap tersebar merata
      const pickOrder = splitFromMiddleToggle
        ? Math.floor(pairIndices.length / 2)
        : pairIndices.length - 1;
      splitFromMiddleToggle = !splitFromMiddleToggle;

      const splitIdx = pairIndices[pickOrder];
      const entry = planned[splitIdx];
      if (entry.kind === "landscape_pair") {
        planned.splice(
          splitIdx,
          1,
          { kind: "landscape_single", photos: [entry.photos[0]] },
          { kind: "landscape_single", photos: [entry.photos[1]] }
        );
      }
    }
  }

  // Tahap 4: Susun final inner entries dengan menyisipkan halaman kata-kata (quote_page) secara merata
  const finalEntries: Array<PlannedInnerEntry | { kind: "quote" }> = [];
  if (photos.length > 0 && planned.length < innerCount) {
    const quotesNeeded = innerCount - planned.length;
    const quotePositions = new Set<number>();

    for (let q = 0; q < quotesNeeded; q++) {
      let target = Math.min(
        innerCount - 1,
        Math.max(1, Math.round(((q + 1) * innerCount) / (quotesNeeded + 1)))
      );
      if (quotePositions.has(target)) {
        for (let offset = 1; offset < innerCount; offset++) {
          if (
            target + offset < innerCount &&
            !quotePositions.has(target + offset)
          ) {
            target = target + offset;
            break;
          }
          if (target - offset >= 1 && !quotePositions.has(target - offset)) {
            target = target - offset;
            break;
          }
        }
      }
      quotePositions.add(target);
    }

    let photoIdx = 0;
    for (let slotIdx = 0; slotIdx < innerCount; slotIdx++) {
      if (quotePositions.has(slotIdx) || photoIdx >= planned.length) {
        finalEntries.push({ kind: "quote" });
      } else {
        finalEntries.push(planned[photoIdx++]);
      }
    }
  } else {
    for (let slotIdx = 0; slotIdx < innerCount; slotIdx++) {
      if (planned[slotIdx]) {
        finalEntries.push(planned[slotIdx]);
      }
    }
  }

  const pages: PageLayoutConfig[] = [];
  let quoteCursor = 0;

  // Halaman 1: Pembuka
  pages.push({
    pageNumber: 1,
    template: "title_page",
    slots: [],
    heading: cover.title,
    caption: cover.subtitle,
    showPageNumber: false,
  });

  // Halaman 2 .. N-1: Isi Foto & Halaman Kata-Kata
  for (let i = 0; i < innerCount; i++) {
    const pageNumber = i + 2;
    const entry = finalEntries[i];

    if (!entry) {
      // Hanya terjadi saat order masih 0 foto: siapkan slot foto siap pakai
      const emptyTpl = getThemeSingleTemplate(theme, i);
      pages.push({
        pageNumber,
        template: emptyTpl,
        slots: [createDefaultSlot(null, "cover", defaultPhotoFilter)],
        caption: "",
        showPageNumber: true,
      });
      continue;
    }

    if (entry.kind === "quote") {
      const q = getThemeQuote(theme, quoteCursor++);
      pages.push({
        pageNumber,
        template: "quote_page",
        slots: [],
        heading: q.label,
        caption: q.text,
        showPageNumber: true,
      });
      continue;
    }

    let template: PageTemplateId;
    let slots: PhotoSlotConfig[];

    switch (entry.kind) {
      case "landscape_pair":
      case "mixed_pair":
        template = theme === "film_strip" ? "film_strip" : "two_stack";
        slots = [
          createDefaultSlot(entry.photos[0].id, "cover", defaultPhotoFilter),
          createDefaultSlot(entry.photos[1].id, "cover", defaultPhotoFilter),
        ];
        break;

      case "landscape_single":
        template =
          theme === "couple_anniversary"
            ? "polaroid_note"
            : "landscape_editorial";
        slots = [
          createDefaultSlot(
            entry.photos[0].id,
            "contain",
            defaultPhotoFilter
          ),
        ];
        break;

      case "portrait_pair":
        template = getThemeDoubleTemplate(
          theme,
          i,
          entry.photos[0],
          entry.photos[1]
        );
        slots = [
          createDefaultSlot(entry.photos[0].id, "cover", defaultPhotoFilter),
          createDefaultSlot(entry.photos[1].id, "cover", defaultPhotoFilter),
        ];
        break;

      case "portrait_single":
      default:
        template = getThemeSingleTemplate(theme, i, entry.photos[0]);
        slots = [createDefaultSlot(entry.photos[0].id, "cover", defaultPhotoFilter)];
        break;
    }

    pages.push({
      pageNumber,
      template,
      slots,
      caption: "",
      showPageNumber: true,
    });
  }

  // Halaman N: Kolofon Penutup
  pages.push({
    pageNumber: pageCount,
    template: "closing_note",
    slots: [],
    heading: cover.title,
    caption: cover.colophon || "",
    showPageNumber: false,
  });

  return {
    version: 1,
    theme,
    paperMode: getDefaultPaperMode(item.size),
    showInnerFoldMarks: true,
    showGlobalPageNumbers: true,
    printSafeMarginMm: 0,
    cover,
    pages,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Menghasilkan daftar spread buku fisik untuk tampilan Editor Isi:
 * - Spread 0: [null, Hal 1]
 * - Spread 1..K: [Hal 2, Hal 3], [Hal 4, Hal 5], ..., [Hal N-2, Hal N-1]
 * - Spread akhir: [Hal N, null]
 */
export interface EditorSpread {
  index: number;
  label: string;
  leftPage: number | null;
  rightPage: number | null;
}

export function buildEditorSpreads(pageCount: PageCount): EditorSpread[] {
  const spreads: EditorSpread[] = [
    { index: 0, label: "Hal 1", leftPage: null, rightPage: 1 },
  ];

  let idx = 1;
  for (let p = 2; p < pageCount; p += 2) {
    spreads.push({
      index: idx++,
      label: `${p}–${p + 1}`,
      leftPage: p,
      rightPage: p + 1,
    });
  }

  spreads.push({
    index: idx,
    label: `Hal ${pageCount}`,
    leftPage: pageCount,
    rightPage: null,
  });

  return spreads;
}
