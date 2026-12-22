"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Columns2,
  ExternalLink,
  FileArchive,
  Grid,
  ImagePlus,
  Layers,
  Loader2,
  Maximize2,
  Printer,
  Redo2,
  RefreshCw,
  RotateCw,
  Save,
  Scissors,
  SlidersHorizontal,
  StickyNote,
  Trash2,
  Undo2,
  Upload,
} from "lucide-react";
import JSZip from "jszip";
import { AdminDropdown } from "@/components/AdminDropdown";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PrintSheetDocument, type ActivePrintJob } from "@/components/studio/PrintSheetDocument";
import { ZineCoverRenderer } from "@/components/studio/ZineCoverRenderer";
import { ZinePageRenderer } from "@/components/studio/ZinePageRenderer";
import {
  COVER_COLORS,
  COVER_IMAGE_STYLES,
  LAYOUT_THEMES,
  ORDER_STATUS_META,
  getBindingTypeMeta,
  getCoverImageStyleMeta,
  getHardwareColorMeta,
  getLayoutThemeMeta,
  getOrderChannelMeta,
  normalizeBindingType,
} from "@/lib/catalog";
import {
  PAGE_TEMPLATES,
  PHOTO_FILTERS,
  THEME_QUOTES,
  applyThemeToLayout,
  buildEditorSpreads,
  buildPhysicalPrintSheets,
  checkPhotoPrintResolution,
  classifyOrientation,
  createDefaultSlot,
  generateAutoLayout,
  getAllowedPaperModes,
  getPhotoFilterMeta,
  getPrintPageSide,
  getPrinterGuide,
  getSlotCountForTemplate,
  getThemeQuote,
  isLooseLeafBinding,
  naturalSortPhotos,
  type StudioPhoto,
} from "@/lib/studio/imposition";
import type {
  CoverColorId,
  CoverImageOverlay,
  CoverImageStyle,
  CoverTextTone,
  DuplexPrintMode,
  LayoutThemeId,
  Order,
  OrderItem,
  OrderStatus,
  PageLayoutConfig,
  PageTemplateId,
  PhotoFilterId,
  PhotoFitMode,
  PhotoSlotConfig,
  PrintPaperMode,
  ZineLayoutConfig,
} from "@/types/database";

interface SignedPhotoResponseItem {
  path: string;
  filename: string;
  signedUrl: string | null;
}

interface AdminPrintStudioClientProps {
  order: Order;
  items: OrderItem[];
  initialItem: OrderItem;
  adminEmail: string;
}

type StudioTab = "cover" | "spread" | "imposition";

const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif)$/i;

const VERTICAL_CROP_TEMPLATES = new Set<PageTemplateId>([
  "single_editorial",
  "full_bleed",
  "two_grid",
  "polaroid_note",
]);

