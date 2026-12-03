import type {
  CoverLayoutConfig,
  DuplexPrintMode,
  LayoutThemeId,
  OrderItem,
  PageCount,
  PageLayoutConfig,
  PageTemplateId,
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
    id: "title_page",
    label: "Halaman Pembuka",
    slotCount: 0,
    description: "Judul edisi zine & pengantar di halaman pertama.",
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

export function createDefaultSlot(photoId: string | null = null): PhotoSlotConfig {
  return {
    photoId,
    zoom: 100,
    posX: 50,
    posY: 50,
    rotation: 0,
    filter: "none",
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

function getThemeSingleTemplate(
  theme: LayoutThemeId,
  innerIndex: number
): PageTemplateId {
  switch (theme) {
    case "photo_walk":
      return innerIndex % 3 === 0 ? "full_bleed" : "single_editorial";
    case "couple_anniversary":
      return innerIndex % 2 === 0 ? "polaroid_note" : "single_editorial";
    case "film_strip":
      return innerIndex % 3 === 1 ? "full_bleed" : "single_editorial";
    case "minimalist_editorial":
    default:
      return innerIndex % 5 === 3 ? "full_bleed" : "single_editorial";
  }
}

function getThemeDoubleTemplate(
  theme: LayoutThemeId,
  innerIndex: number
): PageTemplateId {
  switch (theme) {
    case "film_strip":
      return "film_strip";
    case "photo_walk":
      return innerIndex % 2 === 0 ? "two_grid" : "two_stack";
    case "couple_anniversary":
      return "two_stack";
    case "minimalist_editorial":
    default:
      return innerIndex % 2 === 0 ? "two_stack" : "two_grid";
  }
}

/**
 * Menghasilkan layout awal / auto-layout untuk seluruh halaman zine sesuai spesifikasi order.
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

  const cover: CoverLayoutConfig = {
    title: existingCover?.title ?? item.cover_title ?? "Untitled Story",
    subtitle:
      existingCover?.subtitle ??
      (item.size === "A6" ? "Pocket Photo Zine" : "A5 Editorial Photo Zine"),
    colophon:
      existingCover?.colophon ??
      item.colophon_text ??
      "Dicetak dan dijilid benang secara manual di Bengkel Kalapaper.",
    coverColor: existingCover?.coverColor ?? item.cover_color,
    titleSize: existingCover?.titleSize ?? "md",
    titleAlign: existingCover?.titleAlign ?? "center",
    showLogo: existingCover?.showLogo ?? true,
    inkOnlyPrint: existingCover?.inkOnlyPrint ?? true,
    showFoldAndStitchMarks: existingCover?.showFoldAndStitchMarks ?? true,
    a6CoverCopies: existingCover?.a6CoverCopies ?? 1,
  };

  // Hitung halaman mana saja yang memakai template 2-foto agar semua foto pelanggan muat rapi
  const extraSlotsNeeded = Math.max(0, photos.length - innerCount);
  const doublePageIndexes = new Set<number>();

  if (theme === "film_strip" && photos.length >= innerCount) {
    // Film strip tetap memakai minimal separuh halaman berformat strip 2 frame
    const desiredDouble = Math.min(
      innerCount,
      Math.max(extraSlotsNeeded, Math.floor(innerCount / 2))
    );
    for (let i = 0; i < innerCount && doublePageIndexes.size < desiredDouble; i++) {
      if (i % 2 === 0) doublePageIndexes.add(i);
    }
    for (let i = 0; i < innerCount && doublePageIndexes.size < desiredDouble; i++) {
      doublePageIndexes.add(i);
    }
  } else if (extraSlotsNeeded > 0) {
    const capped = Math.min(innerCount, extraSlotsNeeded);
    const step = innerCount / capped;
    for (let j = 0; j < capped; j++) {
      const idx = Math.min(innerCount - 1, Math.floor(j * step + step / 2));
      doublePageIndexes.add(idx);
    }
    for (let i = 0; i < innerCount && doublePageIndexes.size < capped; i++) {
      doublePageIndexes.add(i);
    }
  }

  const pages: PageLayoutConfig[] = [];
  let cursor = 0;

  // Halaman 1: Pembuka
  pages.push({
    pageNumber: 1,
    template: "title_page",
    slots: [],
    heading: cover.title,
    caption: cover.subtitle,
    showPageNumber: false,
  });

  // Halaman 2 .. N-1: Isi Foto
  for (let i = 0; i < innerCount; i++) {
    const pageNumber = i + 2;
    const isDouble = doublePageIndexes.has(i);
    let template: PageTemplateId = isDouble
      ? getThemeDoubleTemplate(theme, i)
      : getThemeSingleTemplate(theme, i);

    let slotCount = getSlotCountForTemplate(template);

    // Jika sisa foto tinggal 1 tapi template jatahnya 2, turunkan ke 1 foto agar tidak ada bingkai kosong
    const remainingPhotos = photos.length - cursor;
    if (remainingPhotos === 1 && slotCount === 2) {
      template = getThemeSingleTemplate(theme, i);
      slotCount = 1;
    } else if (remainingPhotos <= 0 && photos.length > 0) {
      template = "blank";
      slotCount = 0;
    }

    const slots: PhotoSlotConfig[] = [];
    for (let s = 0; s < slotCount; s++) {
      const photo = photos[cursor] ?? null;
      if (photo) cursor += 1;
      slots.push(createDefaultSlot(photo ? photo.id : null));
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
    caption:
      cover.colophon ||
      "Dicetak pada kertas matte 120 gsm & dijilid tangan dengan benang pilihan di Bengkel Kalapaper.",
    showPageNumber: false,
  });

  return {
    version: 1,
    theme,
    paperMode: getDefaultPaperMode(item.size),
    showInnerFoldMarks: true,
    showGlobalPageNumbers: true,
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