function enrichPhotoWithDimensions(photo: StudioPhoto): Promise<StudioPhoto> {
  if (photo.orientation && photo.width && photo.height) {
    return Promise.resolve(photo);
  }
  return new Promise((resolve) => {
    const img = new window.Image();
    const timer = window.setTimeout(() => {
      resolve(photo);
    }, 12000);

    img.onload = () => {
      window.clearTimeout(timer);
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      if (width > 0 && height > 0) {
        resolve({
          ...photo,
          width,
          height,
          aspectRatio: width / height,
          orientation: classifyOrientation(width, height),
        });
      } else {
        resolve(photo);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(photo);
    };

    img.src = photo.url;
  });
}

async function enrichPhotosInBatches(
  list: StudioPhoto[],
  batchSize = 6
): Promise<StudioPhoto[]> {
  const result: StudioPhoto[] = [];
  for (let i = 0; i < list.length; i += batchSize) {
    const chunk = list.slice(i, i + batchSize);
    const enrichedChunk = await Promise.all(
      chunk.map((item) => enrichPhotoWithDimensions(item))
    );
    result.push(...enrichedChunk);
  }
  return result;
}

interface PhotoTrayThumbnailProps {
  photo: StudioPhoto;
  onDimensionsDetected: (photoId: string, width: number, height: number) => void;
}

function PhotoTrayThumbnail({
  photo,
  onDimensionsDetected,
}: PhotoTrayThumbnailProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="relative aspect-square bg-offwhite overflow-hidden">
      {!loaded && (
        <div className="absolute inset-0 bg-ivory animate-pulse pointer-events-none" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo.url}
        alt={photo.name}
        loading="lazy"
        decoding="async"
        onLoad={(e) => {
          setLoaded(true);
          if (
            !photo.orientation &&
            e.currentTarget.naturalWidth > 0 &&
            e.currentTarget.naturalHeight > 0
          ) {
            onDimensionsDetected(
              photo.id,
              e.currentTarget.naturalWidth,
              e.currentTarget.naturalHeight
            );
          }
        }}
        onError={() => setLoaded(true)}
        className={`w-full h-full object-cover pointer-events-none transition-opacity duration-200 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}

export function AdminPrintStudioClient({
  order,
  items,
  initialItem,
  adminEmail,
}: AdminPrintStudioClientProps) {
  const router = useRouter();
  const storageKey = `kalapaper_studio_layout_${initialItem.id}`;
  const bindingType = normalizeBindingType(initialItem.binding_type);
  const bindingMeta = getBindingTypeMeta(bindingType);
  const isLooseLeaf = isLooseLeafBinding(bindingType);
  const isPostBound = bindingType === "post_bound_binder";
  const isRingBinder = bindingType === "ring_binder_6";
  const isBinder = isPostBound || isRingBinder;
  const isRefillPack = bindingType === "refill_pack";
  const hardwareMeta = isPostBound
    ? getHardwareColorMeta(initialItem.hardware_color)
    : null;
  const isOrderBW = initialItem.print_color_mode === "bw";
  const defaultOrderFilter: PhotoFilterId = isOrderBW ? "bw" : "none";

  const [orderStatus, setOrderStatus] = useState<OrderStatus>(order.order_status);
  const [photos, setPhotos] = useState<StudioPhoto[]>([]);
  const [loadingPhotos, setLoadingPhotos] = useState<boolean>(
    initialItem.photo_source === "upload" && initialItem.photo_urls.length > 0
  );
  const [photoStatusText, setPhotoStatusText] = useState<string>("");

  const [layout, setLayout] = useState<ZineLayoutConfig>(() => {
    if (initialItem.layout_config) {
      return initialItem.layout_config;
    }
    return generateAutoLayout(initialItem, []);
  });

  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [loadedSavedDraft, setLoadedSavedDraft] = useState<boolean>(
    Boolean(initialItem.layout_config)
  );
  const [autoLayoutRunning, setAutoLayoutRunning] = useState<boolean>(false);
  const [preparingPrint, setPreparingPrint] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<StudioTab>(() =>
    normalizeBindingType(initialItem.binding_type) === "refill_pack"
      ? "spread"
      : "cover"
  );
  const [activeSpreadIndex, setActiveSpreadIndex] = useState<number>(0);
  const [selectedPageNumber, setSelectedPageNumber] = useState<number>(1);
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number | null>(0);
  const [showSafetyGuides, setShowSafetyGuides] = useState<boolean>(true);
  const [impositionFilter, setImpositionFilter] = useState<"all" | "front" | "back">("all");
  const [photoFilter, setPhotoFilter] = useState<"all" | "unused">("all");
  const [historyMeta, setHistoryMeta] = useState<{
    canUndo: boolean;
    canRedo: boolean;
  }>({ canUndo: false, canRedo: false });

  const [savingDraft, setSavingDraft] = useState<boolean>(false);
  const [updatingStatus, setUpdatingStatus] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Print Modal & Print Job State
  const [printModalKind, setPrintModalKind] = useState<"cover" | "pages" | null>(null);
  const [studioConfirm, setStudioConfirm] = useState<
    "re_auto_layout" | "mark_printing" | null
  >(null);
  const [duplexMode, setDuplexMode] = useState<DuplexPrintMode>("all");
  const [reverseBackOrder, setReverseBackOrder] = useState<boolean>(false);
  const [activePrintJob, setActivePrintJob] = useState<ActivePrintJob>(null);

  const objectUrlsRef = useRef<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const layoutRef = useRef<ZineLayoutConfig>(layout);
  const historyPastRef = useRef<ZineLayoutConfig[]>([]);
  const historyFutureRef = useRef<ZineLayoutConfig[]>([]);

  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);

  const applyLayoutChange = useCallback(
    (
      updater:
        | ZineLayoutConfig
        | ((prev: ZineLayoutConfig) => ZineLayoutConfig)
    ) => {
      const prev = layoutRef.current;
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (next === prev) return;

      const nextPast = [...historyPastRef.current, prev];
      if (nextPast.length > 25) nextPast.shift();
      historyPastRef.current = nextPast;
      historyFutureRef.current = [];
      layoutRef.current = next;
      setLayout(next);
      setIsDirty(true);
      setHistoryMeta({ canUndo: nextPast.length > 0, canRedo: false });
    },
    []
  );

  const handleUndo = useCallback(() => {
    if (historyPastRef.current.length === 0) return;
    const prevSnapshot =
      historyPastRef.current[historyPastRef.current.length - 1];
    const nextPast = historyPastRef.current.slice(0, -1);
    const nextFuture = [layoutRef.current, ...historyFutureRef.current].slice(
      0,
      25
    );
    historyPastRef.current = nextPast;
    historyFutureRef.current = nextFuture;
    layoutRef.current = prevSnapshot;
    setLayout(prevSnapshot);
    setIsDirty(true);
    setHistoryMeta({
      canUndo: nextPast.length > 0,
      canRedo: nextFuture.length > 0,
    });
  }, []);

  const handleRedo = useCallback(() => {
    if (historyFutureRef.current.length === 0) return;
    const [nextSnapshot, ...restFuture] = historyFutureRef.current;
    const nextPast = [...historyPastRef.current, layoutRef.current].slice(-25);
    historyPastRef.current = nextPast;
    historyFutureRef.current = restFuture;
    layoutRef.current = nextSnapshot;
    setLayout(nextSnapshot);
    setIsDirty(true);
    setHistoryMeta({
      canUndo: nextPast.length > 0,
      canRedo: restFuture.length > 0,
    });
  }, []);

  const spreads = useMemo(
    () => buildEditorSpreads(initialItem.page_count),
    [initialItem.page_count]
  );

  const handleSelectSpread = useCallback(
    (spreadIdx: number) => {
      const target = spreads[spreadIdx];
      if (!target) return;
      setActiveSpreadIndex(spreadIdx);
      const defaultPage = target.leftPage ?? target.rightPage ?? 1;
      setSelectedPageNumber(defaultPage);
      const pageObj = layoutRef.current.pages.find(
        (p) => p.pageNumber === defaultPage
      );
      setSelectedSlotIndex(pageObj && pageObj.slots.length > 0 ? 0 : null);
      setActiveTab("spread");
    },
    [spreads, setActiveTab]
  );

  // Peringatan sebelum menutup/refresh tab bila masih ada perubahan belum disimpan
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  // Shortcut keyboard Ctrl/Cmd+Z untuk Undo/Redo dan Panah Kiri/Kanan untuk pindah spread
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.metaKey || e.ctrlKey) {
        const key = e.key.toLowerCase();
        if (key === "z" && !e.shiftKey) {
          e.preventDefault();
          handleUndo();
        } else if ((key === "z" && e.shiftKey) || key === "y") {
          e.preventDefault();
          handleRedo();
        }
        return;
      }

      if (!e.altKey && activeTab === "spread" && !printModalKind) {
        if (e.key === "ArrowLeft" && activeSpreadIndex > 0) {
          e.preventDefault();
          handleSelectSpread(activeSpreadIndex - 1);
        } else if (
          e.key === "ArrowRight" &&
          activeSpreadIndex < spreads.length - 1
        ) {
          e.preventDefault();
          handleSelectSpread(activeSpreadIndex + 1);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    activeSpreadIndex,
    activeTab,
    handleRedo,
    handleSelectSpread,
    handleUndo,
    printModalKind,
    spreads.length,
  ]);

  const photoMap = useMemo(() => {
    const map: Record<string, StudioPhoto> = {};
    for (const p of photos) {
      map[p.id] = p;
    }
    return map;
  }, [photos]);

  const coverImageStyle: CoverImageStyle = layout.cover.imageStyle ?? "none";
  const coverPhoto =
    coverImageStyle !== "none" && layout.cover.photoId
      ? photoMap[layout.cover.photoId] ?? null
      : null;

  const usedPhotoPagesMap = useMemo(() => {
    const map: Record<string, number[]> = {};
    for (const pg of layout.pages) {
      for (const sl of pg.slots) {
        if (sl.photoId) {
          if (!map[sl.photoId]) map[sl.photoId] = [];
          map[sl.photoId].push(pg.pageNumber);
        }
      }
    }
    return map;
  }, [layout.pages]);

  const uniformSlotFilter = useMemo<PhotoFilterId | null>(() => {
    const allFilters = layout.pages.flatMap((pg) =>
      pg.slots.map((sl) => sl.filter)
    );
    if (allFilters.length === 0) return null;
    const first = allFilters[0];
    return allFilters.every((f) => f === first) ? first : null;
  }, [layout.pages]);

  const printPreflight = useMemo(() => {
    const emptySlotPages: number[] = [];
    let emptySlotsCount = 0;
    const lowResPages: number[] = [];
    let lowResSlotsCount = 0;

    for (const pg of layout.pages) {
      const isPanorama =
        pg.template === "panorama_left" || pg.template === "panorama_right";
      let hasEmpty = false;
      let hasLowRes = false;

      for (const sl of pg.slots) {
        if (!sl.photoId) {
          hasEmpty = true;
          emptySlotsCount += 1;
          continue;
        }
        const photo = photoMap[sl.photoId];
        if (photo) {
          const check = checkPhotoPrintResolution(photo, initialItem.size, {
            isPanorama,
            zoom: sl.zoom,
          });
          if (check.isLowRes) {
            hasLowRes = true;
            lowResSlotsCount += 1;
          }
        }
      }

      if (hasEmpty) emptySlotPages.push(pg.pageNumber);
      if (hasLowRes) lowResPages.push(pg.pageNumber);
    }

    return {
      emptySlotPages,
      emptySlotsCount,
      lowResPages,
      lowResSlotsCount,
    };
  }, [initialItem.size, layout.pages, photoMap]);

  const currentSpread = spreads[activeSpreadIndex] ?? spreads[0];

  const activePage = useMemo(() => {
    return (
      layout.pages.find((p) => p.pageNumber === selectedPageNumber) ??
      layout.pages[0]
    );
  }, [layout.pages, selectedPageNumber]);

  const selectedSlot: PhotoSlotConfig | null = useMemo(() => {
    if (!activePage || selectedSlotIndex === null) return null;
    return activePage.slots[selectedSlotIndex] ?? null;
  }, [activePage, selectedSlotIndex]);

  const registerBlobUrl = useCallback((url: string) => {
    objectUrlsRef.current.push(url);
  }, []);

  // Bersihkan blob URL saat unmount
  useEffect(() => {
    return () => {
      for (const u of objectUrlsRef.current) {
        URL.revokeObjectURL(u);
      }
      objectUrlsRef.current = [];
    };
  }, []);

  // Dengarkan afterprint untuk membersihkan print root
  useEffect(() => {
    const handleAfterPrint = () => {
      setActivePrintJob(null);
    };
    window.addEventListener("afterprint", handleAfterPrint);
    return () => window.removeEventListener("afterprint", handleAfterPrint);
  }, []);

  // Helper ekstrak ZIP (dipakai baik untuk ZIP pelanggan maupun upload lokal)
  const extractZipBlob = useCallback(
    async (blob: Blob, zipLabel: string): Promise<StudioPhoto[]> => {
      const zip = await JSZip.loadAsync(blob);
      const extracted: StudioPhoto[] = [];

      const entries = Object.values(zip.files);
      for (const entry of entries) {
        if (entry.dir) continue;
        const cleanPath = entry.name.replace(/\\/g, "/");
        if (
          cleanPath.startsWith("__MACOSX/") ||
          cleanPath.split("/").some((part) => part.startsWith("."))
        ) {
          continue;
        }
        if (!IMAGE_EXT_REGEX.test(cleanPath)) continue;

        const fileBlob = await entry.async("blob");
        const blobUrl = URL.createObjectURL(fileBlob);
        registerBlobUrl(blobUrl);

        const baseName = cleanPath.split("/").pop() || cleanPath;
        extracted.push({
          id: `zip::${zipLabel}::${cleanPath}`,
          name: baseName,
          url: blobUrl,
          source: "zip",
        });
      }

      return extracted.sort(naturalSortPhotos);
    },
    [registerBlobUrl]
  );

  // Inisialisasi awal: baca draft localStorage + muat foto pelanggan dari Supabase Storage (termasuk auto-unzip)
  useEffect(() => {
    let cancelled = false;

    async function initStudioAssets() {
      // Beri jeda microtask agar state update tidak sinkron di awal mount
      await Promise.resolve();
      if (cancelled) return;

      let localDraft: ZineLayoutConfig | null = null;
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          localDraft = JSON.parse(raw) as ZineLayoutConfig;
        }
      } catch {
        // abaikan parse error localStorage
      }

      const dbDraft = initialItem.layout_config ?? null;
      const dbTime = dbDraft?.updatedAt ? Date.parse(dbDraft.updatedAt) : 0;
      const localTime = localDraft?.updatedAt ? Date.parse(localDraft.updatedAt) : 0;

      let activeBaseline: ZineLayoutConfig | null = dbDraft;
      if (localDraft && (!dbDraft || localTime > dbTime)) {
        activeBaseline = localDraft;
        setLayout(localDraft);
        setLoadedSavedDraft(true);
        if (dbDraft && localTime > dbTime) {
          setIsDirty(true);
        }
      } else if (dbDraft) {
        setLoadedSavedDraft(true);
      }

      if (
        initialItem.photo_source === "upload" &&
        initialItem.photo_urls.length > 0
      ) {
        try {
          const res = await fetch("/api/admin/photos/signed-url", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ paths: initialItem.photo_urls }),
          });

          if (!res.ok) {
            throw new Error("Gagal mengambil URL foto pelanggan.");
          }

          const payload = (await res.json()) as {
            files?: SignedPhotoResponseItem[];
          };

          const collected: StudioPhoto[] = [];
          let zipCount = 0;

          for (const file of payload.files ?? []) {
            if (!file.signedUrl) continue;

            if (/\.zip$/i.test(file.filename)) {
              zipCount += 1;
              setPhotoStatusText(`Mengekstrak arsip ${file.filename}...`);
              const zipRes = await fetch(file.signedUrl);
              if (zipRes.ok) {
                const zipBlob = await zipRes.blob();
                const unzipped = await extractZipBlob(zipBlob, file.filename);
                collected.push(...unzipped);
              }
            } else if (IMAGE_EXT_REGEX.test(file.filename)) {
              collected.push({
                id: file.path,
                name: file.filename,
                url: file.signedUrl,
                source: "storage",
              });
            }
          }

          if (cancelled) return;

          const sorted = collected.sort(naturalSortPhotos);
          const loadedIdSet = new Set(sorted.map((p) => p.id));
          const hasMatchedPhotosInLayout = Boolean(
            activeBaseline?.pages.some((p) =>
              p.slots.some((s) => Boolean(s.photoId && loadedIdSet.has(s.photoId)))
            )
          );

          if (hasMatchedPhotosInLayout) {
            // Draft tersimpan sudah punya foto yang cocok: pakai lazy-load agar cepat & ringan
            setPhotos(sorted);
            setLoadedSavedDraft(true);
            setPhotoStatusText(
              zipCount > 0
                ? `${sorted.length} foto dimuat (ekstrak ${zipCount} arsip ZIP).`
                : `${sorted.length} foto dimuat (lazy loading aktif).`
            );
          } else if (sorted.length > 0) {
            // Pesanan baru / draft belum terpasang foto: ukur dimensi secara batch lalu auto-layout
            setPhotoStatusText(`Mendeteksi orientasi ${sorted.length} foto...`);
            const enriched = await enrichPhotosInBatches(sorted, 6);
            if (cancelled) return;

            setPhotos(enriched);
            setLoadedSavedDraft(false);
            setPhotoStatusText(
              zipCount > 0
                ? `${enriched.length} foto siap (termasuk ekstrak ${zipCount} arsip ZIP).`
                : `${enriched.length} foto siap.`
            );
            setLayout((prev) =>
              generateAutoLayout(initialItem, enriched, prev.cover, prev.theme)
            );
          } else {
            setPhotos(sorted);
          }
        } catch (err) {
          if (!cancelled) {
            setPhotoStatusText(
              err instanceof Error ? err.message : "Gagal memuat foto pelanggan."
            );
          }
        } finally {
          if (!cancelled) {
            setLoadingPhotos(false);
          }
        }
      } else {
        setLoadingPhotos(false);
      }
    }

    initStudioAssets();
    return () => {
      cancelled = true;
    };
  }, [extractZipBlob, initialItem, storageKey]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 4500);
  }, []);

  const handleAssignCoverPhoto = useCallback(
    (photoId: string | null) => {
      applyLayoutChange((prev) => ({
        ...prev,
        cover: {
          ...prev.cover,
          photoId,
          imageStyle:
            photoId && (!prev.cover.imageStyle || prev.cover.imageStyle === "none")
              ? "framed"
              : prev.cover.imageStyle ?? "none",
          imageFilter: prev.cover.imageFilter ?? defaultOrderFilter,
          imageZoom: prev.cover.imageZoom ?? 100,
          imagePosX: prev.cover.imagePosX ?? 50,
          imagePosY: prev.cover.imagePosY ?? 50,
          imageTextTone: prev.cover.imageTextTone ?? "light",
          imageOverlay: prev.cover.imageOverlay ?? "soft",
        },
      }));
      if (photoId) {
        showToast("Foto dipasang pada Cover Depan.");
      }
    },
    [applyLayoutChange, defaultOrderFilter, showToast]
  );

  const handleThumbnailDimensionsDetected = useCallback(
    (photoId: string, width: number, height: number) => {
      setPhotos((prev) =>
        prev.map((p) => {
          if (p.id !== photoId || p.orientation) return p;
          return {
            ...p,
            width,
            height,
            aspectRatio: width / height,
            orientation: classifyOrientation(width, height),
          };
        })
      );
    },
    []
  );

  const handleLocalFilesAdded = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setLoadingPhotos(true);
    setPhotoStatusText("Memproses file lokal...");

    try {
      const added: StudioPhoto[] = [];
      for (const file of Array.from(fileList)) {
        if (/\.zip$/i.test(file.name)) {
          const unzipped = await extractZipBlob(file, file.name);
          added.push(...unzipped);
        } else if (file.type.startsWith("image/") || IMAGE_EXT_REGEX.test(file.name)) {
          const url = URL.createObjectURL(file);
          registerBlobUrl(url);
          added.push({
            id: `local::${file.name}::${file.size}`,
            name: file.name,
            url,
            source: "local",
          });
        }
      }

      if (added.length === 0) {
        showToast("Tidak ada gambar JPG/PNG/WebP atau ZIP valid yang ditemukan.");
        return;
      }

      const enrichedAdded = await enrichPhotosInBatches(added, 6);

      const existingIds = new Set(photos.map((p) => p.id));
      const merged = [
        ...photos,
        ...enrichedAdded.filter((item) => !existingIds.has(item.id)),
      ].sort(naturalSortPhotos);

      setPhotos(merged);

      const loadedSet = new Set(merged.map((p) => p.id));
      const hasAnyMatched = layout.pages.some((p) =>
        p.slots.some((s) => Boolean(s.photoId && loadedSet.has(s.photoId)))
      );
      if (!hasAnyMatched) {
        applyLayoutChange((curr) =>
          generateAutoLayout(initialItem, merged, curr.cover, curr.theme)
        );
      }

      showToast(`${enrichedAdded.length} foto ditambahkan ke Bank Foto.`);
      setPhotoStatusText(`${enrichedAdded.length} file baru ditambahkan.`);
    } catch {
      showToast("Gagal membaca file lokal atau arsip ZIP.");
    } finally {
      setLoadingPhotos(false);
    }
  };

  const handleRemoveLocalPhoto = (photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
    applyLayoutChange((prev) => ({
      ...prev,
      pages: prev.pages.map((pg) => ({
        ...pg,
        slots: pg.slots.map((sl) =>
          sl.photoId === photoId ? { ...sl, photoId: null } : sl
        ),
      })),
    }));
  };

  const handleReAutoLayout = async (overrideTheme?: LayoutThemeId) => {
    if (photos.length === 0) {
      showToast("Belum ada foto di Bank Foto untuk di-layout otomatis.");
      return;
    }

    setAutoLayoutRunning(true);
    try {
      let readyPhotos = photos;
      if (photos.some((p) => !p.orientation)) {
        setPhotoStatusText("Mendeteksi orientasi foto untuk Auto-Layout...");
        readyPhotos = await enrichPhotosInBatches(photos, 6);
        setPhotos(readyPhotos);
        setPhotoStatusText(`${readyPhotos.length} foto siap.`);
      }

      const nextTheme = overrideTheme ?? layout.theme;
      const generated = generateAutoLayout(
        initialItem,
        readyPhotos,
        layout.cover,
        nextTheme
      );

      const nextLayout: ZineLayoutConfig = {
        ...generated,
        cover: layout.cover,
        paperMode: layout.paperMode,
        showInnerFoldMarks: layout.showInnerFoldMarks,
        showGlobalPageNumbers: layout.showGlobalPageNumbers,
        printSafeMarginMm: layout.printSafeMarginMm ?? 0,
      };

      applyLayoutChange(nextLayout);
      setLoadedSavedDraft(false);

      try {
        window.localStorage.setItem(storageKey, JSON.stringify(nextLayout));
      } catch {
        // abaikan error kuota storage
      }

      // Langsung arahkan ke spread isi Hal 2-3 bila sedang di Cover atau Hal 1 pembuka agar hasil langsung terlihat
      if (activeTab === "cover" || activeSpreadIndex === 0) {
        setActiveTab("spread");
        const firstInnerSpread = spreads[1] ?? spreads[0];
        if (firstInnerSpread) {
          setActiveSpreadIndex(firstInnerSpread.index);
          const firstInnerPageNum =
            firstInnerSpread.leftPage ?? firstInnerSpread.rightPage ?? 2;
          setSelectedPageNumber(firstInnerPageNum);
          const pageObj = nextLayout.pages.find(
            (p) => p.pageNumber === firstInnerPageNum
          );
          setSelectedSlotIndex(pageObj && pageObj.slots.length > 0 ? 0 : null);
        }
      }

      const twoPhotoPages = nextLayout.pages.filter(
        (pg) => pg.slots.length === 2
      ).length;
      const onePhotoPages = nextLayout.pages.filter(
        (pg) => pg.slots.length === 1
      ).length;
      const quotePages = nextLayout.pages.filter(
        (pg) => pg.template === "quote_page"
      ).length;
      showToast(
        `Auto-layout selesai (${twoPhotoPages} hal 2-foto, ${onePhotoPages} hal 1-foto, ${quotePages} hal kata-kata). Klik Simpan Draft untuk menyimpan.`
      );
    } finally {
      setAutoLayoutRunning(false);
    }
  };

  const handleApplyThemeToAllPages = async (targetTheme?: LayoutThemeId) => {
    setAutoLayoutRunning(true);
    try {
      let readyMap = photoMap;
      if (photos.length > 0 && photos.some((p) => !p.orientation)) {
        setPhotoStatusText("Menyelaraskan orientasi foto dengan tema...");
        const enriched = await enrichPhotosInBatches(photos, 6);
        setPhotos(enriched);
        const nextMap: Record<string, StudioPhoto> = {};
        for (const p of enriched) nextMap[p.id] = p;
        readyMap = nextMap;
        setPhotoStatusText(`${enriched.length} foto siap.`);
      }

      const nextTheme = targetTheme ?? layout.theme;
      const nextLayout = applyThemeToLayout(layoutRef.current, nextTheme, readyMap);
      applyLayoutChange(nextLayout);

      try {
        window.localStorage.setItem(storageKey, JSON.stringify(nextLayout));
      } catch {
        // abaikan error kuota storage
      }

      // Langsung arahkan ke spread isi Hal 2-3 bila sedang di Cover atau Hal 1 agar perubahan langsung terlihat
      if (activeTab === "cover" || activeSpreadIndex === 0) {
        setActiveTab("spread");
        const firstInnerSpread = spreads[1] ?? spreads[0];
        if (firstInnerSpread) {
          setActiveSpreadIndex(firstInnerSpread.index);
          const firstInnerPageNum =
            firstInnerSpread.leftPage ?? firstInnerSpread.rightPage ?? 2;
          setSelectedPageNumber(firstInnerPageNum);
          const pageObj = nextLayout.pages.find(
            (p) => p.pageNumber === firstInnerPageNum
          );
          setSelectedSlotIndex(pageObj && pageObj.slots.length > 0 ? 0 : null);
        }
      }

      const themeMeta = getLayoutThemeMeta(nextTheme);
      showToast(
        `Tema "${themeMeta.name}" diterapkan ke seluruh halaman (foto & editan tetap terjaga).`
      );
    } finally {
      setAutoLayoutRunning(false);
    }
  };

  const updateCover = <K extends keyof ZineLayoutConfig["cover"]>(
    key: K,
    value: ZineLayoutConfig["cover"][K]
  ) => {
    applyLayoutChange((prev) => {
      const nextCover = {
        ...prev.cover,
        [key]: value,
      };

      // Sinkronkan judul ke Halaman 1 (title_page) & penutup bila belum diubah manual
      const nextPages =
        key === "title"
          ? prev.pages.map((pg) => {
              if (
                pg.pageNumber === 1 &&
                pg.template === "title_page" &&
                (!pg.heading || pg.heading === prev.cover.title)
              ) {
                return { ...pg, heading: String(value) };
              }
              if (
                pg.pageNumber === initialItem.page_count &&
                pg.template === "closing_note" &&
                (!pg.heading || pg.heading === prev.cover.title)
              ) {
                return { ...pg, heading: String(value) };
              }
              return pg;
            })
          : prev.pages;

      return {
        ...prev,
        cover: nextCover,
        pages: nextPages,
      };
    });
  };

  const updatePage = (
    pageNumber: number,
    updater: (page: PageLayoutConfig) => PageLayoutConfig
  ) => {
    applyLayoutChange((prev) => ({
      ...prev,
      pages: prev.pages.map((pg) =>
        pg.pageNumber === pageNumber ? updater(pg) : pg
      ),
    }));
  };

  const handleChangeTemplate = (pageNumber: number, nextTemplate: PageTemplateId) => {
    const needed = getSlotCountForTemplate(nextTemplate);
    updatePage(pageNumber, (pg) => {
      const nextSlots: PhotoSlotConfig[] = [];
      for (let i = 0; i < needed; i++) {
        const existing = pg.slots[i];
        if (existing) {
          nextSlots.push({
            ...existing,
            fit:
              nextTemplate === "landscape_editorial"
                ? "contain"
                : nextTemplate === "full_bleed" ||
                    nextTemplate === "panorama_left" ||
                    nextTemplate === "panorama_right"
                  ? "cover"
                  : existing.fit,
          });
        } else {
          nextSlots.push(
            createDefaultSlot(
              null,
              nextTemplate === "landscape_editorial" ? "contain" : "cover",
              defaultOrderFilter
            )
          );
        }
      }
      const defaultQuote =
        nextTemplate === "quote_page" && !pg.caption?.trim()
          ? getThemeQuote(layout.theme, pageNumber)
          : null;

      return {
        ...pg,
        template: nextTemplate,
        slots: nextSlots,
        heading: defaultQuote ? defaultQuote.label : pg.heading,
        caption: defaultQuote ? defaultQuote.text : pg.caption,
      };
    });
    setSelectedSlotIndex(needed > 0 ? 0 : null);
  };

  const getPairedPanoramaPageNumber = useCallback(
    (pageNumber: number, template: PageTemplateId): number | null => {
      if (template === "panorama_left" && pageNumber + 1 <= initialItem.page_count) {
        return pageNumber + 1;
      }
      if (template === "panorama_right" && pageNumber - 1 >= 1) {
        return pageNumber - 1;
      }
      return null;
    },
    [initialItem.page_count]
  );

  const handleAssignPhotoToSlot = (
    pageNumber: number,
    slotIndex: number,
    photoId: string | null
  ) => {
    applyLayoutChange((prev) => {
      const targetPage = prev.pages.find((p) => p.pageNumber === pageNumber);
      const pairedNum = targetPage
        ? getPairedPanoramaPageNumber(pageNumber, targetPage.template)
        : null;

      return {
        ...prev,
        pages: prev.pages.map((pg) => {
          if (pg.pageNumber !== pageNumber && pg.pageNumber !== pairedNum) {
            return pg;
          }
          if (
            pg.pageNumber === pairedNum &&
            pg.template !== "panorama_left" &&
            pg.template !== "panorama_right"
          ) {
            return pg;
          }
          const idx = pg.pageNumber === pairedNum ? 0 : slotIndex;
          const nextSlots = [...pg.slots];
          const existing =
            nextSlots[idx] ?? createDefaultSlot(null, "cover", defaultOrderFilter);
          nextSlots[idx] = {
            ...existing,
            photoId,
            zoom: 100,
            posX: 50,
            posY: 50,
            rotation: 0,
            filter: !existing.photoId && isOrderBW ? "bw" : existing.filter,
            fit: pg.template === "landscape_editorial" ? "contain" : existing.fit,
          };
          return { ...pg, slots: nextSlots };
        }),
      };
    });
  };

  const handleUpdateSelectedSlot = (patch: Partial<PhotoSlotConfig>) => {
    if (selectedSlotIndex === null) return;
    applyLayoutChange((prev) => {
      const targetPage = prev.pages.find(
        (p) => p.pageNumber === selectedPageNumber
      );
      const pairedNum = targetPage
        ? getPairedPanoramaPageNumber(selectedPageNumber, targetPage.template)
        : null;

      return {
        ...prev,
        pages: prev.pages.map((pg) => {
          const isMain = pg.pageNumber === selectedPageNumber;
          const isPairedPanorama =
            pg.pageNumber === pairedNum &&
            (pg.template === "panorama_left" || pg.template === "panorama_right");

          if (!isMain && !isPairedPanorama) return pg;

          const idx = isMain ? selectedSlotIndex : 0;
          const nextSlots = [...pg.slots];
          const current = nextSlots[idx];
          if (!current) return pg;
          nextSlots[idx] = { ...current, ...patch };
          return { ...pg, slots: nextSlots };
        }),
      };
    });
  };

  const handleApplyFilterToAllSlots = (filter: PhotoFilterId) => {
    applyLayoutChange((prev) => ({
      ...prev,
      pages: prev.pages.map((pg) => ({
        ...pg,
        slots: pg.slots.map((sl) => ({ ...sl, filter })),
      })),
    }));
    showToast(
      `Filter "${getPhotoFilterMeta(filter).label}" diterapkan ke semua foto.`
    );
  };

  const handleSwapSlotsInActivePage = () => {
    if (!activePage || activePage.slots.length !== 2) return;
    updatePage(activePage.pageNumber, (pg) =>
      pg.slots.length === 2
        ? { ...pg, slots: [pg.slots[1], pg.slots[0]] }
        : pg
    );
    showToast("Posisi Slot 1 dan Slot 2 berhasil ditukar.");
  };

  const handleApplyLandscapeEditorialFix = (
    pageNumber: number,
    slotIndex: number
  ) => {
    updatePage(pageNumber, (pg) => {
      const keptPhotoId = pg.slots[slotIndex]?.photoId ?? pg.slots[0]?.photoId ?? null;
      return {
        ...pg,
        template: "landscape_editorial",
        slots: [
          {
            photoId: keptPhotoId,
            zoom: 100,
            posX: 50,
            posY: 50,
            rotation: 0,
            filter: pg.slots[slotIndex]?.filter ?? "none",
            fit: "contain",
          },
        ],
      };
    });
    setSelectedSlotIndex(0);
    showToast("Halaman diubah ke Editorial Lanskap (tampil utuh tanpa terpotong).");
  };

  const handleApplyPanoramaSpread = (
    leftPageNum: number,
    rightPageNum: number,
    photoId: string
  ) => {
    applyLayoutChange((prev) => ({
      ...prev,
      pages: prev.pages.map((pg) => {
        if (pg.pageNumber === leftPageNum) {
          return {
            ...pg,
            template: "panorama_left",
            slots: [createDefaultSlot(photoId, "cover", defaultOrderFilter)],
          };
        }
        if (pg.pageNumber === rightPageNum) {
          return {
            ...pg,
            template: "panorama_right",
            slots: [createDefaultSlot(photoId, "cover", defaultOrderFilter)],
          };
        }
        return pg;
      }),
    }));
    setSelectedSlotIndex(0);
    showToast(
      `Foto dibentangkan sebagai Panorama pada Halaman ${leftPageNum}–${rightPageNum}.`
    );
  };

  const handleSwapPages = (direction: -1 | 1) => {
    const targetNum = selectedPageNumber + direction;
    if (targetNum < 1 || targetNum > initialItem.page_count) return;

    applyLayoutChange((prev) => {
      const a = prev.pages.find((p) => p.pageNumber === selectedPageNumber);
      const b = prev.pages.find((p) => p.pageNumber === targetNum);
      if (!a || !b) return prev;

      const updatedPages = prev.pages.map((pg) => {
        if (pg.pageNumber === selectedPageNumber) {
          return { ...b, pageNumber: selectedPageNumber };
        }
        if (pg.pageNumber === targetNum) {
          return { ...a, pageNumber: targetNum };
        }
        return pg;
      });
      return { ...prev, pages: updatedPages };
    });
    setSelectedPageNumber(targetNum);
    const spreadForTarget = spreads.find(
      (sp) => sp.leftPage === targetNum || sp.rightPage === targetNum
    );
    if (spreadForTarget) {
      setActiveSpreadIndex(spreadForTarget.index);
    }
  };

  const handleSaveDraft = async () => {
    setSavingDraft(true);
    const snapshot: ZineLayoutConfig = {
      ...layout,
      updatedAt: new Date().toISOString(),
    };
    setLayout(snapshot);

    try {
      window.localStorage.setItem(storageKey, JSON.stringify(snapshot));
    } catch {
      // abaikan error kuota storage
    }

    try {
      const res = await fetch(`/api/admin/orders/${order.id}/layout`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderItemId: initialItem.id,
          layoutConfig: snapshot,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan draft.");
      }
      if (data.migrationRequired) {
        showToast(
          "Draft tersimpan sementara di browser ini (penyimpanan server belum siap)."
        );
      } else {
        setIsDirty(false);
        setLoadedSavedDraft(true);

        let movedToLayout = false;
        if (orderStatus === "payment_received") {
          try {
            const statusRes = await fetch(`/api/admin/orders/${order.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ order_status: "layout_design" }),
            });
            if (statusRes.ok) {
              setOrderStatus("layout_design");
              movedToLayout = true;
            }
          } catch {
            // Best-effort status progression; draft save still succeeded
          }
        }

        router.refresh();
        showToast(
          movedToLayout
            ? "Draft layout berhasil disimpan & status pesanan naik ke Desain Layout."
            : "Draft layout berhasil disimpan."
        );
      }
    } catch (err) {
      showToast(
        err instanceof Error
          ? `${err.message} (Tersimpan lokal di browser)`
          : "Draft tersimpan lokal di browser."
      );
    } finally {
      setSavingDraft(false);
    }
  };

  const handleMarkPrintingStatus = async () => {
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_status: "printing_stitching" }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memperbarui status.");
      }
      setOrderStatus("printing_stitching");
      showToast("Status pesanan diperbarui ke: Proses Cetak & Jahit Tangan.");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memperbarui status pesanan."
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleTriggerPrint = async (job: Exclude<ActivePrintJob, null>) => {
    setPreparingPrint(true);
    setActivePrintJob(job);
    setPrintModalKind(null);

    try {
      // Tunggu 2 frame agar #kalapaper-print-root ter-mount ke DOM
      await new Promise<void>((resolve) =>
        window.requestAnimationFrame(() =>
          window.requestAnimationFrame(() => resolve())
        )
      );

      const printImgs = Array.from(
        document.querySelectorAll<HTMLImageElement>("#kalapaper-print-root img")
      );

      if (printImgs.length > 0) {
        const waitAllImages = Promise.all(
          printImgs.map((img) => {
            if (img.complete && img.naturalWidth > 0) {
              return typeof img.decode === "function"
                ? img.decode().catch(() => {})
                : Promise.resolve();
            }
            return new Promise<void>((resolve) => {
              const done = () => resolve();
              img.addEventListener("load", done, { once: true });
              img.addEventListener("error", done, { once: true });
            });
          })
        );

        const timeoutPromise = new Promise<void>((resolve) =>
          window.setTimeout(resolve, 8000)
        );
        await Promise.race([waitAllImages, timeoutPromise]);
      }
    } finally {
      setPreparingPrint(false);
      window.print();
    }
  };

  const allowedPaperModes = useMemo(
    () => getAllowedPaperModes(initialItem.size, initialItem.binding_type),
    [initialItem.binding_type, initialItem.size]
  );

  const printerGuide = useMemo(
    () =>
      getPrinterGuide(
        initialItem.size,
        layout.paperMode,
        initialItem.binding_type,
        initialItem.hardware_color
      ),
    [
      initialItem.binding_type,
      initialItem.hardware_color,
      initialItem.size,
      layout.paperMode,
    ]
  );

  const previewPhysicalSheets = useMemo(() => {
    const all = buildPhysicalPrintSheets({
      pageCount: initialItem.page_count,
      size: initialItem.size,
      paperMode: layout.paperMode,
      duplexMode: "all",
      bindingType: initialItem.binding_type,
    });
    if (impositionFilter === "all") return all;
    return all.filter((s) => s.side === impositionFilter);
  }, [
    impositionFilter,
    initialItem.binding_type,
    initialItem.page_count,
    initialItem.size,
    layout.paperMode,
  ]);

  const pageMap = useMemo(() => {
    const map: Record<number, PageLayoutConfig> = {};
    for (const p of layout.pages) map[p.pageNumber] = p;
    return map;
  }, [layout.pages]);

  const spreadAspectClass =
    initialItem.size === "A6" ? "aspect-[210/148]" : "aspect-[297/210]";

  const usedPhotosCount = Object.keys(usedPhotoPagesMap).length;
  const unusedPhotosCount = Math.max(0, photos.length - usedPhotosCount);
  const filteredPhotos = useMemo(() => {
    if (photoFilter === "unused") {
      return photos.filter((p) => !(usedPhotoPagesMap[p.id]?.length));
    }
    return photos;
  }, [photoFilter, photos, usedPhotoPagesMap]);

  const orderStatusMeta = ORDER_STATUS_META[orderStatus];
  const orderChannelMeta = getOrderChannelMeta(order.payment_provider);
  const isExternalChannel = !["doku", "midtrans"].includes(
    (order.payment_provider || "doku").toLowerCase()
  );

  return (
    <>
      <div className="min-h-screen flex flex-col bg-ivory text-charcoal print:hidden">
        {/* TOP HEADER TOOLBAR */}
        <header className="sticky top-0 z-30 bg-offwhite border-b border-pine/20 px-4 py-2.5">
          <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/admin?order=${encodeURIComponent(order.id)}`}
                className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Admin Bengkel
              </Link>

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold bg-pine text-ivory px-2 py-1">
                  {order.order_code}
                </span>
                {isExternalChannel && (
                  <span
                    className={`text-[11px] font-mono font-bold px-2 py-0.5 border ${orderChannelMeta.badgeClass}`}
                    title={
                      order.payment_reference_id
                        ? `No. Pesanan ${orderChannelMeta.label}: ${order.payment_reference_id}`
                        : orderChannelMeta.label
                    }
                  >
                    {orderChannelMeta.shortLabel}
                    {order.payment_reference_id
                      ? ` · ${order.payment_reference_id}`
                      : ""}
                  </span>
                )}
                <span className="text-xs font-semibold text-pine">
                  {initialItem.product_name} ({initialItem.size} · {initialItem.page_count}{" "}
                  Hal · {initialItem.quantity} eks)
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-canvas-mint text-ink border border-ink/25 px-2 py-0.5 rounded-full">
                  <span>{bindingMeta.shortLabel}</span>
                  {hardwareMeta && (
                    <>
                      <span
                        className="w-2.5 h-2.5 rounded-full border shrink-0"
                        style={{
                          backgroundColor: hardwareMeta.hex,
                          borderColor: hardwareMeta.ringHex,
                        }}
                      />
                      <span>Baut {hardwareMeta.shortName}</span>
                    </>
                  )}
                </span>
                {isOrderBW && (
                  <span className="text-[11px] font-mono font-semibold bg-charcoal text-ivory px-2 py-0.5">
                    Hitam Putih (B&amp;W)
                  </span>
                )}
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 border ${orderStatusMeta.badgeClass}`}
                >
                  {orderStatusMeta.label}
                </span>
              </div>

              {items.length > 1 && (
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-muted">Item:</span>
                  {items.map((it, idx) => (
                    <Link
                      key={it.id}
                      href={`/admin/studio/${order.id}?item=${it.id}`}
                      className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold ${
                        it.id === initialItem.id
                          ? "bg-ink text-on-dark border-ink"
                          : "bg-canvas text-ink border-hairline hover:border-ink/40"
                      }`}
                    >
                      #{idx + 1} {it.size}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="hidden xl:inline text-[11px] text-muted mr-1">
                {adminEmail}
              </span>

              <div className="inline-flex items-center border border-pine/25 bg-ivory">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={!historyMeta.canUndo}
                  title="Undo (Ctrl/Cmd + Z)"
                  className="p-1.5 text-pine hover:bg-offwhite disabled:opacity-35 cursor-pointer border-r border-pine/20"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={!historyMeta.canRedo}
                  title="Redo (Ctrl/Cmd + Shift + Z)"
                  className="p-1.5 text-pine hover:bg-offwhite disabled:opacity-35 cursor-pointer"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={savingDraft}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs cursor-pointer disabled:opacity-60 transition-colors ${
                  isDirty
                    ? "jr-btn-green"
                    : "editorial-btn-secondary"
                }`}
              >
                {savingDraft ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                {isDirty ? "Simpan Draft •" : "Simpan Draft"}
              </button>

              {!isRefillPack && (
                <button
                  type="button"
                  onClick={() => setPrintModalKind("cover")}
                  className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Cover
                </button>
              )}

              <button
                type="button"
                onClick={() => setPrintModalKind("pages")}
                className="editorial-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs rounded-sm cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Isi Halaman
              </button>

              {orderStatus !== "printing_stitching" && (
                <button
                  type="button"
                  onClick={() => setStudioConfirm("mark_printing")}
                  disabled={updatingStatus}
                  className="jr-btn-green inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs cursor-pointer disabled:opacity-60"
                >
                  {updatingStatus ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  Tandai Cetak &amp; Jahit
                </button>
              )}
            </div>
          </div>
        </header>

        {/* TOAST STATUS & PRINT PREP */}
        {preparingPrint && (
          <div className="bg-primary text-on-primary border-b border-ink px-4 py-2 text-xs font-semibold text-center flex items-center justify-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Menyiapkan seluruh gambar resolusi penuh untuk dicetak...</span>
          </div>
        )}
        {toastMessage && (
          <div className="bg-pine text-ivory px-4 py-2 text-xs font-medium text-center border-b border-pine-dark">
            {toastMessage}
          </div>
        )}

        {/* MAIN 3-PANEL WORKSPACE */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[270px_1fr_320px] xl:grid-cols-[290px_1fr_340px] min-h-0">
          {/* PANEL KIRI: BANK FOTO PELANGGAN */}
          <aside className="bg-offwhite border-b lg:border-b-0 lg:border-r border-pine/20 flex flex-col min-h-[300px] lg:max-h-[calc(100vh-57px)]">
            <div className="p-3.5 border-b border-pine/15 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-sm font-bold text-pine">
                  Bank Foto ({photos.length})
                </h2>
                <span className="text-[11px] font-mono text-muted">
                  {usedPhotosCount} terpasang
                </span>
              </div>

              {initialItem.photo_source === "gdrive" && initialItem.gdrive_link && (
                <a
                  href={initialItem.gdrive_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="editorial-btn-secondary w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs rounded-sm"
                >
                  Buka Google Drive Pelanggan
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.length > 0) {
                    handleLocalFilesAdded(e.dataTransfer.files);
                  }
                }}
                className="border border-dashed border-pine/35 bg-ivory p-2.5 text-center space-y-1.5"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,.zip,application/zip"
                  className="hidden"
                  onChange={(e) => {
                    handleLocalFilesAdded(e.target.files);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 w-full py-1.5 px-2 bg-offwhite border border-pine/30 text-xs font-semibold text-pine hover:border-pine cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Tambah Foto / Arsip ZIP
                </button>
                <p className="text-[10px] text-muted leading-tight">
                  Tarik foto atau file .zip hasil unduhan Google Drive ke sini.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (loadedSavedDraft || isDirty) {
                    setStudioConfirm("re_auto_layout");
                  } else {
                    void handleReAutoLayout();
                  }
                }}
                disabled={photos.length === 0 || loadingPhotos || autoLayoutRunning}
                className="editorial-btn-primary w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs rounded-sm cursor-pointer disabled:opacity-50"
              >
                {autoLayoutRunning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                {autoLayoutRunning ? "Menyusun Layout..." : "Auto-Layout Semua Foto"}
              </button>

              {loadedSavedDraft && !isDirty && (
                <p className="text-[10px] text-muted bg-ivory border border-pine/15 px-2 py-1.5 leading-snug">
                  Memuat <strong>draft tersimpan</strong>. Klik tombol{" "}
                  <strong>Auto-Layout Semua Foto</strong> di atas jika ingin menyusun ulang
                  halaman.
                </p>
              )}

              {initialItem.customer_notes?.trim() && (
                <div className="bg-canvas-mint border border-ink/25 rounded-[12px] p-2.5 space-y-1 text-[11px]">
                  <p className="font-semibold text-ink flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
                    <StickyNote className="w-3.5 h-3.5" />
                    Catatan Pelanggan
                  </p>
                  <p className="text-charcoal/90 leading-snug whitespace-pre-line">
                    {initialItem.customer_notes}
                  </p>
                </div>
              )}

              {photoStatusText && (
                <p className="text-[11px] text-pine/80 flex items-center gap-1.5">
                  {loadingPhotos && <Loader2 className="w-3 h-3 animate-spin shrink-0" />}
                  <span>{photoStatusText}</span>
                </p>
              )}
            </div>

            {photos.length > 0 && (
              <div className="px-3 pt-2.5 grid grid-cols-2 gap-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPhotoFilter("all")}
                  className={`py-1 font-semibold border cursor-pointer ${
                    photoFilter === "all"
                      ? "bg-pine text-ivory border-pine"
                      : "bg-ivory text-charcoal border-pine/20 hover:border-pine"
                  }`}
                >
                  Semua ({photos.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoFilter("unused")}
                  className={`py-1 font-semibold border cursor-pointer ${
                    photoFilter === "unused"
                      ? "bg-primary text-on-primary border-ink"
                      : "bg-canvas text-ink border-hairline hover:border-ink/40"
                  }`}
                >
                  Belum Pakai ({unusedPhotosCount})
                </button>
              </div>
            )}

            {/* Grid Thumbnail Foto */}
            <div className="flex-1 overflow-y-auto p-3">
              {loadingPhotos && photos.length === 0 ? (
                <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-muted">
                  <Loader2 className="w-5 h-5 animate-spin text-pine" />
                  <span>Memuat &amp; mengekstrak foto...</span>
                </div>
              ) : photos.length === 0 ? (
                <div className="py-8 text-center space-y-3 px-3 border border-dashed border-pine/25 bg-offwhite/60">
                  <ImagePlus className="w-7 h-7 mx-auto text-pine/50" />
                  <p className="text-xs text-muted leading-relaxed">
                    Belum ada foto dimuat. Muat foto pelanggan (JPG/PNG/WebP) atau file{" "}
                    <strong>.zip</strong> langsung dari komputer untuk mulai auto-layout.
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="editorial-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] rounded-sm cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Pilih Foto / ZIP dari Komputer
                  </button>
                </div>
              ) : filteredPhotos.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted px-3">
                  Semua foto di Bank Foto sudah terpasang ke halaman.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {filteredPhotos.map((photo) => {
                    const pagesUsing = usedPhotoPagesMap[photo.id] ?? [];
                    const isUsedOnCover =
                      coverImageStyle !== "none" && layout.cover.photoId === photo.id;
                    const isUsed = pagesUsing.length > 0 || isUsedOnCover;
                    const trayRes = checkPhotoPrintResolution(
                      photo,
                      initialItem.size
                    );
                    return (
                      <div
                        key={photo.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/kalapaper-photo-id", photo.id);
                        }}
                        onClick={() => {
                          if (activeTab === "cover") {
                            handleAssignCoverPhoto(photo.id);
                            return;
                          }
                          if (
                            activeTab === "spread" &&
                            selectedSlotIndex !== null
                          ) {
                            handleAssignPhotoToSlot(
                              selectedPageNumber,
                              selectedSlotIndex,
                              photo.id
                            );
                          }
                        }}
                        title={
                          activeTab === "cover"
                            ? "Klik untuk pasang sebagai Foto Cover Depan"
                            : activeTab === "spread" && selectedSlotIndex !== null
                              ? `Klik untuk pasang ke Hal ${selectedPageNumber} Slot ${selectedSlotIndex + 1}`
                              : photo.name
                        }
                        className={`group relative border bg-ivory overflow-hidden cursor-grab active:cursor-grabbing ${
                          isUsed ? "border-pine/50" : "border-pine/20 hover:border-pine"
                        }`}
                      >
                        <PhotoTrayThumbnail
                          key={photo.url}
                          photo={photo}
                          onDimensionsDetected={handleThumbnailDimensionsDetected}
                        />

                        <div className="px-1.5 py-1 flex items-center justify-between gap-1 bg-offwhite border-t border-pine/10">
                          <span className="truncate text-[10px] font-mono text-charcoal/80">
                            {photo.name}
                          </span>
                          {photo.source === "zip" && (
                            <FileArchive className="w-3 h-3 text-pine/60 shrink-0" />
                          )}
                        </div>

                        {isUsed && (
                          <span className="absolute top-1 left-1 bg-pine text-ivory text-[9px] font-mono font-bold px-1.5 py-0.5">
                            {isUsedOnCover && pagesUsing.length > 0
                              ? `Cover · Hal ${pagesUsing.join(",")}`
                              : isUsedOnCover
                                ? "Cover"
                                : `Hal ${pagesUsing.join(",")}`}
                          </span>
                        )}

                        {trayRes.isLowRes && (
                          <span
                            title={`Resolusi kecil untuk cetak (${trayRes.detail})`}
                            className="absolute bottom-7 left-1 bg-red-700 text-white text-[8px] font-mono font-bold px-1 py-0.5"
                          >
                            Low-Res
                          </span>
                        )}

                        {photo.orientation && (
                          <span
                            title={`${photo.orientation === "landscape" ? "Horizontal (Landscape)" : photo.orientation === "portrait" ? "Vertikal (Portrait)" : "Persegi"}${photo.width && photo.height ? ` · ${photo.width}×${photo.height}` : ""}`}
                            className={`absolute bottom-7 right-1 text-[9px] font-mono font-bold px-1 py-0.5 rounded-[4px] border ${
                              photo.orientation === "landscape"
                                ? "bg-primary text-on-primary border-ink"
                                : "bg-canvas/95 text-ink border-hairline"
                            }`}
                          >
                            {photo.orientation === "landscape"
                              ? "L"
                              : photo.orientation === "portrait"
                                ? "P"
                                : "SQ"}
                          </span>
                        )}

                        {photo.source === "local" && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveLocalPhoto(photo.id);
                            }}
                            title="Hapus foto lokal"
                            className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 bg-red-600 text-white p-1 transition-opacity cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>

          {/* PANEL TENGAH: KANVAS EDITOR & PREVIEW IMPOSISI */}
          <main className="flex flex-col min-w-0 bg-ivory lg:max-h-[calc(100vh-57px)]">
            {/* Bar Tabs Utama */}
            <div className="bg-offwhite border-b border-pine/20 px-4 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex border border-pine/30 bg-ivory p-0.5">
                {!isRefillPack && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("cover")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      activeTab === "cover"
                        ? "bg-pine text-ivory"
                        : "text-pine hover:bg-offwhite"
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    {isBinder ? "Editor Hardcover" : "Editor Cover"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab("spread")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    activeTab === "spread"
                      ? "bg-pine text-ivory"
                      : "text-pine hover:bg-offwhite"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  Editor Isi (Spread)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("imposition")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    activeTab === "imposition"
                      ? "bg-pine text-ivory"
                      : "text-pine hover:bg-offwhite"
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  Preview Lembar Cetak ({initialItem.page_count} Hal)
                </button>
              </div>

              {activeTab === "spread" && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showSafetyGuides}
                      onChange={(e) => setShowSafetyGuides(e.target.checked)}
                      className="accent-pine"
                    />
                    <span className="text-[11px] font-medium text-charcoal">
                      Garis Margin Aman
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleSwapPages(-1)}
                    disabled={selectedPageNumber <= 1}
                    className="editorial-btn-secondary px-2 py-1 text-[11px] rounded-sm disabled:opacity-40 cursor-pointer"
                    title="Tukar halaman aktif dengan halaman sebelumnya"
                  >
                    ← Geser Hal
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwapPages(1)}
                    disabled={selectedPageNumber >= initialItem.page_count}
                    className="editorial-btn-secondary px-2 py-1 text-[11px] rounded-sm disabled:opacity-40 cursor-pointer"
                    title="Tukar halaman aktif dengan halaman berikutnya"
                  >
                    Geser Hal →
                  </button>
                </div>
              )}

              {activeTab === "imposition" && (
                <div className="inline-flex border border-pine/25 bg-ivory p-0.5 text-[11px]">
                  {(
                    [
                      { id: "all", label: "Semua Lembar" },
                      { id: "front", label: "Sisi Depan" },
                      { id: "back", label: "Sisi Belakang" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setImpositionFilter(opt.id)}
                      className={`px-2.5 py-1 font-semibold cursor-pointer ${
                        impositionFilter === opt.id
                          ? "bg-ink text-on-dark"
                          : "text-muted hover:bg-surface-soft"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Area Kanvas */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col items-center justify-center">
              {activeTab === "cover" && !isRefillPack && (
                <div className="w-full max-w-[780px] space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-mono text-muted px-1">
                    <span>← SISI KIRI: COVER BELAKANG (KOLOFON)</span>
                    <span className="text-pine font-bold">
                      {isBinder ? "POTONG PEMISAH HARDCOVER" : "LIPATAN PUNGGUNG"}
                    </span>
                    <span>SISI KANAN: COVER DEPAN →</span>
                  </div>
                  <div
                    className={`w-full ${spreadAspectClass} border border-pine/35 shadow-sm overflow-hidden bg-white`}
                  >
                    <ZineCoverRenderer
                      cover={layout.cover}
                      size={initialItem.size}
                      mode="editor"
                      bindingType={bindingType}
                      hardwareColor={initialItem.hardware_color}
                      orderCode={order.order_code}
                      photoMap={photoMap}
                      onDropCoverPhoto={handleAssignCoverPhoto}
                    />
                  </div>
                  <p className="text-[11px] text-center text-muted">
                    {isBinder
                      ? `Mode Hardcover ${bindingMeta.shortLabel}${hardwareMeta ? ` (Baut ${hardwareMeta.name})` : ""}: Cover Depan & Belakang dipotong terpisah di garis tengah untuk dilapis ke papan hardcover.`
                      : layout.cover.inkOnlyPrint
                        ? "Mode Tinta Saja AKTIF: Saat dicetak, background warna kertas otomatis transparan/putih agar pas dicetak di kertas Concorde/Linen berwarna fisik."
                        : "Mode Background Penuh: Saat dicetak, warna pastel ikut tercetak di atas kertas putih polos."}
                  </p>
                </div>
              )}

              {activeTab === "spread" && (
                <div className="w-full max-w-[780px] space-y-3">
                  <div className="flex items-center justify-between text-xs px-1">
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectSpread(Math.max(0, activeSpreadIndex - 1))
                      }
                      disabled={activeSpreadIndex === 0}
                      className="editorial-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-sm disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Sebelumnya
                    </button>

                    <span className="font-mono text-xs font-bold text-pine">
                      Spread {currentSpread.label} · Aktif: Halaman{" "}
                      {selectedPageNumber}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        handleSelectSpread(
                          Math.min(spreads.length - 1, activeSpreadIndex + 1)
                        )
                      }
                      disabled={activeSpreadIndex === spreads.length - 1}
                      className="editorial-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-sm disabled:opacity-40 cursor-pointer"
                    >
                      Berikutnya
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Bentangan Spread Kiri + Kanan */}
                  <div
                    className={`relative w-full ${spreadAspectClass} grid grid-cols-2 border border-pine/35 shadow-sm bg-white`}
                  >
                    {/* Garis Punggung Lipatan Tengah */}
                    <div className="pointer-events-none absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2 border-l border-dashed border-pine/40 z-20" />

                    {/* Halaman Kiri */}
                    <div className="relative h-full overflow-hidden border-r border-pine/10">
                      {currentSpread.leftPage ? (
                        <ZinePageRenderer
                          page={pageMap[currentSpread.leftPage]}
                          theme={layout.theme}
                          size={initialItem.size}
                          photoMap={photoMap}
                          side="left"
                          mode="editor"
                          bindingType={bindingType}
                          hardwareColor={initialItem.hardware_color}
                          showGlobalPageNumbers={layout.showGlobalPageNumbers}
                          showSafetyGuides={showSafetyGuides}
                          isPageSelected={
                            selectedPageNumber === currentSpread.leftPage
                          }
                          selectedSlotIndex={
                            selectedPageNumber === currentSpread.leftPage
                              ? selectedSlotIndex
                              : null
                          }
                          onSelectPage={() => {
                            const p = currentSpread.leftPage!;
                            setSelectedPageNumber(p);
                            const pgObj = pageMap[p];
                            setSelectedSlotIndex(
                              pgObj && pgObj.slots.length > 0 ? 0 : null
                            );
                          }}
                          onSelectSlot={(slotIdx) => {
                            setSelectedPageNumber(currentSpread.leftPage!);
                            setSelectedSlotIndex(slotIdx);
                          }}
                          onDropPhotoOnSlot={(slotIdx, photoId) => {
                            handleAssignPhotoToSlot(
                              currentSpread.leftPage!,
                              slotIdx,
                              photoId
                            );
                          }}
                        />
                      ) : (
                        <div className="w-full h-full bg-ivory/70 flex items-center justify-center p-4 text-center">
                          <span className="text-[11px] font-mono uppercase tracking-widest text-muted">
                            Sisi Dalam Cover Depan
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Halaman Kanan */}
                    <div className="relative h-full overflow-hidden">
                      {currentSpread.rightPage ? (
                        <ZinePageRenderer
                          page={pageMap[currentSpread.rightPage]}
                          theme={layout.theme}
                          size={initialItem.size}
                          photoMap={photoMap}
                          side="right"
                          mode="editor"
                          bindingType={bindingType}
                          hardwareColor={initialItem.hardware_color}
                          showGlobalPageNumbers={layout.showGlobalPageNumbers}
                          showSafetyGuides={showSafetyGuides}
                          isPageSelected={
                            selectedPageNumber === currentSpread.rightPage
                          }
                          selectedSlotIndex={
                            selectedPageNumber === currentSpread.rightPage
                              ? selectedSlotIndex
                              : null
                          }
                          onSelectPage={() => {
                            const p = currentSpread.rightPage!;
                            setSelectedPageNumber(p);
                            const pgObj = pageMap[p];
                            setSelectedSlotIndex(
                              pgObj && pgObj.slots.length > 0 ? 0 : null
                            );
                          }}
                          onSelectSlot={(slotIdx) => {
                            setSelectedPageNumber(currentSpread.rightPage!);
                            setSelectedSlotIndex(slotIdx);
                          }}
                          onDropPhotoOnSlot={(slotIdx, photoId) => {
                            handleAssignPhotoToSlot(
                              currentSpread.rightPage!,
                              slotIdx,
                              photoId
                            );
                          }}
                        />
                      ) : (
                        <div className="w-full h-full bg-ivory/70 flex items-center justify-center p-4 text-center">
                          <span className="text-[11px] font-mono uppercase tracking-widest text-muted">
                            Sisi Dalam Cover Belakang
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "imposition" && (
                <div className="w-full max-w-[920px] space-y-5">
                  <div className="paper-card p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-bold text-pine">
                        Susunan Lembar Cetak Fisik ({previewPhysicalSheets.length} Halaman Print) ·{" "}
                        <span className="text-ink/80">{printerGuide.impositionModeLabel}</span>
                      </p>
                      <p className="text-muted">
                        Format: <strong>{printerGuide.paperLabel}</strong> · Duplex:{" "}
                        <strong>{printerGuide.duplexFlip}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPrintModalKind("pages")}
                      className="editorial-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Buka Dialog Cetak Isi
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {previewPhysicalSheets.map((sheet) => {
                      const isPortrait2Up = sheet.orientation === "portrait";
                      return (
                        <div
                          key={sheet.key}
                          className="paper-card p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-mono font-bold text-pine">
                              {sheet.label}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full font-mono uppercase text-[10px] border ${
                                sheet.side === "front"
                                  ? "bg-surface-soft text-ink border-hairline"
                                  : "bg-canvas-mint text-ink border-ink/25"
                              }`}
                            >
                              {sheet.side === "front" ? "Depan" : "Belakang"}
                            </span>
                          </div>

                          <div
                            className={`w-full border border-pine/30 bg-white overflow-hidden flex flex-col ${
                              isPortrait2Up ? "aspect-[210/297]" : "aspect-[297/210]"
                            }`}
                          >
                            {sheet.halves.map((half, hIdx) => (
                              <React.Fragment key={half.sheetNumber}>
                                {hIdx > 0 && (
                                  <div className="w-full border-t border-dashed border-pine/45 relative">
                                    <span className="absolute right-1 -top-2.5 bg-white px-1 text-[8px] font-mono text-pine/70 flex items-center gap-0.5">
                                      <Scissors className="w-2.5 h-2.5" /> Potong Tengah
                                    </span>
                                  </div>
                                )}
                                <div className="relative flex-1 grid grid-cols-2 min-h-0">
                                  <div className="pointer-events-none absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2 border-l border-dashed border-pine/35 z-10" />
                                  {half.leftPage !== null ? (
                                    <ZinePageRenderer
                                      page={
                                        pageMap[half.leftPage] ?? {
                                          pageNumber: half.leftPage,
                                          template: "blank",
                                          slots: [],
                                          showPageNumber: false,
                                        }
                                      }
                                      theme={layout.theme}
                                      size={initialItem.size}
                                      photoMap={photoMap}
                                      side={getPrintPageSide(half.leftPage, "left", isLooseLeaf)}
                                      mode="thumb"
                                      bindingType={bindingType}
                                      hardwareColor={initialItem.hardware_color}
                                    />
                                  ) : (
                                    <div className="w-full h-full bg-white" />
                                  )}
                                  {half.rightPage !== null ? (
                                    <ZinePageRenderer
                                      page={
                                        pageMap[half.rightPage] ?? {
                                          pageNumber: half.rightPage,
                                          template: "blank",
                                          slots: [],
                                          showPageNumber: false,
                                        }
                                      }
                                      theme={layout.theme}
                                      size={initialItem.size}
                                      photoMap={photoMap}
                                      side={getPrintPageSide(half.rightPage, "right", isLooseLeaf)}
                                      mode="thumb"
                                      bindingType={bindingType}
                                      hardwareColor={initialItem.hardware_color}
                                    />
                                  ) : (
                                    <div className="w-full h-full bg-white" />
                                  )}
                                  {half.leftPage !== null && (
                                    <span className="absolute top-1 left-1 bg-pine/85 text-ivory text-[9px] font-mono px-1">
                                      Hal {half.leftPage}
                                    </span>
                                  )}
                                  {half.rightPage !== null && (
                                    <span className="absolute top-1 right-1 bg-pine/85 text-ivory text-[9px] font-mono px-1">
                                      Hal {half.rightPage}
                                    </span>
                                  )}
                                </div>
                              </React.Fragment>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* BOTTOM SPREAD STRIP NAVIGATOR */}
            <div className="bg-offwhite border-t border-pine/20 px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
              {!isRefillPack && (
                <button
                  type="button"
                  onClick={() => setActiveTab("cover")}
                  className={`shrink-0 px-2.5 py-1.5 text-[11px] font-semibold border cursor-pointer ${
                    activeTab === "cover"
                      ? "bg-primary text-on-primary border-ink"
                      : "bg-canvas text-ink border-hairline hover:border-ink/40"
                  }`}
                >
                  Cover
                </button>
              )}

              {spreads.map((sp) => {
                const isSelected =
                  activeTab === "spread" && activeSpreadIndex === sp.index;
                return (
                  <button
                    key={sp.index}
                    type="button"
                    onClick={() => handleSelectSpread(sp.index)}
                    className={`shrink-0 px-2.5 py-1.5 text-[11px] font-mono font-semibold border cursor-pointer ${
                      isSelected
                        ? "bg-pine text-ivory border-pine"
                        : "bg-ivory text-charcoal border-pine/20 hover:border-pine"
                    }`}
                  >
                    {sp.label}
                  </button>
                );
              })}

              <span className="hidden xl:inline-block ml-auto pl-2 text-[10px] font-mono text-muted shrink-0">
                Panah ← → pindah spread · Ctrl/Cmd+Z Undo
              </span>
            </div>
          </main>

          {/* PANEL KANAN: INSPEKTOR COVER / HALAMAN / SLOT */}
          <aside className="bg-offwhite border-t lg:border-t-0 lg:border-l border-pine/20 overflow-y-auto p-4 space-y-5 lg:max-h-[calc(100vh-57px)]">
            {activeTab === "cover" ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-pine/15">
                  <SlidersHorizontal className="w-4 h-4 text-pine" />
                  <h2 className="font-serif text-base font-bold text-pine">
                    Pengaturan Cover
                  </h2>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold text-pine mb-1">
                      Judul Cover Depan
                    </label>
                    <input
                      type="text"
                      value={layout.cover.title}
                      onChange={(e) => updateCover("title", e.target.value)}
                      className="w-full px-3 py-2 bg-ivory border border-pine/30 focus:outline-none focus:border-pine"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-pine mb-1">
                      Subjudul / Tanggal (Opsional)
                    </label>
                    <input
                      type="text"
                      value={layout.cover.subtitle}
                      onChange={(e) => updateCover("subtitle", e.target.value)}
                      placeholder="Misal: Bandung, Desember 2026"
                      className="w-full px-3 py-2 bg-ivory border border-pine/30 focus:outline-none focus:border-pine"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-pine mb-1">
                      Teks Kolofon Cover Belakang
                    </label>
                    <textarea
                      rows={3}
                      value={layout.cover.colophon}
                      onChange={(e) => updateCover("colophon", e.target.value)}
                      className="w-full px-3 py-2 bg-ivory border border-pine/30 focus:outline-none focus:border-pine"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-pine mb-1.5">
                      Warna Preview Kertas Cover
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {COVER_COLORS.map((clr) => (
                        <button
                          key={clr.id}
                          type="button"
                          onClick={() =>
                            updateCover("coverColor", clr.id as CoverColorId)
                          }
                          className={`flex items-center gap-2 px-2.5 py-1.5 border text-left cursor-pointer ${
                            layout.cover.coverColor === clr.id
                              ? "border-pine bg-ivory font-bold"
                              : "border-pine/20 hover:border-pine/50"
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 border border-pine shrink-0"
                            style={{ backgroundColor: clr.hex }}
                          />
                          <span className="truncate">{clr.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-pine mb-1">
                        Ukuran Judul
                      </label>
                      <div className="grid grid-cols-3 border border-pine/30 bg-ivory">
                        {(["sm", "md", "lg"] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => updateCover("titleSize", sz)}
                            className={`py-1.5 uppercase font-mono text-[11px] font-bold cursor-pointer ${
                              layout.cover.titleSize === sz
                                ? "bg-pine text-ivory"
                                : "text-charcoal"
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-pine mb-1">
                        Posisi Judul
                      </label>
                      <div className="grid grid-cols-2 border border-pine/30 bg-ivory">
                        {(
                          [
                            { id: "top", label: "Atas" },
                            { id: "center", label: "Tengah" },
                          ] as const
                        ).map((pos) => (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() => updateCover("titleAlign", pos.id)}
                            className={`py-1.5 text-[11px] font-semibold cursor-pointer ${
                              layout.cover.titleAlign === pos.id
                                ? "bg-pine text-ivory"
                                : "text-charcoal"
                            }`}
                          >
                            {pos.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-pine/15 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-pine uppercase tracking-wider text-[11px]">
                        Foto pada Cover Depan
                      </p>
                      {coverPhoto && (
                        <button
                          type="button"
                          onClick={() => handleAssignCoverPhoto(null)}
                          className="text-[11px] font-semibold text-red-700 hover:underline cursor-pointer"
                        >
                          Lepas Foto
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-1">
                      {COVER_IMAGE_STYLES.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            applyLayoutChange((prev) => ({
                              ...prev,
                              cover: {
                                ...prev.cover,
                                imageStyle: opt.id,
                                photoId:
                                  opt.id !== "none"
                                    ? (prev.cover.photoId ?? photos[0]?.id ?? null)
                                    : prev.cover.photoId,
                                imageFilter:
                                  prev.cover.imageFilter ?? defaultOrderFilter,
                                imageTextTone:
                                  prev.cover.imageTextTone ?? "light",
                                imageOverlay:
                                  prev.cover.imageOverlay ?? "soft",
                              },
                            }));
                          }}
                          className={`py-1.5 px-1 border text-[11px] font-semibold cursor-pointer ${
                            coverImageStyle === opt.id
                              ? "bg-pine text-ivory border-pine"
                              : "bg-ivory text-charcoal border-pine/25 hover:border-pine"
                          }`}
                        >
                          {opt.id === "none"
                            ? "Polos"
                            : opt.id === "framed"
                              ? "Bingkai"
                              : "Full"}
                        </button>
                      ))}
                    </div>

                    {coverImageStyle !== "none" && (
                      <div className="space-y-3 bg-ivory border border-pine/20 p-3">
                        {coverPhoto ? (
                          <p className="text-[11px] text-pine font-mono truncate">
                            Foto terpilih: <strong>{coverPhoto.name}</strong>
                          </p>
                        ) : (
                          <p className="text-[11px] text-muted leading-snug">
                            Klik salah satu foto di <strong>Bank Foto</strong> (panel kiri) atau
                            tarik langsung ke Cover Depan.
                          </p>
                        )}

                        {coverPhoto &&
                          (() => {
                            const coverRes = checkPhotoPrintResolution(
                              coverPhoto,
                              initialItem.size,
                              { zoom: layout.cover.imageZoom ?? 100 }
                            );
                            if (!coverRes.isLowRes) return null;
                            return (
                              <div className="bg-red-50 border border-red-300 p-2 text-[11px] text-red-900 flex items-start gap-1.5">
                                <AlertTriangle className="w-3.5 h-3.5 text-red-700 shrink-0 mt-0.5" />
                                <span>
                                  Resolusi foto cover rendah ({coverRes.detail}) — berisiko pecah saat dicetak.
                                </span>
                              </div>
                            );
                          })()}

                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="font-semibold text-pine">Zoom Foto</span>
                            <span className="font-mono text-muted">
                              {layout.cover.imageZoom ?? 100}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={100}
                            max={180}
                            step={5}
                            value={layout.cover.imageZoom ?? 100}
                            onChange={(e) =>
                              updateCover("imageZoom", Number(e.target.value))
                            }
                            className="w-full accent-pine"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <div className="flex justify-between mb-1">
                              <span className="font-semibold text-pine">Fokus X</span>
                              <span className="font-mono text-muted">
                                {layout.cover.imagePosX ?? 50}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={layout.cover.imagePosX ?? 50}
                              onChange={(e) =>
                                updateCover("imagePosX", Number(e.target.value))
                              }
                              className="w-full accent-pine"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between mb-1">
                              <span className="font-semibold text-pine">Fokus Y</span>
                              <span className="font-mono text-muted">
                                {layout.cover.imagePosY ?? 50}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={layout.cover.imagePosY ?? 50}
                              onChange={(e) =>
                                updateCover("imagePosY", Number(e.target.value))
                              }
                              className="w-full accent-pine"
                            />
                          </div>
                        </div>

                        <AdminDropdown<PhotoFilterId>
                          label="Filter Warna Foto Cover"
                          size="compact"
                          bgClass="bg-offwhite"
                          value={layout.cover.imageFilter ?? "none"}
                          onChange={(val) => updateCover("imageFilter", val)}
                          options={PHOTO_FILTERS.map((flt) => ({
                            value: flt.id,
                            label: flt.label,
                            description: flt.description,
                          }))}
                        />

                        {coverImageStyle === "full" && (
                          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-pine/15">
                            <div>
                              <label className="block font-semibold text-pine mb-1">
                                Warna Teks
                              </label>
                              <div className="grid grid-cols-2 border border-pine/30 bg-offwhite">
                                {(
                                  [
                                    { id: "light", label: "Putih" },
                                    { id: "dark", label: "Gelap" },
                                  ] as Array<{ id: CoverTextTone; label: string }>
                                ).map((tone) => (
                                  <button
                                    key={tone.id}
                                    type="button"
                                    onClick={() =>
                                      updateCover("imageTextTone", tone.id)
                                    }
                                    className={`py-1 text-[11px] font-semibold cursor-pointer ${
                                      (layout.cover.imageTextTone ?? "light") ===
                                      tone.id
                                        ? "bg-pine text-ivory"
                                        : "text-charcoal"
                                    }`}
                                  >
                                    {tone.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div>
                              <label className="block font-semibold text-pine mb-1">
                                Overlay Gelap
                              </label>
                              <div className="grid grid-cols-3 border border-pine/30 bg-offwhite">
                                {(
                                  [
                                    { id: "none", label: "0%" },
                                    { id: "soft", label: "Halus" },
                                    { id: "medium", label: "Sedang" },
                                  ] as Array<{
                                    id: CoverImageOverlay;
                                    label: string;
                                  }>
                                ).map((ov) => (
                                  <button
                                    key={ov.id}
                                    type="button"
                                    onClick={() => updateCover("imageOverlay", ov.id)}
                                    className={`py-1 text-[10px] font-semibold cursor-pointer ${
                                      (layout.cover.imageOverlay ?? "soft") === ov.id
                                        ? "bg-pine text-ivory"
                                        : "text-charcoal"
                                    }`}
                                  >
                                    {ov.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-pine/15 space-y-2.5">
                    <p className="font-bold text-pine uppercase tracking-wider text-[11px]">
                      Opsi Pracetak Cover
                    </p>

                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={layout.cover.showLogo}
                        onChange={(e) => updateCover("showLogo", e.target.checked)}
                        className="mt-0.5 accent-pine"
                      />
                      <span>Tampilkan logo horizontal Kalapaper di bawah tengah</span>
                    </label>

                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={layout.cover.inkOnlyPrint}
                        onChange={(e) =>
                          updateCover("inkOnlyPrint", e.target.checked)
                        }
                        className="mt-0.5 accent-pine"
                      />
                      <span>
                        <strong>Mode Tinta Saja (Kertas Berwarna)</strong>
                        <span className="block text-[11px] text-muted mt-0.5">
                          Cetak teks &amp; logo saja tanpa background warna — wajib aktif saat
                          memakai kertas Concorde/Linen berwarna.
                        </span>
                      </span>
                    </label>

                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={layout.cover.showFoldAndStitchMarks}
                        onChange={(e) =>
                          updateCover("showFoldAndStitchMarks", e.target.checked)
                        }
                        className="mt-0.5 accent-pine"
                      />
                      <span>
                        {isBinder
                          ? "Cetak garis potong pemisah & tanda titik lubang hardcover"
                          : "Cetak garis lipat & 3 titik tusuk jarum di punggung"}
                      </span>
                    </label>

                    {initialItem.size === "A6" &&
                      layout.paperMode === "a4_portrait_2up" && (
                        <div>
                          <label className="block font-semibold text-pine mb-1">
                            Jumlah Cover per Lembar A4 (A6)
                          </label>
                          <div className="grid grid-cols-2 gap-1.5">
                            {([1, 2] as const).map((cnt) => (
                              <button
                                key={cnt}
                                type="button"
                                onClick={() => updateCover("a6CoverCopies", cnt)}
                                className={`py-1.5 px-2 border text-[11px] font-semibold cursor-pointer ${
                                  layout.cover.a6CoverCopies === cnt
                                    ? "bg-pine text-ivory border-pine"
                                    : "bg-ivory text-charcoal border-pine/25"
                                }`}
                              >
                                {cnt === 1 ? "1 Cover (Atas)" : "2 Cover (Atas & Bawah)"}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                {/* Tema & Global Page Settings */}
                <div className="space-y-2.5 pb-3 border-b border-pine/15">
                  <AdminDropdown<LayoutThemeId>
                    label="Tema & Halaman Buku"
                    value={layout.theme}
                    bgClass="bg-ivory"
                    options={LAYOUT_THEMES.map((t) => ({
                      value: t.id,
                      label: t.name,
                      description: t.tagline,
                    }))}
                    onChange={(nextTheme) =>
                      applyLayoutChange((prev) => ({ ...prev, theme: nextTheme }))
                    }
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyThemeToAllPages(layout.theme)}
                    disabled={autoLayoutRunning}
                    className="editorial-btn-secondary w-full py-1.5 text-[11px] rounded-sm cursor-pointer disabled:opacity-50"
                  >
                    {autoLayoutRunning
                      ? "Menerapkan Tema..."
                      : "Terapkan Tema ke Semua Halaman"}
                  </button>

                  <AdminDropdown<PhotoFilterId>
                    label="Filter Warna Semua Foto"
                    size="compact"
                    bgClass="bg-ivory"
                    value={uniformSlotFilter ?? "none"}
                    onChange={handleApplyFilterToAllSlots}
                    options={PHOTO_FILTERS.map((flt) => ({
                      value: flt.id,
                      label: flt.label,
                      description: flt.description,
                    }))}
                  />

                  <div className="flex flex-col gap-1.5 pt-1">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={layout.showGlobalPageNumbers}
                        onChange={(e) =>
                          applyLayoutChange((prev) => ({
                            ...prev,
                            showGlobalPageNumbers: e.target.checked,
                          }))
                        }
                        className="accent-pine"
                      />
                      <span>Tampilkan nomor halaman</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={layout.showInnerFoldMarks}
                        onChange={(e) =>
                          applyLayoutChange((prev) => ({
                            ...prev,
                            showInnerFoldMarks: e.target.checked,
                          }))
                        }
                        className="accent-pine"
                      />
                      <span>
                        {isLooseLeaf
                          ? "Cetak garis potong vertikal & tanda titik lubang binder pada lembar isi"
                          : "Cetak garis lipat & 3 titik jahit pada lembar isi"}
                      </span>
                    </label>
                  </div>
                </div>

                {/* Inspektor Halaman Terpilih */}
                {activePage && (
                  <div className="space-y-3 pb-3 border-b border-pine/15">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-sm font-bold text-pine">
                        Halaman #{activePage.pageNumber}
                      </h3>
                      <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={activePage.showPageNumber}
                          onChange={(e) =>
                            updatePage(activePage.pageNumber, (pg) => ({
                              ...pg,
                              showPageNumber: e.target.checked,
                            }))
                          }
                          className="accent-pine"
                        />
                        <span>No. Hal</span>
                      </label>
                    </div>

                    <div>
                      <label className="block font-semibold text-pine mb-1.5">
                        Template Halaman
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {PAGE_TEMPLATES.map((tpl) => (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() =>
                              handleChangeTemplate(activePage.pageNumber, tpl.id)
                            }
                            className={`p-2 border text-left transition-colors cursor-pointer ${
                              activePage.template === tpl.id
                                ? "bg-pine text-ivory border-pine"
                                : "bg-ivory text-charcoal border-pine/20 hover:border-pine"
                            }`}
                          >
                            <span className="block font-semibold text-[11px] leading-tight">
                              {tpl.label}
                            </span>
                            <span
                              className={`block text-[10px] mt-0.5 ${
                                activePage.template === tpl.id
                                  ? "text-ivory/80"
                                  : "text-muted"
                              }`}
                            >
                              {tpl.slotCount} foto
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {(activePage.template === "title_page" ||
                      activePage.template === "closing_note" ||
                      activePage.template === "quote_page") && (
                      <div>
                        <label className="block font-semibold text-pine mb-1">
                          {activePage.template === "quote_page"
                            ? "Label / Judul Jeda"
                            : "Judul Halaman"}
                        </label>
                        <input
                          type="text"
                          value={activePage.heading ?? ""}
                          onChange={(e) =>
                            updatePage(activePage.pageNumber, (pg) => ({
                              ...pg,
                              heading: e.target.value,
                            }))
                          }
                          className="w-full px-2.5 py-1.5 bg-ivory border border-pine/30"
                        />
                      </div>
                    )}

                    {activePage.template !== "blank" && (
                      <div className="space-y-2">
                        <label className="block font-semibold text-pine">
                          {activePage.template === "quote_page"
                            ? "Kata-Kata / Kutipan"
                            : "Caption / Catatan Halaman"}
                        </label>
                        {activePage.template === "quote_page" ? (
                          <>
                            <textarea
                              rows={4}
                              value={activePage.caption ?? ""}
                              onChange={(e) =>
                                updatePage(activePage.pageNumber, (pg) => ({
                                  ...pg,
                                  caption: e.target.value,
                                }))
                              }
                              placeholder="Tulis kutipan atau catatan kenangan..."
                              className="w-full px-2.5 py-1.5 bg-ivory border border-pine/30 leading-relaxed"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const bank =
                                  THEME_QUOTES[layout.theme] ??
                                  THEME_QUOTES.minimalist_editorial;
                                const currentIdx = bank.findIndex(
                                  (q) => q.text === activePage.caption
                                );
                                const nextQuote = getThemeQuote(
                                  layout.theme,
                                  currentIdx >= 0
                                    ? currentIdx + 1
                                    : activePage.pageNumber
                                );
                                updatePage(activePage.pageNumber, (pg) => ({
                                  ...pg,
                                  heading: nextQuote.label,
                                  caption: nextQuote.text,
                                }));
                              }}
                              className="editorial-btn-secondary w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-[11px] rounded-sm cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              Ganti Kata-Kata Otomatis
                            </button>
                          </>
                        ) : (
                          <input
                            type="text"
                            value={activePage.caption ?? ""}
                            onChange={(e) =>
                              updatePage(activePage.pageNumber, (pg) => ({
                                ...pg,
                                caption: e.target.value,
                              }))
                            }
                            placeholder="Tambahkan keterangan atau tanggal..."
                            className="w-full px-2.5 py-1.5 bg-ivory border border-pine/30"
                          />
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Inspektor Slot Foto Terpilih */}
                {activePage && activePage.slots.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-serif text-sm font-bold text-pine">
                        Edit Slot Foto{" "}
                        {selectedSlotIndex !== null ? `#${selectedSlotIndex + 1}` : ""}
                      </h3>
                      <div className="flex items-center gap-2.5">
                        {activePage.slots.length === 2 && (
                          <button
                            type="button"
                            onClick={handleSwapSlotsInActivePage}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-pine hover:underline cursor-pointer"
                            title="Tukar foto antara Slot 1 dan Slot 2 pada halaman ini"
                          >
                            <ArrowLeftRight className="w-3 h-3" />
                            Tukar 1 ↔ 2
                          </button>
                        )}
                        {selectedSlot?.photoId && (
                          <button
                            type="button"
                            onClick={() =>
                              handleAssignPhotoToSlot(
                                activePage.pageNumber,
                                selectedSlotIndex!,
                                null
                              )
                            }
                            className="text-[11px] font-semibold text-red-700 hover:underline cursor-pointer"
                          >
                            Kosongkan Slot
                          </button>
                        )}
                      </div>
                    </div>

                    {selectedSlot ? (
                      <>
                        {(() => {
                          const slotPhoto = selectedSlot.photoId
                            ? photoMap[selectedSlot.photoId]
                            : undefined;
                          const isPanoramaSlot =
                            activePage.template === "panorama_left" ||
                            activePage.template === "panorama_right";
                          const resCheck = checkPhotoPrintResolution(
                            slotPhoto,
                            initialItem.size,
                            {
                              isPanorama: isPanoramaSlot,
                              zoom: selectedSlot.zoom,
                            }
                          );
                          const effectiveFit: PhotoFitMode =
                            selectedSlot.fit ??
                            (activePage.template === "landscape_editorial"
                              ? "contain"
                              : "cover");
                          const isHorizontalInVerticalCrop =
                            slotPhoto?.orientation === "landscape" &&
                            (selectedSlot.rotation === 0 ||
                              selectedSlot.rotation === 180) &&
                            effectiveFit === "cover" &&
                            VERTICAL_CROP_TEMPLATES.has(activePage.template);

                          const canPanorama = Boolean(
                            currentSpread.leftPage && currentSpread.rightPage
                          );

                          if (
                            (!isHorizontalInVerticalCrop && !resCheck.isLowRes) ||
                            !slotPhoto
                          ) {
                            return null;
                          }

                          return (
                            <div className="space-y-2">
                              {resCheck.isLowRes && (
                                <div className="bg-red-50 border border-red-300 p-2.5 text-[11px] text-red-900 flex items-start gap-2">
                                  <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                                  <p className="leading-snug">
                                    <strong>Resolusi rendah ({resCheck.detail})</strong>
                                    {isPanoramaSlot
                                      ? " untuk dibentangkan 2 halaman panorama"
                                      : selectedSlot.zoom > 110
                                        ? ` dengan zoom ${selectedSlot.zoom}%`
                                        : ""}
                                    . Hasil cetak berisiko agak pecah.
                                  </p>
                                </div>
                              )}

                              {isHorizontalInVerticalCrop && (
                                <div className="bg-amber-50 border border-amber-300 rounded-[8px] p-2.5 space-y-2">
                              <div className="flex items-start gap-2">
                                <AlertTriangle className="w-4 h-4 text-pine shrink-0 mt-0.5" />
                                <p className="text-[11px] font-semibold text-pine leading-snug">
                                  Foto horizontal di bingkai vertikal — tepi kiri &amp;
                                  kanan terpotong
                                  {slotPhoto.width && slotPhoto.height
                                    ? ` (${slotPhoto.width}×${slotPhoto.height})`
                                    : ""}
                                  .
                                </p>
                              </div>
                              <div className="flex flex-col gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleChangeTemplate(
                                      activePage.pageNumber,
                                      "two_stack"
                                    );
                                    showToast(
                                      "Halaman diubah ke 2 Foto Bertumpuk — tambahkan 1 foto horizontal lagi ke Slot 2."
                                    );
                                  }}
                                  className="editorial-btn-primary w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-[11px] rounded-sm cursor-pointer"
                                >
                                  <Layers className="w-3 h-3" />
                                  Ubah ke 2 Foto Bertumpuk
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleApplyLandscapeEditorialFix(
                                      activePage.pageNumber,
                                      selectedSlotIndex!
                                    )
                                  }
                                  className="editorial-btn-secondary w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-[11px] rounded-sm cursor-pointer"
                                >
                                  <Maximize2 className="w-3 h-3" />
                                  Tampilkan Utuh (Editorial Lanskap)
                                </button>
                                {canPanorama && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleApplyPanoramaSpread(
                                        currentSpread.leftPage!,
                                        currentSpread.rightPage!,
                                        slotPhoto.id
                                      )
                                    }
                                    className="editorial-btn-secondary w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-[11px] rounded-sm cursor-pointer"
                                  >
                                    <Columns2 className="w-3 h-3" />
                                    Bentangkan 2 Hal ({currentSpread.leftPage}–
                                    {currentSpread.rightPage} Panorama)
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateSelectedSlot({
                                      rotation: 90,
                                      fit: "cover",
                                      zoom: 100,
                                      posX: 50,
                                      posY: 50,
                                    })
                                  }
                                  className="editorial-btn-secondary w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-[11px] rounded-sm cursor-pointer"
                                >
                                  <RotateCw className="w-3 h-3" />
                                  Putar 90° Isi Penuh
                                </button>
                              </div>
                            </div>
                              )}
                            </div>
                          );
                        })()}

                        <p className="text-[11px] text-muted bg-ivory border border-pine/15 p-2">
                          Klik atau tarik foto dari <strong>Bank Foto</strong> di sebelah kiri
                          untuk mengisi/mengganti slot ini.
                        </p>

                        <div>
                          <label className="block font-semibold text-pine mb-1">
                            Mode Pas Foto (Fit)
                          </label>
                          <div className="grid grid-cols-2 gap-1">
                            {(
                              [
                                { id: "contain", label: "Utuh (Tanpa Potong)" },
                                { id: "cover", label: "Isi Penuh (Crop)" },
                              ] as Array<{ id: PhotoFitMode; label: string }>
                            ).map((modeOpt) => {
                              const currentFit: PhotoFitMode =
                                selectedSlot.fit ??
                                (activePage.template === "landscape_editorial"
                                  ? "contain"
                                  : "cover");
                              return (
                                <button
                                  key={modeOpt.id}
                                  type="button"
                                  onClick={() =>
                                    handleUpdateSelectedSlot({ fit: modeOpt.id })
                                  }
                                  className={`py-1.5 px-1.5 border text-[11px] font-semibold cursor-pointer ${
                                    currentFit === modeOpt.id
                                      ? "bg-pine text-ivory border-pine"
                                      : "bg-ivory text-charcoal border-pine/25"
                                  }`}
                                >
                                  {modeOpt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] mb-1">
                            <span className="font-semibold text-pine">Zoom Foto</span>
                            <span className="font-mono">{selectedSlot.zoom}%</span>
                          </div>
                          <input
                            type="range"
                            min={100}
                            max={220}
                            step={5}
                            value={selectedSlot.zoom}
                            onChange={(e) =>
                              handleUpdateSelectedSlot({
                                zoom: Number(e.target.value),
                              })
                            }
                            className="w-full accent-pine"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <div className="flex justify-between text-[11px] mb-1">
                              <span className="font-semibold text-pine">Fokus X</span>
                              <span className="font-mono">{selectedSlot.posX}%</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={selectedSlot.posX}
                              onChange={(e) =>
                                handleUpdateSelectedSlot({
                                  posX: Number(e.target.value),
                                })
                              }
                              className="w-full accent-pine"
                            />
                          </div>

                          <div>
                            <div className="flex justify-between text-[11px] mb-1">
                              <span className="font-semibold text-pine">Fokus Y</span>
                              <span className="font-mono">{selectedSlot.posY}%</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={selectedSlot.posY}
                              onChange={(e) =>
                                handleUpdateSelectedSlot({
                                  posY: Number(e.target.value),
                                })
                              }
                              className="w-full accent-pine"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block font-semibold text-pine mb-1">
                            Rotasi
                          </label>
                          <div className="grid grid-cols-4 gap-1">
                            {([0, 90, 180, 270] as const).map((deg) => (
                              <button
                                key={deg}
                                type="button"
                                onClick={() =>
                                  handleUpdateSelectedSlot({ rotation: deg })
                                }
                                className={`inline-flex items-center justify-center gap-1 py-1.5 border font-mono text-[11px] cursor-pointer ${
                                  selectedSlot.rotation === deg
                                    ? "bg-pine text-ivory border-pine"
                                    : "bg-ivory text-charcoal border-pine/25"
                                }`}
                              >
                                <RotateCw className="w-3 h-3" />
                                {deg}°
                              </button>
                            ))}
                          </div>
                        </div>

                        <AdminDropdown<PhotoFilterId>
                          label="Filter Warna Cetak"
                          size="compact"
                          bgClass="bg-ivory"
                          value={selectedSlot.filter}
                          onChange={(val) =>
                            handleUpdateSelectedSlot({ filter: val })
                          }
                          options={PHOTO_FILTERS.map((flt) => ({
                            value: flt.id,
                            label: flt.label,
                            description: flt.description,
                          }))}
                        />

                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateSelectedSlot({
                              zoom: 100,
                              posX: 50,
                              posY: 50,
                              rotation: 0,
                              filter: "none",
                            })
                          }
                          className="editorial-btn-secondary w-full py-1.5 text-[11px] rounded-sm cursor-pointer"
                        >
                          Reset Penyesuaian Foto
                        </button>
                      </>
                    ) : (
                      <p className="text-[11px] text-muted">
                        Klik salah satu kotak foto pada kanvas untuk mengatur zoom,
                        posisi fokus, rotasi, atau filter.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>

        {/* MODAL CETAK COVER / CETAK ISI HALAMAN */}
        {printModalKind && (
          <div className="fixed inset-0 z-50 bg-charcoal/55 flex items-center justify-center p-4">
            <div className="max-w-lg w-full paper-card p-6 space-y-5 bg-offwhite">
              <div className="flex items-start justify-between gap-3 border-b border-pine/15 pb-3">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted">
                    Pracetak Bengkel · {order.order_code}
                  </p>
                  <h2 className="font-serif text-xl font-bold text-pine mt-0.5">
                    {printModalKind === "cover"
                      ? `Print Cover (${initialItem.size})`
                      : `Print Isi Halaman (${initialItem.size} · ${initialItem.page_count} Hal)`}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setPrintModalKind(null)}
                  className="text-xs font-bold text-muted hover:text-pine px-2 py-1 cursor-pointer"
                >
                  Tutup ✕
                </button>
              </div>

              {initialItem.quantity > 1 && (
                <div className="bg-amber-50 border border-amber-300 rounded-[8px] px-3 py-2 text-[11px] text-ink flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="leading-snug">
                    Pesanan ini sebanyak <strong>{initialItem.quantity} eksemplar</strong> —
                    pastikan setel <strong>Copies / Salinan = {initialItem.quantity}</strong>{" "}
                    pada dialog printer.
                  </p>
                </div>
              )}

              {printModalKind === "cover" ? (
                <div className="space-y-3 text-xs">
                  <div className="bg-ivory border border-pine/25 p-3.5 space-y-2">
                    <p>
                      <strong>Format Kertas Cover:</strong>{" "}
                      {initialItem.size === "A6" &&
                      layout.paperMode !== "a5_precut"
                        ? "A4 Portrait (210 × 297 mm) — paruh atas / 2-Up"
                        : initialItem.size === "A6"
                          ? "A5 Landscape Pre-Cut (210 × 148 mm)"
                          : "A4 Landscape (297 × 210 mm)"}
                    </p>
                    <p>
                      <strong>Mode Warna:</strong>{" "}
                      {layout.cover.inkOnlyPrint
                        ? "Tinta Saja (Background putih — siap masuk kertas Concorde/Linen berwarna)"
                        : "Background Warna Ikut Tercetak (gunakan kertas putih polos)"}
                    </p>
                    <p>
                      <strong>Gaya Cover Depan:</strong>{" "}
                      {getCoverImageStyleMeta(coverImageStyle).label}
                      {coverImageStyle !== "none"
                        ? coverPhoto
                          ? ` (${coverPhoto.name})`
                          : " (Belum ada foto dipilih)"
                        : ""}
                    </p>
                    <p>
                      <strong>Jenis Jilid:</strong> {bindingMeta.label}
                      {hardwareMeta ? ` — Baut ${hardwareMeta.name}` : ""}
                    </p>
                    <p>
                      <strong>
                        {isBinder
                          ? "Garis Potong & Tanda Lubang Hardcover:"
                          : "Garis Lipat & 3 Titik Jahit:"}
                      </strong>{" "}
                      {layout.cover.showFoldAndStitchMarks ? "Aktif" : "Nonaktif"}
                    </p>
                  </div>

                  {coverImageStyle !== "none" && !coverPhoto && (
                    <div className="bg-amber-50 border border-amber-300 rounded-[8px] p-2.5 text-[11px] text-ink flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        Mode cover foto aktif namun belum ada foto yang dipasang. Klik salah satu foto di Bank Foto terlebih dahulu.
                      </span>
                    </div>
                  )}

                  {coverImageStyle === "full" && coverPhoto && layout.cover.inkOnlyPrint && (
                    <div className="bg-ivory border border-pine/30 p-2.5 text-[11px] text-charcoal leading-snug">
                      <strong>Catatan Foto Full:</strong> Foto penuh akan tercetak menutupi seluruh cover depan — gunakan kertas cover putih (Concorde/Matte 220 gsm) agar warna foto akurat.
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={layout.cover.inkOnlyPrint}
                        onChange={(e) =>
                          updateCover("inkOnlyPrint", e.target.checked)
                        }
                        className="accent-pine"
                      />
                      <span>Cetak Tinta Saja (tanpa warna background)</span>
                    </label>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 text-xs">
                  {allowedPaperModes.length > 1 && (
                    <div>
                      <label className="block font-bold text-pine mb-1.5">
                        Ukuran Kertas di Baki Printer
                      </label>
                      <div className="space-y-1.5">
                        {allowedPaperModes.map((pm) => (
                          <label
                            key={pm.id}
                            className={`flex items-start gap-2.5 p-2.5 border cursor-pointer ${
                              layout.paperMode === pm.id
                                ? "bg-ivory border-pine"
                                : "bg-offwhite border-pine/20"
                            }`}
                          >
                            <input
                              type="radio"
                              name="paperMode"
                              checked={layout.paperMode === pm.id}
                              onChange={() =>
                                applyLayoutChange((prev) => ({
                                  ...prev,
                                  paperMode: pm.id as PrintPaperMode,
                                }))
                              }
                              className="mt-0.5 accent-pine"
                            />
                            <div>
                              <span className="font-bold text-pine block">
                                {pm.label}
                              </span>
                              <span className="text-[11px] text-muted">
                                {pm.detail}
                              </span>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block font-bold text-pine mb-1.5">
                      Mode Cetak Bolak-Balik (Duplex)
                    </label>
                    <div className="grid grid-cols-1 gap-1.5">
                      {(
                        [
                          {
                            id: "all",
                            title: "Semua Lembar (Auto-Duplex)",
                            desc: "Untuk printer yang membalik kertas otomatis (Depan 1, Belakang 1, Depan 2, Belakang 2...).",
                          },
                          {
                            id: "front",
                            title: "Sisi Depan Saja (Manual Duplex — Tahap 1)",
                            desc: "Cetak semua sisi depan dulu, lalu masukkan kembali tumpukan kertas ke baki.",
                          },
                          {
                            id: "back",
                            title: "Sisi Belakang Saja (Manual Duplex — Tahap 2)",
                            desc: "Cetak sisi sebaliknya di atas kertas yang sudah tercetak sisi depannya.",
                          },
                        ] as const
                      ).map((dm) => (
                        <label
                          key={dm.id}
                          className={`flex items-start gap-2.5 p-2.5 border cursor-pointer ${
                            duplexMode === dm.id
                              ? "bg-ivory border-pine"
                              : "bg-offwhite border-pine/20"
                          }`}
                        >
                          <input
                            type="radio"
                            name="duplexMode"
                            checked={duplexMode === dm.id}
                            onChange={() => setDuplexMode(dm.id)}
                            className="mt-0.5 accent-pine"
                          />
                          <div>
                            <span className="font-bold text-pine block">
                              {dm.title}
                            </span>
                            <span className="text-[11px] text-muted">{dm.desc}</span>
                          </div>
                        </label>
                      ))}
                    </div>

                    {duplexMode === "back" && (
                      <label className="inline-flex items-center gap-2 mt-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={reverseBackOrder}
                          onChange={(e) => setReverseBackOrder(e.target.checked)}
                          className="accent-pine"
                        />
                        <span>
                          Balik urutan cetak sisi belakang (sesuaikan dengan tumpukan baki printer)
                        </span>
                      </label>
                    )}
                  </div>

                  <div>
                    <label className="block font-bold text-pine mb-1.5">
                      Margin Aman Tepi Printer
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 0, label: "0 mm (Borderless / Penuh)" },
                          { id: 4, label: "4 mm (Printer Non-Borderless)" },
                        ] as const
                      ).map((mg) => {
                        const activeMargin = layout.printSafeMarginMm ?? 0;
                        return (
                          <button
                            key={mg.id}
                            type="button"
                            onClick={() =>
                              applyLayoutChange((prev) => ({
                                ...prev,
                                printSafeMarginMm: mg.id,
                              }))
                            }
                            className={`py-1.5 px-2 border text-[11px] font-semibold cursor-pointer ${
                              activeMargin === mg.id
                                ? "bg-pine text-ivory border-pine"
                                : "bg-ivory text-charcoal border-pine/25"
                            }`}
                          >
                            {mg.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Pre-Flight Check Summary */}
                  {printPreflight.emptySlotsCount === 0 &&
                  printPreflight.lowResSlotsCount === 0 &&
                  !isDirty ? (
                    <div className="bg-pine/10 border border-pine/30 p-3 text-[11px] text-pine flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">Siap Cetak</p>
                        <p className="text-pine/85 mt-0.5">
                          Seluruh slot foto terisi, resolusi cetak aman, dan draft sudah
                          tersimpan.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-amber-50 border border-amber-300 rounded-[8px] p-3 text-[11px] text-ink flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-pine shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <p className="font-bold text-pine">
                          Pemeriksaan Sebelum Cetak
                        </p>
                        <ul className="space-y-0.5 leading-snug">
                          {printPreflight.emptySlotsCount > 0 && (
                            <li>
                              • {printPreflight.emptySlotsCount} slot foto masih kosong (Hal{" "}
                              {printPreflight.emptySlotPages.join(", ")}).
                            </li>
                          )}
                          {printPreflight.lowResSlotsCount > 0 && (
                            <li>
                              • {printPreflight.lowResSlotsCount} foto beresolusi rendah /
                              berisiko pecah (Hal {printPreflight.lowResPages.join(", ")}).
                            </li>
                          )}
                          {isDirty && (
                            <li>
                              • Ada perubahan layout yang belum disimpan.
                            </li>
                          )}
                        </ul>
                      </div>
                    </div>
                  )}

                  <div className="bg-ivory border border-pine/25 p-3 space-y-1.5 text-[11px]">
                    <p className="font-bold text-pine uppercase tracking-wider">
                      Panduan Setelan Dialog Print &amp; Jahit
                    </p>
                    <p>
                      • Kertas: <strong>{printerGuide.paperLabel}</strong>
                    </p>
                    <p>
                      • Skala: <strong>{printerGuide.scaleNote}</strong> · Margin:{" "}
                      <strong>{printerGuide.marginNote}</strong>
                    </p>
                    <p>
                      • Arah Balik Duplex: <strong>{printerGuide.duplexFlip}</strong>
                    </p>
                    <div className="pt-1 border-t border-pine/15 space-y-0.5 text-muted">
                      {printerGuide.postPrintSteps.map((step, i) => (
                        <p key={i}>
                          {i + 1}. {step}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-pine/15">
                <button
                  type="button"
                  onClick={() => setPrintModalKind(null)}
                  className="editorial-btn-secondary px-4 py-2 text-xs rounded-sm cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleTriggerPrint(
                      printModalKind === "cover"
                        ? { kind: "cover" }
                        : {
                            kind: "pages",
                            duplexMode,
                            reverseBackOrder,
                          }
                    )
                  }
                  className="editorial-btn-primary inline-flex items-center gap-1.5 px-5 py-2 text-xs rounded-sm cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak / Simpan PDF Sekarang
                </button>
              </div>
            </div>
          </div>
        )}

        <ConfirmDialog
          open={studioConfirm === "re_auto_layout"}
          eyebrow="Susun Ulang Layout"
          title="Susun ulang seluruh halaman dengan Auto-Layout?"
          description={
            <>
              Susunan foto, crop, dan penyesuaian halaman saat ini akan diganti dengan hasil
              Auto-Layout baru. Jika berubah pikiran, kamu tetap bisa mengembalikannya lewat tombol{" "}
              <strong>Undo (Ctrl/Cmd+Z)</strong>.
            </>
          }
          confirmLabel="Ya, Susun Ulang"
          variant="warning"
          loading={autoLayoutRunning}
          onCancel={() => setStudioConfirm(null)}
          onConfirm={async () => {
            setStudioConfirm(null);
            await handleReAutoLayout();
          }}
        />

        <ConfirmDialog
          open={studioConfirm === "mark_printing"}
          eyebrow="Update Status Produksi"
          title={`Tandai ${order.order_code} sedang Cetak & Jahit?`}
          description={
            <>
              Status pesanan akan diperbarui ke <strong>Proses Cetak &amp; Jahit Tangan</strong>{" "}
              dan langsung terlihat oleh pelanggan di halaman pelacakan.
            </>
          }
          confirmLabel="Ya, Tandai Cetak & Jahit"
          variant="primary"
          loading={updatingStatus}
          onCancel={() => setStudioConfirm(null)}
          onConfirm={async () => {
            await handleMarkPrintingStatus();
            setStudioConfirm(null);
          }}
        />
      </div>

      {/* ROOT KHUSUS PRINT (Hanya muncul saat window.print() aktif) */}
      <PrintSheetDocument
        printJob={activePrintJob}
        item={initialItem}
        orderCode={order.order_code}
        layout={layout}
        photoMap={photoMap}
      />
    </>
  );
}
