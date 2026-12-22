"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  Check,
  CloudUpload,
  ExternalLink,
  FileArchive,
  ImagePlus,
  Link2,
  Loader2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Copy,
} from "lucide-react";
import {
  BINDING_TYPES,
  COVER_IMAGE_STYLES,
  HARDWARE_COLORS,
  LAYOUT_THEMES,
  buildVariantPricingMap,
  findCatalogVariantProduct,
  formatIDR,
  getBindingTypeMeta,
  getCoverColorMeta,
  getCoverImageStyleMeta,
  getHardwareColorMeta,
  getLayoutThemeMeta,
  getProductCategoryLabel,
  isProductEffectivelyOutOfStock,
  normalizeBindingType,
  resolveProductColors,
  resolveProductKind,
} from "@/lib/catalog";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { saveRecentOrder } from "@/lib/recent-orders";
import { LayoutSpreadPreview, ThemeMiniThumb } from "@/components/LayoutThemePreview";
import { BrandEmblem } from "@/components/BrandLogo";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import type {
  BindingType,
  CoverColorId,
  CoverImageStyle,
  HardwareColorId,
  LayoutThemeId,
  PageCount,
  PhotoSource,
  PrintColorMode,
  Product,
  ZinePageCount,
  ZineSize,
} from "@/types/database";

interface LocalPhotoFile {
  id: string;
  file: File;
  previewUrl?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface CheckoutSuccessResponse {
  success: boolean;
  savedToDatabase: boolean;
  demo_mode?: boolean;
  order_code: string;
  total_amount: number;
  payment_mode: "checkout" | "preview";
  payment_reference_id: string;
  payment_url: string;
}

export function OrderFormClient({ products }: { products?: Product[] }) {
  const searchParams = useSearchParams();
  const initialProductSlug = searchParams.get("product")?.trim() || "";
  const initialMatchedProduct = useMemo(
    () =>
      initialProductSlug
        ? products?.find((p) => p.slug === initialProductSlug) ?? null
        : null,
    [initialProductSlug, products]
  );

  const initialSizeParam = searchParams.get("size")?.toUpperCase();
  const initialPagesParam = Number(searchParams.get("pages"));
  const initialColorParam = searchParams.get("color")?.toLowerCase();
  const initialCoverStyleParam = searchParams.get("coverStyle")?.toLowerCase();
  const initialBindingParam = searchParams.get("binding")?.toLowerCase();
  const initialHardwareParam = searchParams.get("hardware")?.toLowerCase();

  const resolvedInitialBinding: BindingType = initialMatchedProduct
    ? normalizeBindingType(initialMatchedProduct.binding_type)
    : initialBindingParam
      ? normalizeBindingType(initialBindingParam)
      : "saddle_stitch";

  const [bindingType, setBindingType] = useState<BindingType>(resolvedInitialBinding);
  const [hardwareColor, setHardwareColor] = useState<HardwareColorId>(() => {
    if (
      initialHardwareParam === "brass" ||
      initialHardwareParam === "silver" ||
      initialHardwareParam === "matte_black"
    ) {
      return initialHardwareParam;
    }
    return "brass";
  });

  const [size, setSize] = useState<ZineSize>(() => {
    if (
      initialMatchedProduct &&
      (initialMatchedProduct.size === "A6" || initialMatchedProduct.size === "A5")
    ) {
      return initialMatchedProduct.size;
    }
    return initialSizeParam === "A6" || initialSizeParam === "A5"
      ? initialSizeParam
      : "A5";
  });
  const [pageCount, setPageCount] = useState<PageCount>(() => {
    const validForBinding = getBindingTypeMeta(resolvedInitialBinding).pageOptions;
    if (
      initialMatchedProduct &&
      validForBinding.includes(initialMatchedProduct.page_count as PageCount)
    ) {
      return initialMatchedProduct.page_count as PageCount;
    }
    if (validForBinding.includes(initialPagesParam as PageCount)) {
      return initialPagesParam as PageCount;
    }
    return validForBinding[0];
  });
  const [coverColor, setCoverColor] = useState<CoverColorId>(() => {
    const initialColors = resolveProductColors(initialMatchedProduct);
    if (
      initialColorParam &&
      initialColors.some((c) => c.id === initialColorParam && c.in_stock !== false)
    ) {
      return initialColorParam;
    }
    const firstInStock = initialColors.find((c) => c.in_stock !== false);
    return firstInStock?.id ?? initialColors[0]?.id ?? "kuning";
  });
  const [layoutTheme, setLayoutTheme] = useState<LayoutThemeId>("minimalist_editorial");
  const [coverImageStyle, setCoverImageStyle] = useState<CoverImageStyle>(
    initialCoverStyleParam === "full" || initialCoverStyleParam === "framed"
      ? initialCoverStyleParam
      : "none"
  );
  const [printColorMode, setPrintColorMode] = useState<PrintColorMode>("color");
  const [previewSpreadIndex, setPreviewSpreadIndex] = useState<0 | 1>(0);
  const [sidebarPreviewTab, setSidebarPreviewTab] = useState<"cover" | "spread">("cover");
  const [coverTitle, setCoverTitle] = useState("");
  const [colophonText, setColophonText] = useState("");
  const [quantity, setQuantity] = useState(1);

  const [photoSource, setPhotoSource] = useState<PhotoSource>("upload");
  const [localPhotos, setLocalPhotos] = useState<LocalPhotoFile[]>([]);
  const [gdriveLink, setGdriveLink] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerWhatsapp, setCustomerWhatsapp] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState<string | null>(null);
  const [uploadProgressPercent, setUploadProgressPercent] = useState<number | null>(null);
  const [photoSelectionWarning, setPhotoSelectionWarning] = useState<string | null>(null);
  const [outOfStockColorNotice, setOutOfStockColorNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [checkoutHandoff, setCheckoutHandoff] =
    useState<CheckoutSuccessResponse | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [confirmClearPhotos, setConfirmClearPhotos] = useState(false);
  const createdObjectUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = createdObjectUrlsRef.current;
    return () => {
      for (const u of urls) {
        URL.revokeObjectURL(u);
      }
      urls.length = 0;
    };
  }, []);

  const coverPreviewPhotoUrl = useMemo(() => {
    const uploadedImg = localPhotos.find((p) => Boolean(p.previewUrl));
    return uploadedImg?.previewUrl || "/images/cover-sample-jogja.jpg";
  }, [localPhotos]);

  const variantPricing = useMemo(
    () => buildVariantPricingMap(products),
    [products]
  );

  const isNonZineCatalogOrder = Boolean(
    initialMatchedProduct &&
      (resolveProductKind(initialMatchedProduct) !== "custom_photo_zine" ||
        (initialMatchedProduct.size !== "A6" && initialMatchedProduct.size !== "A5"))
  );

  const activeBindingMeta = useMemo(
    () => getBindingTypeMeta(bindingType),
    [bindingType]
  );
  const activeHardware = useMemo(
    () => getHardwareColorMeta(hardwareColor),
    [hardwareColor]
  );
  const isPostBound = bindingType === "post_bound_binder";
  const isRingBinder = bindingType === "ring_binder_6";
  const isBinder = isPostBound || isRingBinder;
  const isRefillPack = bindingType === "refill_pack";

  const activeCatalogProduct = useMemo(() => {
    if (isNonZineCatalogOrder && initialMatchedProduct) {
      return initialMatchedProduct;
    }
    return findCatalogVariantProduct(products, bindingType, size, pageCount);
  }, [
    bindingType,
    initialMatchedProduct,
    isNonZineCatalogOrder,
    pageCount,
    products,
    size,
  ]);

  const activeProductKind = resolveProductKind(activeCatalogProduct);
  const isCustomPhotoZine = activeProductKind === "custom_photo_zine";
  const hasCoverCustomization =
    activeProductKind !== "standard_goods" && !isRefillPack;

  const fallbackZineKey = `${size}-${pageCount === 32 ? 32 : 24}` as `${ZineSize}-${ZinePageCount}`;
  const fallbackZineVariant = variantPricing[fallbackZineKey];
  const activeVariant = activeCatalogProduct
    ? {
        name: activeCatalogProduct.name,
        price: activeCatalogProduct.price_idr,
        photoRange: activeCatalogProduct.photo_slot_count,
        dimensions:
          activeCatalogProduct.dimensions_label ||
          (activeCatalogProduct.size === "A6"
            ? "10,5 × 14,8 cm"
            : activeCatalogProduct.size === "A5"
              ? "14,8 × 21 cm"
              : activeCatalogProduct.size),
      }
    : fallbackZineVariant;

  const handleSelectBindingType = (nextBinding: BindingType) => {
    setBindingType(nextBinding);
    const nextPageOptions = getBindingTypeMeta(nextBinding).pageOptions;
    if (!nextPageOptions.includes(pageCount)) {
      setPageCount(nextPageOptions[0]);
    }
    if (nextBinding === "refill_pack") {
      setCoverImageStyle("none");
    }
  };

  const activeProductColors = useMemo(
    () => resolveProductColors(activeCatalogProduct),
    [activeCatalogProduct]
  );

  const isSelectedProductOutOfStock = useMemo(
    () => isProductEffectivelyOutOfStock(activeCatalogProduct),
    [activeCatalogProduct]
  );

  const effectiveCoverColor = useMemo<CoverColorId>(() => {
    const matched = activeProductColors.find(
      (c) => c.id === coverColor && c.in_stock !== false
    );
    if (matched) return matched.id;
    const firstAvailable = activeProductColors.find((c) => c.in_stock !== false);
    return firstAvailable?.id ?? activeProductColors[0]?.id ?? "kuning";
  }, [activeProductColors, coverColor]);

  const activeCover = useMemo(
    () => getCoverColorMeta(effectiveCoverColor, activeProductColors),
    [activeProductColors, effectiveCoverColor]
  );
  const activeTheme = useMemo(() => getLayoutThemeMeta(layoutTheme), [layoutTheme]);
  const totalAmount = activeVariant.price * quantity;

  const supabaseReady = isSupabaseConfigured();

  const isZipFile = (file: File): boolean => {
    const mime = file.type.toLowerCase();
    return (
      /\.zip$/i.test(file.name) ||
      mime === "application/zip" ||
      mime === "application/x-zip-compressed"
    );
  };

  const handlePhotoFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setPhotoSelectionWarning(null);
    const maxAllowed = 80;
    const maxZipCount = 1;
    const maxImageBytes = 10 * 1024 * 1024; // Foto satuan tetap maks. 10 MB
    const maxZipBytes = 50 * 1024 * 1024; // Arsip ZIP maks. 50 MB
    const allowedImageTypes = new Set([
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/heic",
      "image/heif",
    ]);

    let currentZipCount = localPhotos.filter((p) => isZipFile(p.file)).length;
    const rejected: string[] = [];
    const validFiles: File[] = [];

    for (const file of Array.from(files)) {
      const zip = isZipFile(file);
      if (zip) {
        if (currentZipCount >= maxZipCount) {
          rejected.push(`${file.name} (maksimal 1 file arsip ZIP per pesanan)`);
          continue;
        }
        if (file.size > maxZipBytes) {
          rejected.push(`${file.name} (${formatFileSize(file.size)} > 50 MB)`);
          continue;
        }
        currentZipCount += 1;
        validFiles.push(file);
        continue;
      }

      const extOk = /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name);
      const typeOk =
        allowedImageTypes.has(file.type.toLowerCase()) ||
        (!file.type && extOk) ||
        extOk;
      if (!typeOk) {
        rejected.push(`${file.name} (format tidak didukung)`);
        continue;
      }
      if (file.size > maxImageBytes) {
        rejected.push(`${file.name} (${formatFileSize(file.size)} > 10 MB)`);
        continue;
      }
      validFiles.push(file);
    }

    const remainingSlots = Math.max(0, maxAllowed - localPhotos.length);
    const accepted = validFiles.slice(0, remainingSlots);
    if (validFiles.length > remainingSlots) {
      rejected.push(`${validFiles.length - remainingSlots} file melebihi batas maksimal ${maxAllowed} file`);
    }

    if (rejected.length > 0) {
      setPhotoSelectionWarning(
        `Beberapa file dilewati: ${rejected.slice(0, 3).join(", ")}${rejected.length > 3 ? ` (+${rejected.length - 3} lainnya)` : ""
        }.`
      );
    }

    const mapped: LocalPhotoFile[] = accepted.map((file) => {
      let previewUrl: string | undefined;
      if (!isZipFile(file) && !/\.heic$|\.heif$/i.test(file.name)) {
        previewUrl = URL.createObjectURL(file);
        createdObjectUrlsRef.current.push(previewUrl);
      }
      return {
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl,
      };
    });

    setLocalPhotos((prev) => [...prev, ...mapped]);
    e.target.value = "";
  };

  const removeLocalPhoto = (id: string) => {
    setLocalPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((p) => p.id !== id);
    });
  };

  const clearAllLocalPhotos = () => {
    setLocalPhotos((prev) => {
      for (const p of prev) {
        if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
      }
      return [];
    });
  };

  const uploadPhotosToSupabase = async (): Promise<string[]> => {
    if (!supabaseReady) {
      // Mode lokal tanpa Supabase env: simpan nama file sebagai placeholder
      return localPhotos.map((p) => `local-preview/${p.file.name}`);
    }

    const supabase = createClient();
    const draftFolder = `orders/draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const uploadedPaths: string[] = [];

    for (let i = 0; i < localPhotos.length; i++) {
      const item = localPhotos[i];
      setUploadProgressText(
        `Mengunggah file ${i + 1} dari ${localPhotos.length} ke penyimpanan aman...`
      );
      setUploadProgressPercent(Math.round((i / localPhotos.length) * 100));
      const safeName = item.file.name
        .toLowerCase()
        .replace(/[^a-z0-9.\-_]/g, "-");
      const storagePath = `${draftFolder}/${String(i + 1).padStart(2, "0")}-${safeName}`;

      const { error } = await supabase.storage
        .from("customer-photos")
        .upload(storagePath, item.file, {
          cacheControl: "3600",
          upsert: false,
          contentType: isZipFile(item.file)
            ? "application/zip"
            : item.file.type || undefined,
        });

      if (error) {
        console.error("[Upload Foto]", error);
        throw new Error(
          `Gagal mengunggah "${item.file.name}". Periksa koneksi internetmu atau pastikan ukuran & format file sesuai, lalu coba lagi.`
        );
      }

      uploadedPaths.push(storagePath);
      setUploadProgressPercent(Math.round(((i + 1) / localPhotos.length) * 100));
    }

    return uploadedPaths;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (isSelectedProductOutOfStock) {
      setErrorMsg(
        "Maaf, stok paket/produk yang dipilih sedang habis. Silakan pilih paket lain yang tersedia."
      );
      return;
    }

    if (hasCoverCustomization && !coverTitle.trim()) {
      setErrorMsg("Mohon isi Judul Cover Depan terlebih dahulu.");
      return;
    }

    if (isCustomPhotoZine) {
      if (photoSource === "upload" && localPhotos.length === 0) {
        setErrorMsg(
          "Unggah minimal 1 foto atau beralih ke opsi Link Google Drive sebelum melanjutkan."
        );
        return;
      }

      if (photoSource === "gdrive") {
        const trimmedLink = gdriveLink.trim();
        if (!trimmedLink) {
          setErrorMsg("Mohon masukkan tautan folder Google Drive yang berisi foto Anda.");
          return;
        }
        if (!/^https?:\/\/\S+/i.test(trimmedLink)) {
          setErrorMsg("Tautan Google Drive harus diawali dengan https:// yang valid.");
          return;
        }
      }
    }

    if (
      !customerName.trim() ||
      !customerEmail.trim() ||
      !customerWhatsapp.trim() ||
      !shippingAddress.trim()
    ) {
      setErrorMsg("Mohon lengkapi seluruh data pemesan & alamat pengiriman.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setErrorMsg("Format alamat email belum valid. Contoh: nama@email.com");
      return;
    }

    const waDigits = customerWhatsapp.replace(/\D/g, "");
    if (waDigits.length < 9) {
      setErrorMsg("Nomor WhatsApp minimal 9 digit angka agar mudah dihubungi.");
      return;
    }

    setSubmitting(true);
    setUploadProgressText(null);
    setUploadProgressPercent(null);

    try {
      let uploadedPaths: string[] = [];
      if (isCustomPhotoZine && photoSource === "upload") {
        uploadedPaths = await uploadPhotosToSupabase();
      }

      setUploadProgressText("Menyimpan pesanan & menyiapkan halaman pembayaran DOKU...");

      const resolvedTitle =
        coverTitle.trim() || activeCatalogProduct?.name || activeVariant.name;

      const response = await fetch("/api/checkout/doku", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: activeCatalogProduct?.id,
          productSlug: activeCatalogProduct?.slug,
          bindingType,
          hardwareColor: isPostBound ? hardwareColor : null,
          size: activeCatalogProduct?.size ?? size,
          pageCount: activeCatalogProduct?.page_count ?? pageCount,
          coverColor: isRefillPack ? "tanpa_cover" : effectiveCoverColor,
          coverImageStyle:
            isCustomPhotoZine && !isRefillPack ? coverImageStyle : "none",
          layoutTheme,
          printColorMode,
          coverTitle: resolvedTitle,
          colophonText: isRefillPack ? "" : colophonText.trim(),
          photoSource: isCustomPhotoZine ? photoSource : "upload",
          photoUrls: uploadedPaths,
          gdriveLink:
            isCustomPhotoZine && photoSource === "gdrive" ? gdriveLink.trim() : null,
          customerNotes: customerNotes.trim(),
          quantity,
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerWhatsapp: customerWhatsapp.trim(),
          shippingAddress: shippingAddress.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Gagal memproses pesanan.");
      }

      const result = data as CheckoutSuccessResponse;

      saveRecentOrder({
        code: result.order_code,
        coverTitle: coverTitle.trim(),
      });

      // Jika terhubung ke DOKU Checkout produksi/sandbox, langsung arahkan pelanggan ke halaman pembayaran DOKU
      if (result.payment_mode === "checkout" && result.payment_url) {
        setUploadProgressText("Mengarahkan ke halaman pembayaran DOKU...");
        window.location.href = result.payment_url;
        return;
      }

      setCheckoutHandoff(result);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan yang tidak terduga."
      );
    } finally {
      setSubmitting(false);
      setUploadProgressText(null);
      setUploadProgressPercent(null);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Abaikan jika browser memblokir clipboard
    }
  };

  // Tampilan handoff saat mode preview lokal (DOKU_CLIENT_ID / DOKU_SECRET_KEY belum dikonfigurasi)
  if (checkoutHandoff) {
    return (
      <div className="max-w-2xl mx-auto paper-card p-7 sm:p-10 space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-primary text-on-primary border border-ink/30 rounded-full flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-pine font-bold">
              Pesanan Tercatat • Menunggu Pembayaran
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-pine">
              Siap Menuju Pembayaran DOKU
            </h2>
          </div>
        </div>

        <div className="bg-ivory border border-pine/25 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Kode Pesanan Unik Anda
            </p>
            <p className="font-mono text-2xl font-extrabold text-pine tracking-wider mt-0.5">
              {checkoutHandoff.order_code}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopyCode(checkoutHandoff.order_code)}
            className="editorial-btn-secondary inline-flex items-center justify-center gap-2 px-4 py-2 text-xs rounded-sm"
          >
            {copiedCode ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Tersalin
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Salin Kode
              </>
            )}
          </button>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-offwhite border border-pine/25 p-4">
          <div>
            <dt className="text-xs text-muted">Produk</dt>
            <dd className="font-semibold text-pine">
              {activeVariant.name} × {quantity}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Total Pembayaran</dt>
            <dd className="font-serif text-lg font-bold text-pine">
              {formatIDR(checkoutHandoff.total_amount)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Jenis Jilid</dt>
            <dd className="font-medium text-charcoal">
              {activeBindingMeta.shortLabel}
              {isPostBound ? ` • Baut ${activeHardware.name}` : ""}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Cover &amp; Tema</dt>
            <dd className="font-medium text-charcoal">
              {isRefillPack ? "Tanpa Cover (Refill)" : activeCover.name} • {activeTheme.name}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Ongkos Kirim</dt>
            <dd className="font-semibold text-pine">Gratis (Seluruh Indonesia)</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Metode Pembayaran</dt>
            <dd className="font-medium text-charcoal">DOKU Checkout</dd>
          </div>
        </dl>

        <div className="bg-canvas-mint border border-ink/20 rounded-[16px] p-4 text-xs text-ink leading-relaxed">
          <strong className="text-ink">Mode Uji Pratinjau:</strong>{" "}
          {checkoutHandoff.demo_mode
            ? "Pesanan sedang dijalankan dalam mode simulasi lokal karena layanan pembayaran belum diaktifkan."
            : "Pesananmu sudah tercatat, namun halaman pembayaran otomatis sedang dalam mode uji lokal."}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            href={`/order/success?order_id=${encodeURIComponent(checkoutHandoff.order_code)}`}
            className="editorial-btn-primary flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm rounded-sm"
          >
            Lihat Halaman Konfirmasi
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href={`/track?code=${encodeURIComponent(checkoutHandoff.order_code)}`}
            className="editorial-btn-secondary inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm rounded-sm"
          >
            Lacak Pesanan
            <ExternalLink className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* ================================================================
          KOLOM KIRI: FORM KONFIGURASI CUSTOM ZINE
         ================================================================ */}
      <div className="lg:col-span-8 space-y-7">
        {/* STEP 1: UKURAN & JUMLAH HALAMAN (atau DETAIL PRODUK KATALOG) */}
        <section className="paper-card p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-between border-b border-hairline pb-4">
            <div>
              <span className="inline-flex items-center rounded-full bg-primary text-on-primary px-3 py-0.5 text-[11px] font-semibold">
                Langkah 01
              </span>
              <h2 className="font-display text-2xl sm:text-[28px] font-bold text-ink mt-2">
                {isNonZineCatalogOrder && activeCatalogProduct
                  ? activeCatalogProduct.name
                  : "Seri Jilid, Ukuran & Jumlah Halaman"}
              </h2>
            </div>
            <span className="text-xs font-medium text-muted bg-surface-soft px-3 py-1 rounded-full">
              {activeVariant.dimensions}
            </span>
          </div>

          {isNonZineCatalogOrder && activeCatalogProduct ? (
            <div className="bg-ivory border border-pine/20 p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono uppercase tracking-wider text-muted">
                  {getProductCategoryLabel(activeCatalogProduct.category)} ·{" "}
                  {activeCatalogProduct.size}
                  {activeCatalogProduct.page_count > 0
                    ? ` · ${activeCatalogProduct.page_count} Hal`
                    : ""}
                </span>
                <span className="font-serif text-base font-bold text-pine">
                  {formatIDR(activeCatalogProduct.price_idr)} / pcs
                </span>
              </div>
              <p className="text-charcoal/85 leading-relaxed">
                {activeCatalogProduct.description}
              </p>
              <p className="text-[11px] text-muted">
                Spesifikasi: {activeCatalogProduct.cover_paper} ·{" "}
                {activeCatalogProduct.inner_paper}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Pilih Seri & Jenis Jilid */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-pine">
                  Seri &amp; Jenis Jilid
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {BINDING_TYPES.map((opt) => {
                    const selected = bindingType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectBindingType(opt.id)}
                        className={`p-3.5 text-left rounded-[16px] transition-all cursor-pointer ${
                          selected
                            ? "bg-canvas-mint/65 text-ink border-2 border-ink"
                            : "bg-canvas text-ink border border-hairline hover:border-ink/40"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-display text-base font-bold text-ink leading-snug block">
                              {opt.shortLabel}
                            </span>
                            <span className="text-[11px] text-muted leading-snug block mt-0.5">
                              {opt.tagline}
                            </span>
                          </div>
                          {selected && (
                            <span className="w-5 h-5 rounded-full bg-primary flex items-center justify-center shrink-0 mt-0.5">
                              <Check className="w-3 h-3 text-on-primary" />
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Pilih Ukuran */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-pine">
                    Ukuran Buku
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {(["A6", "A5"] as ZineSize[]).map((opt) => {
                      const selected = size === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSize(opt)}
                          className={`p-4 text-left rounded-[16px] transition-all cursor-pointer ${
                            selected
                              ? "bg-canvas-mint/65 text-ink border-2 border-ink"
                              : "bg-canvas text-ink border border-hairline hover:border-ink/40"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-display text-2xl font-bold">{opt}</span>
                            {selected && (
                              <span className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                                <Check className="w-3 h-3 text-on-primary" />
                              </span>
                            )}
                          </div>
                          <p className="text-xs mt-1 text-muted">
                            {opt === "A6"
                              ? "10,5 × 14,8 cm (Saku • ¼ A4)"
                              : "14,8 × 21 cm (Klasik • ½ A4)"}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Pilih Jumlah Halaman (Dinamis sesuai Jenis Jilid) */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-pine">
                    Jumlah Halaman
                  </label>
                  <div
                    className={`grid gap-3 ${
                      activeBindingMeta.pageOptions.length === 1
                        ? "grid-cols-1"
                        : "grid-cols-2"
                    }`}
                  >
                    {activeBindingMeta.pageOptions.map((opt) => {
                      const selected = pageCount === opt;
                      const matchedForOpt = findCatalogVariantProduct(
                        products,
                        bindingType,
                        size,
                        opt
                      );
                      const fallbackPrice =
                        bindingType === "saddle_stitch"
                          ? variantPricing[
                              `${size}-${opt === 32 ? 32 : 24}` as `${ZineSize}-${ZinePageCount}`
                            ].price
                          : 0;
                      const optPrice = matchedForOpt?.price_idr ?? fallbackPrice;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setPageCount(opt)}
                          className={`p-4 text-left rounded-[16px] transition-all cursor-pointer ${
                            selected
                              ? "bg-canvas-mint/65 text-ink border-2 border-ink"
                              : "bg-canvas text-ink border border-hairline hover:border-ink/40"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-display text-2xl font-bold">
                              {opt} Hal
                            </span>
                            {selected && (
                              <span className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                                <Check className="w-3 h-3 text-on-primary" />
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-xs mt-1 ${
                              selected ? "text-ink font-semibold" : "text-muted"
                            }`}
                          >
                            {formatIDR(optPrice)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Jumlah Eksemplar */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-pine/15">
            <div>
              <p className="text-sm font-semibold text-pine">Jumlah Eksemplar</p>
              <p className="text-xs text-muted">
                Cocok untuk dicetak lebih dari satu sebagai hadiah pasangan atau sahabat.
              </p>
            </div>
            <div className="inline-flex items-center border border-pine/30 bg-ivory">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2 text-base font-bold text-pine hover:bg-pine/10"
                aria-label="Kurangi jumlah"
              >
                −
              </button>
              <span className="px-4 py-2 font-mono text-sm font-bold text-charcoal min-w-[3rem] text-center">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="px-3.5 py-2 text-base font-bold text-pine hover:bg-pine/10"
                aria-label="Tambah jumlah"
              >
                +
              </button>
            </div>
          </div>
        </section>

        {/* STEP 2: WARNA COVER KERTAS BERTEKSTUR & HARDWARE BAUT */}
        {isRefillPack ? (
          <section className="paper-card p-6 sm:p-7 space-y-3">
            <div className="border-b border-hairline pb-4">
              <span className="inline-flex items-center rounded-full bg-primary text-on-primary px-3 py-0.5 text-[11px] font-semibold">
                Langkah 02
              </span>
              <h2 className="font-display text-2xl sm:text-[28px] font-bold text-ink mt-2">
                Refill Pack — Cetak Halaman Isi Saja (Tanpa Cover)
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-muted leading-relaxed">
              Paket <strong>{activeVariant.name}</strong> dicetak pada kertas foto matte dua sisi
              120 gsm dan sudah dilubangi rapi agar langsung pas dipasang pada{" "}
              <strong>Post-Bound</strong> maupun <strong>6-Ring Archival Binder</strong> ukuran{" "}
              <strong>{size}</strong> milikmu. Jika kamu punya tipe binder tertentu (baut buku atau
              6-ring), tuliskan singkat di kolom Catatan pada Langkah 05.
            </p>
          </section>
        ) : activeProductKind !== "standard_goods" && (
        <section className="paper-card p-6 sm:p-7 space-y-5">
          <div className="border-b border-hairline pb-4">
            <span className="inline-flex items-center rounded-full bg-primary text-on-primary px-3 py-0.5 text-[11px] font-semibold">
              Langkah 02
            </span>
            <h2 className="font-display text-2xl sm:text-[28px] font-bold text-ink mt-2">
              {isBinder
                ? "Warna Hardcover Concorde / Linen (220 gsm)"
                : "Warna Cover Kertas Bertekstur (220 gsm)"}
            </h2>
            {isBinder && (
              <p className="text-xs text-muted mt-1">
                Cover papan tebal (<em>hardcover</em>) berlapis kertas Concorde/Linen 220 gsm dalam
                4 warna pastel khas Kalapaper.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {activeProductColors.map((rawColor) => {
              const colorMeta = getCoverColorMeta(rawColor.id, activeProductColors);
              const colorOut = rawColor.in_stock === false;
              const selected = effectiveCoverColor === rawColor.id && !colorOut;
              return (
                <button
                  key={rawColor.id}
                  type="button"
                  onClick={() => {
                    if (colorOut) {
                      setOutOfStockColorNotice(
                        `Maaf, stok warna cover "${colorMeta.name}" sedang tidak tersedia saat ini. Silakan pilih warna cover lain yang masih tersedia.`
                      );
                      return;
                    }
                    setOutOfStockColorNotice(null);
                    setCoverColor(rawColor.id);
                  }}
                  className={`flex items-center gap-3.5 p-3.5 text-left rounded-[16px] transition-all cursor-pointer ${
                    colorOut
                      ? "bg-surface-soft border border-dashed border-hairline opacity-75 hover:border-error/60"
                      : selected
                        ? "bg-canvas-mint/65 border-2 border-ink"
                        : "bg-canvas border border-hairline hover:border-ink/40"
                  }`}
                >
                  <span
                    className="relative w-11 h-11 shrink-0 border border-pine/30 flex items-center justify-center"
                    style={{ backgroundColor: colorMeta.hex }}
                  >
                    {colorOut ? (
                      <span
                        aria-hidden="true"
                        className="w-full h-[1.5px] bg-charcoal/75 -rotate-45 block"
                      />
                    ) : (
                      selected && (
                        <Check
                          className="w-5 h-5"
                          style={{ color: colorMeta.textHex }}
                        />
                      )
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-sm text-pine truncate">
                        {colorMeta.name}
                      </p>
                      {colorOut && (
                        <span className="text-[10px] font-mono font-bold uppercase bg-red-100 text-red-800 border border-red-300 px-1.5 py-0.5 shrink-0">
                          Habis
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted truncate">
                      {isBinder
                        ? "Hardcover Board + Concorde / Linen 220 gsm"
                        : colorMeta.paperNote}
                    </p>
                    <p className="text-[11px] text-charcoal/75 truncate">
                      {isPostBound
                        ? `Baut Chicago Screw (${activeHardware.shortName})`
                        : isRingBinder
                          ? "Mekanisme 6-Ring Logam • Refillable"
                          : colorMeta.threadColor}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {outOfStockColorNotice && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-300 px-3.5 py-2.5 text-xs text-red-900">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
              <p className="leading-relaxed">{outOfStockColorNotice}</p>
            </div>
          )}

          {/* Pilihan Warna Baut / Hardware khusus Post-Bound Binder */}
          {isPostBound && (
            <div className="pt-4 border-t border-pine/15 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-pine">
                    Warna Baut Buku (Chicago Screw Hardware)
                  </p>
                  <p className="text-[11px] text-muted mt-0.5">
                    Pilih finishing baut logam untuk punggung hardcover Post-Bound Binder kamu.
                  </p>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-pine bg-ivory border border-pine/25 px-2 py-0.5">
                  Khusus Post-Bound
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {HARDWARE_COLORS.map((hw) => {
                  const selected = hardwareColor === hw.id;
                  return (
                    <button
                      key={hw.id}
                      type="button"
                      onClick={() => {
                        setHardwareColor(hw.id);
                        setSidebarPreviewTab("cover");
                      }}
                      className={`p-3.5 text-left rounded-[16px] flex items-start gap-3 transition-all cursor-pointer ${
                        selected
                          ? "bg-canvas-mint/65 border-2 border-ink"
                          : "bg-canvas border border-hairline hover:border-ink/40"
                      }`}
                    >
                      <span
                        className="mt-0.5 w-7 h-7 rounded-full border-2 shrink-0 flex items-center justify-center shadow-2xs"
                        style={{
                          backgroundColor: hw.hex,
                          borderColor: hw.ringHex,
                        }}
                        aria-hidden="true"
                      >
                        <span className="w-3.5 h-[1.5px] bg-canvas/70 rotate-45 block" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-semibold text-xs text-ink leading-snug">
                            {hw.name}
                          </span>
                          {selected && (
                            <span className="w-4 h-4 rounded-full bg-primary flex items-center justify-center shrink-0">
                              <Check className="w-2.5 h-2.5 text-on-primary" />
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-muted mt-1 leading-relaxed">
                          {hw.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pilihan Gaya Foto Cover Depan (Polos / Berbingkai / Full) */}
          {isCustomPhotoZine && (
            <div className="pt-4 border-t border-pine/15 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-pine">
                    Gaya Foto pada Cover Depan
                  </p>
                  <p className="text-[11px] text-muted mt-0.5">
                    Pilih apakah cover depan cukup tipografi polos atau ingin menampilkan 1 foto pilihanmu (tanpa tambahan biaya).
                  </p>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-pine bg-ivory border border-pine/25 px-2 py-0.5">
                  Tanpa Biaya Tambahan
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {COVER_IMAGE_STYLES.map((opt) => {
                  const selected = coverImageStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setCoverImageStyle(opt.id);
                        setSidebarPreviewTab("cover");
                      }}
                      className={`p-3.5 text-left rounded-[16px] flex items-start gap-3 transition-all cursor-pointer ${
                        selected
                          ? "bg-canvas-mint/65 border-2 border-ink"
                          : "bg-canvas border border-hairline hover:border-ink/40"
                      }`}
                    >
                      {/* Mini Visual Diagram */}
                      <span
                        className="mt-0.5 w-8 h-10 border border-pine/35 shrink-0 relative overflow-hidden flex flex-col items-center justify-center p-1"
                        style={{ backgroundColor: activeCover.hex }}
                        aria-hidden="true"
                      >
                        {opt.id === "none" && (
                          <span className="w-4 h-0.5 bg-pine/75 rounded-full" />
                        )}
                        {opt.id === "framed" && (
                          <span className="w-5 h-6 bg-pine/65 border border-ivory/80" />
                        )}
                        {opt.id === "full" && (
                          <span className="absolute inset-0 bg-pine/75 flex items-center justify-center">
                            <span className="w-4 h-0.5 bg-ivory/90 rounded-full" />
                          </span>
                        )}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-semibold text-xs text-pine leading-snug">
                            {opt.label}
                          </span>
                          {selected && <Check className="w-3.5 h-3.5 text-pine shrink-0" />}
                        </div>
                        <p className="text-[11px] text-muted mt-1 leading-relaxed">
                          {opt.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {coverImageStyle !== "none" && (
                <p className="text-[11px] text-muted bg-ivory border border-pine/15 px-3 py-2">
                  Tip: Tulis nama file foto yang ingin dijadikan cover pada kolom{" "}
                  <strong>Catatan Urutan Foto</strong> di Langkah 05, atau serahkan ke tim layout kami untuk memilihkan foto terbaik.
                </p>
              )}
            </div>
          )}
        </section>
        )}

        {/* STEP 3: TEMA TEMPLATE LAYOUT */}
        {isCustomPhotoZine && (
        <section className="paper-card p-6 sm:p-7 space-y-5">
          <div className="border-b border-hairline pb-4">
            <span className="inline-flex items-center rounded-full bg-primary text-on-primary px-3 py-0.5 text-[11px] font-semibold">
              Langkah 03
            </span>
            <h2 className="font-display text-2xl sm:text-[28px] font-bold text-ink mt-2">
              Tema Template Layout
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {LAYOUT_THEMES.map((theme) => {
              const selected = layoutTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => setLayoutTheme(theme.id)}
                  className={`p-4 text-left rounded-[16px] flex flex-col justify-between transition-all cursor-pointer ${
                    selected
                      ? "bg-canvas-mint/65 text-ink border-2 border-ink"
                      : "bg-canvas text-ink border border-hairline hover:border-ink/40"
                  }`}
                >
                  <div>
                    <ThemeMiniThumb themeId={theme.id} selected={selected} />
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-lg font-bold leading-snug text-ink">
                        {theme.name}
                      </h3>
                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-primary flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-3 h-3 text-on-primary" />
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold mt-1 text-ink">
                      {theme.tagline}
                    </p>
                    <p className="text-xs mt-2 leading-relaxed text-muted">
                      {theme.description}
                    </p>
                  </div>
                  <p className="text-[11px] mt-3 pt-2 border-t border-hairline text-muted">
                    Cocok untuk: {theme.bestFor}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Pilihan Warna Cetak Isi (Full Color vs Black & White) */}
          <div className="pt-3 space-y-2.5 border-t border-hairline">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink">
                Warna Cetak Halaman Isi Foto
              </label>
              <span className="text-[11px] text-muted">Tanpa tambahan biaya</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  {
                    id: "color" as const,
                    title: "Berwarna (Full Color)",
                    desc: "Foto dicetak sesuai warna asli pada kertas Matte 120 gsm.",
                    swatches: ["bg-[#1E4D36]", "bg-[#E5A91A]", "bg-[#8DCADA]"],
                  },
                  {
                    id: "bw" as const,
                    title: "Hitam Putih (Black & White)",
                    desc: "Seluruh foto dicetak monokrom klasik bernuansa film hitam-putih.",
                    swatches: ["bg-charcoal", "bg-neutral-400", "bg-neutral-200"],
                  },
                ]
              ).map((opt) => {
                const selected = printColorMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPrintColorMode(opt.id)}
                    className={`p-3.5 text-left rounded-[16px] flex items-start gap-3 transition-all cursor-pointer ${
                      selected
                        ? "bg-canvas-mint/65 border-2 border-ink"
                        : "bg-canvas border border-hairline hover:border-ink/40"
                    }`}
                  >
                    <span className="mt-0.5 flex flex-col w-4 h-8 border border-hairline rounded-[4px] shrink-0 overflow-hidden">
                      {opt.swatches.map((bg, sIdx) => (
                        <span key={sIdx} className={`flex-1 ${bg}`} />
                      ))}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-ink">
                          {opt.title}
                        </span>
                        {selected && (
                          <span className="w-5 h-5 rounded-full bg-primary flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3 text-on-primary" />
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted mt-0.5 leading-relaxed">
                        {opt.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Spread Preview Panel for Selected Layout Theme */}
          <div className="mt-2 bg-surface-soft border border-hairline rounded-[16px] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
              <div>
                <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-ink">
                  Preview Spread Halaman Dalam • {activeTheme.name}
                  {printColorMode === "bw" ? " • B&W" : ""}
                </p>
                <p className="text-xs text-muted mt-0.5">
                  Simulasi contoh tata letak spread (cover mengikuti warna pilihan Langkah 02).
                </p>
              </div>
              <div className="inline-flex rounded-full bg-canvas border border-hairline p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setPreviewSpreadIndex(0)}
                  className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                    previewSpreadIndex === 0
                      ? "bg-ink text-on-dark"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  Hal 02–03
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewSpreadIndex(1)}
                  className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                    previewSpreadIndex === 1
                      ? "bg-ink text-on-dark"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  Hal 08–09
                </button>
              </div>
            </div>

            <div
              className={
                printColorMode === "bw"
                  ? "grayscale contrast-105 transition-all"
                  : "transition-all"
              }
            >
              <LayoutSpreadPreview
                themeId={layoutTheme}
                coverHex={activeCover.hex}
                size={size}
                pageCount={pageCount}
                coverTitle={coverTitle}
                spreadVariant={previewSpreadIndex}
              />
            </div>
          </div>
        </section>
        )}

        {/* STEP 4: JUDUL COVER & TEKS KOLOFON */}
        {activeProductKind !== "standard_goods" && (
        <section className="paper-card p-6 sm:p-7 space-y-5">
          <div className="border-b border-hairline pb-4">
            <span className="inline-flex items-center rounded-full bg-primary text-on-primary px-3 py-0.5 text-[11px] font-semibold">
              Langkah 04
            </span>
            <h2 className="font-display text-2xl sm:text-[28px] font-bold text-ink mt-2">
              {isRefillPack
                ? "Label Referensi Refill (Opsional)"
                : "Judul Cover Depan & Kolofon Belakang"}
            </h2>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="coverTitle"
                className="block text-xs font-bold uppercase tracking-wider text-pine mb-1.5"
              >
                {isRefillPack ? (
                  <>
                    Judul / Label Referensi Binder{" "}
                    <span className="font-normal text-muted normal-case">(Opsional)</span>
                  </>
                ) : (
                  <>
                    Judul Cover Depan <span className="text-red-700">*</span>
                  </>
                )}
              </label>
              <input
                id="coverTitle"
                type="text"
                required={!isRefillPack}
                maxLength={70}
                value={coverTitle}
                onChange={(e) => setCoverTitle(e.target.value)}
                placeholder={
                  isRefillPack
                    ? "Contoh: Tambahan Bab 02 — Liburan Bali"
                    : "Contoh: Sore di Yogyakarta, Vol. 01"
                }
                className="w-full px-4 py-3 bg-ivory border border-pine/25 focus:border-pine focus:outline-none text-sm text-charcoal placeholder:text-muted/60"
              />
              <p className="text-[11px] text-muted mt-1">
                {isRefillPack
                  ? "Membantu tim kami menandai paket isi ulangmu (tidak dicetak sebagai cover)."
                  : "Akan dicetak di halaman depan dengan tipografi editorial Kalapaper."}
              </p>
            </div>

            {!isRefillPack && (
              <div>
                <label
                  htmlFor="colophonText"
                  className="block text-xs font-bold uppercase tracking-wider text-pine mb-1.5"
                >
                  Teks Kolofon Belakang{" "}
                  <span className="font-normal text-muted normal-case">(Opsional)</span>
                </label>
                <textarea
                  id="colophonText"
                  rows={3}
                  maxLength={240}
                  value={colophonText}
                  onChange={(e) => setColophonText(e.target.value)}
                  placeholder="Contoh: Dipotret sepanjang Agustus 2026 bersama Raka & Naya. Untuk kenangan yang tak ingin lekas pudar."
                  className="w-full px-4 py-3 bg-ivory border border-pine/25 focus:border-pine focus:outline-none text-sm text-charcoal placeholder:text-muted/60"
                />
              </div>
            )}
          </div>
        </section>
        )}

        {/* STEP 5: UPLOAD FOTO / LINK GOOGLE DRIVE */}
        {isCustomPhotoZine && (
        <section className="paper-card p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
            <div>
              <span className="inline-flex items-center rounded-full bg-primary text-on-primary px-3 py-0.5 text-[11px] font-semibold">
                Langkah 05
              </span>
              <h2 className="font-display text-2xl sm:text-[28px] font-bold text-ink mt-2">
                Kirim Foto Kamu ({activeVariant.photoRange})
              </h2>
            </div>
          </div>

          {/* Toggle Metode Kirim Foto */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setPhotoSource("upload")}
              className={`flex items-center justify-center gap-2 py-3 px-4 text-xs sm:text-sm font-semibold rounded-[16px] transition-all cursor-pointer ${
                photoSource === "upload"
                  ? "bg-canvas-mint/65 text-ink border-2 border-ink"
                  : "bg-canvas text-ink border border-hairline hover:border-ink/40"
              }`}
            >
              <CloudUpload className="w-4 h-4" />
              Upload Foto Langsung
            </button>
            <button
              type="button"
              onClick={() => setPhotoSource("gdrive")}
              className={`flex items-center justify-center gap-2 py-3 px-4 text-xs sm:text-sm font-semibold rounded-[16px] transition-all cursor-pointer ${
                photoSource === "gdrive"
                  ? "bg-canvas-mint/65 text-ink border-2 border-ink"
                  : "bg-canvas text-ink border border-hairline hover:border-ink/40"
              }`}
            >
              <Link2 className="w-4 h-4" />
              Link Google Drive
            </button>
          </div>

          {photoSource === "upload" ? (
            <div className="space-y-4">
              <label className="block border border-dashed border-pine/40 bg-ivory hover:bg-offwhite transition-colors p-6 sm:p-8 text-center cursor-pointer">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.zip,application/zip,application/x-zip-compressed"
                  multiple
                  onChange={handlePhotoFilesSelected}
                  className="sr-only"
                />
                <ImagePlus className="w-9 h-9 text-pine mx-auto mb-3" />
                <p className="font-serif text-base font-bold text-pine">
                  Klik untuk memilih beberapa foto atau 1 arsip ZIP
                </p>
                <p className="text-xs text-muted mt-1">
                  Format JPG, PNG, WebP, HEIC (maks. 10 MB/foto) atau maksimal 1 file ZIP (maks. 50 MB). Disarankan{" "}
                  <strong>{activeVariant.photoRange}</strong>.
                </p>
                <p className="text-[11px] font-mono text-pine/75 mt-2">
                  File disimpan aman di penyimpanan privat kami &amp; otomatis terhapus setelah 7 hari
                </p>
              </label>

              {photoSelectionWarning && (
                <div
                  role="alert"
                  className="flex items-start gap-2 bg-amber-50 border border-amber-500 text-amber-950 p-3 text-xs leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                  <span>{photoSelectionWarning}</span>
                </div>
              )}

              {localPhotos.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-pine">
                      {localPhotos.length} file siap diunggah
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (localPhotos.length > 1) {
                          setConfirmClearPhotos(true);
                        } else {
                          clearAllLocalPhotos();
                        }
                      }}
                      className="text-red-700 hover:underline font-semibold cursor-pointer"
                    >
                      Hapus Semua
                    </button>
                  </div>

                  <ul className="divide-y divide-pine/15 border border-pine/30 bg-ivory max-h-60 overflow-y-auto">
                    {localPhotos.map((photo, idx) => {
                      const zip = isZipFile(photo.file);
                      return (
                        <li
                          key={photo.id}
                          className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="font-mono text-[10px] font-bold bg-pine text-ivory px-1.5 py-0.5 shrink-0">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            {zip && (
                              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold bg-primary text-on-primary rounded-full px-2 py-0.5 shrink-0">
                                <FileArchive className="w-3 h-3" />
                                ZIP
                              </span>
                            )}
                            <span className="truncate font-medium text-charcoal">
                              {photo.file.name}
                            </span>
                          </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-[11px] text-muted">
                            {formatFileSize(photo.file.size)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeLocalPhoto(photo.id)}
                            className="text-red-700 hover:text-red-900 p-1 cursor-pointer"
                            aria-label={`Hapus foto ${photo.file.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                      );
                    })}
                  </ul>

                  {!localPhotos.some((p) => isZipFile(p.file)) &&
                    localPhotos.length <
                      (pageCount >= 60
                        ? 40
                        : pageCount >= 40
                          ? 28
                          : pageCount === 32
                            ? 22
                            : pageCount === 20
                              ? 12
                              : 16) && (
                      <div className="bg-amber-50 border border-amber-300 rounded-[8px] px-3 py-2 text-[11px] text-ink leading-relaxed">
                        Baru <strong>{localPhotos.length} foto</strong> dipilih — untuk paket{" "}
                        {pageCount} halaman disarankan{" "}
                        <strong>{activeVariant.photoRange}</strong> (atau unggah 1 arsip{" "}
                        <code className="font-mono">.zip</code>). Kamu tetap bisa lanjut bila memang
                        menginginkan jumlah tersebut.
                      </div>
                    )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <label
                htmlFor="gdriveLink"
                className="block text-xs font-bold uppercase tracking-wider text-pine"
              >
                Tautan Folder Google Drive <span className="text-red-700">*</span>
              </label>
              <input
                id="gdriveLink"
                type="url"
                value={gdriveLink}
                onChange={(e) => setGdriveLink(e.target.value)}
                placeholder="https://drive.google.com/drive/folders/..."
                className="w-full px-4 py-3 bg-ivory border border-pine/25 focus:border-pine focus:outline-none text-sm text-charcoal"
              />
              <p className="text-xs text-muted">
                Pastikan akses folder sudah diatur ke{" "}
                <strong>&ldquo;Siapa saja yang memiliki link dapat melihat&rdquo;</strong>{" "}
                agar tim layout kami dapat mengunduh foto dengan lancar.
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="customerNotes"
              className="block text-xs font-bold uppercase tracking-wider text-pine mb-1.5"
            >
              Catatan Urutan Foto / Caption Khusus{" "}
              <span className="font-normal text-muted normal-case">(Opsional)</span>
            </label>
            <textarea
              id="customerNotes"
              rows={6}
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              placeholder="Contoh: Foto nomor 01 jadikan halaman pembuka, sisanya urutkan sesuai nama file."
              className="w-full px-4 py-2.5 bg-ivory border border-pine/25 focus:border-pine focus:outline-none text-sm text-charcoal"
            />
          </div>
        </section>
        )}

        {/* STEP 6: DATA PEMESAN & ALAMAT PENGIRIMAN */}
        <section className="paper-card p-6 sm:p-7 space-y-5">
          <div className="border-b border-hairline pb-4">
            <span className="inline-flex items-center rounded-full bg-primary text-on-primary px-3 py-0.5 text-[11px] font-semibold">
              Langkah 06
            </span>
            <h2 className="font-display text-2xl sm:text-[28px] font-bold text-ink mt-2">
              Data Pemesan &amp; Pengiriman
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="customerName"
                className="block text-xs font-bold uppercase tracking-wider text-pine mb-1.5"
              >
                Nama Lengkap <span className="text-red-700">*</span>
              </label>
              <input
                id="customerName"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nama penerima paket"
                className="w-full px-4 py-3 bg-ivory border border-pine/25 focus:border-pine focus:outline-none text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="customerEmail"
                className="block text-xs font-bold uppercase tracking-wider text-pine mb-1.5"
              >
                Email <span className="text-red-700">*</span>
              </label>
              <input
                id="customerEmail"
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full px-4 py-3 bg-ivory border border-pine/25 focus:border-pine focus:outline-none text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="customerWhatsapp"
                className="block text-xs font-bold uppercase tracking-wider text-pine mb-1.5"
              >
                Nomor WhatsApp Aktif <span className="text-red-700">*</span>
              </label>
              <input
                id="customerWhatsapp"
                type="tel"
                required
                value={customerWhatsapp}
                onChange={(e) => setCustomerWhatsapp(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full px-4 py-3 bg-ivory border border-pine/25 focus:border-pine focus:outline-none text-sm"
              />
              <p className="text-[11px] text-muted mt-1">
                Digunakan untuk konfirmasi preview layout &amp; update nomor resi pengiriman.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="shippingAddress"
                className="block text-xs font-bold uppercase tracking-wider text-pine mb-1.5"
              >
                Alamat Pengiriman Lengkap <span className="text-red-700">*</span>
              </label>
              <textarea
                id="shippingAddress"
                required
                rows={3}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, kecamatan, kota/kabupaten, kode pos"
                className="w-full px-4 py-3 bg-ivory border border-pine/25 focus:border-pine focus:outline-none text-sm"
              />
            </div>
          </div>
        </section>
      </div>

      {/* ================================================================
          KOLOM KANAN: LIVE PREVIEW BUKU & RINGKASAN CHECKOUT
         ================================================================ */}
      <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
        <div className="paper-card p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-hairline pb-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink">
              <BookOpen className="w-4 h-4 text-ink" />
              {isRefillPack
                ? "Preview Refill Pack"
                : isBinder
                  ? "Preview Archival Binder"
                  : "Preview Buku Saku"}
            </span>
            <span className="font-mono text-[11px] text-muted bg-surface-soft px-2.5 py-0.5 rounded-full">
              {size} • {pageCount} Hal
            </span>
          </div>

          {/* Switcher Cover Depan vs Isi Halaman with Motion layoutId */}
          {isCustomPhotoZine && (
            <div className="grid grid-cols-2 rounded-full bg-surface-soft border border-hairline p-1 text-[11px] font-semibold">
              {(
                [
                  { id: "cover", label: isRefillPack ? "Lembar Refill" : "Cover Depan" },
                  { id: "spread", label: "Isi Halaman" },
                ] as const
              ).map((tab) => {
                const active = sidebarPreviewTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSidebarPreviewTab(tab.id)}
                    className={`relative py-1.5 rounded-full transition-colors cursor-pointer ${
                      active ? "text-on-dark" : "text-muted hover:text-ink"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="order-sidebar-preview-pill"
                        transition={{ type: "spring", stiffness: 460, damping: 34 }}
                        className="absolute inset-0 rounded-full bg-ink"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Live Tactile Book Cover or Inside Spread Mockup */}
          <div className="flex justify-center py-3 px-2 bg-ivory border border-pine/20 rounded-[16px] min-h-[268px] items-center overflow-hidden">
            <AnimatePresence mode="wait">
            {activeProductKind === "standard_goods" && activeCatalogProduct?.image_url ? (
              <motion.img
                key="standard-goods-img"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.22 }}
                src={activeCatalogProduct.image_url}
                alt={activeCatalogProduct.name}
                className="max-h-60 w-auto object-contain border border-pine/15"
              />
            ) : isRefillPack && sidebarPreviewTab === "cover" ? (
              <motion.div
                key={`refill-mockup-${size}`}
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className={`relative ${size === "A6" ? "w-44 h-60" : "w-52 h-72"}`}
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-0 translate-x-2 translate-y-1.5 rounded-[4px] bg-surface-soft border border-hairline"
                />
                <div className="relative w-full h-full rounded-[4px] bg-canvas border border-pine/30 shadow-sm flex flex-col justify-between p-5 pl-8">
                  <div
                    aria-hidden="true"
                    className="absolute left-3 top-6 bottom-6 flex flex-col justify-between items-center"
                  >
                    {[0, 1, 2, 3, 4, 5].map((hole) => (
                      <span
                        key={hole}
                        className="w-2 h-2 rounded-full bg-canvas-mint border border-ink/30"
                      />
                    ))}
                  </div>
                  <div className="space-y-1">
                    <span className="inline-block rounded-full bg-surface-soft border border-hairline px-2 py-0.5 text-[9px] font-mono font-semibold uppercase tracking-wider text-ink">
                      Refill Pack • {size}
                    </span>
                    <p className="font-serif text-base font-bold text-ink leading-snug break-words">
                      {coverTitle.trim() || `${size} Refill Pack 20 Hal`}
                    </p>
                    <p className="text-[10px] text-muted leading-relaxed">
                      20 halaman cetak matte dua sisi 120 gsm siap pasang tanpa cover.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 my-2">
                    <div className="aspect-[4/3] rounded-[3px] bg-canvas-mint border border-hairline" />
                    <div className="aspect-[4/3] rounded-[3px] bg-surface-soft border border-hairline" />
                    <div className="col-span-2 aspect-[16/7] rounded-[3px] bg-canvas-mint/80 border border-hairline" />
                  </div>
                  <div className="flex items-center justify-between text-[9px] font-mono text-muted">
                    <span>TANPA COVER</span>
                    <BrandEmblem className="w-4 h-4" theme="print" />
                  </div>
                </div>
              </motion.div>
            ) : !isCustomPhotoZine || sidebarPreviewTab === "cover" ? (
              <motion.div
                key={`cover-mockup-${bindingType}-${size}-${coverImageStyle}-${hardwareColor}`}
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className={`relative border border-pine/25 shadow-sm transition-colors duration-300 flex flex-col justify-between overflow-hidden ${
                  isBinder ? "rounded-[4px] border-pine/35 shadow-md" : ""
                } ${
                  isCustomPhotoZine && coverImageStyle === "full" ? "px-5 pt-6 pb-4" : "px-5 pt-6 pb-4"
                } ${size === "A6" ? "w-44 h-60" : "w-52 h-72"}`}
                style={{
                  backgroundColor: activeCover.hex,
                  color:
                    isCustomPhotoZine && coverImageStyle === "full"
                      ? "#FAF8F3"
                      : activeCover.textHex,
                }}
              >
                {/* Full-Bleed Photo Layer Preview */}
                {isCustomPhotoZine && coverImageStyle === "full" && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={coverPreviewPhotoUrl}
                      alt="Simulasi foto penuh cover depan"
                      className={`absolute inset-0 w-full h-full object-cover ${
                        printColorMode === "bw" ? "grayscale contrast-105" : ""
                      }`}
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-b from-charcoal/45 via-charcoal/20 to-charcoal/55"
                      aria-hidden="true"
                    />
                  </>
                )}

                {/* Binding Spine Visual: Saddle-Stitch / Post-Bound Screws / 6-Ring */}
                {isPostBound ? (
                  <div
                    className="absolute inset-y-0 left-0 w-7 bg-ink/10 border-r border-ink/20 z-10 flex flex-col justify-between items-center py-7"
                    aria-hidden="true"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border shadow-xs flex items-center justify-center"
                      style={{
                        backgroundColor: activeHardware.hex,
                        borderColor: activeHardware.ringHex,
                      }}
                    >
                      <span className="w-2 h-[1px] bg-canvas/70 rotate-45 block" />
                    </span>
                    <span
                      className="w-3.5 h-3.5 rounded-full border shadow-xs flex items-center justify-center"
                      style={{
                        backgroundColor: activeHardware.hex,
                        borderColor: activeHardware.ringHex,
                      }}
                    >
                      <span className="w-2 h-[1px] bg-canvas/70 rotate-45 block" />
                    </span>
                  </div>
                ) : isRingBinder ? (
                  <div
                    className="absolute inset-y-0 left-0 w-6 bg-ink/10 border-r border-ink/20 z-10 flex flex-col justify-between items-center py-5"
                    aria-hidden="true"
                  >
                    {[0, 1, 2, 3, 4, 5].map((ring) => (
                      <span
                        key={ring}
                        className="w-4 h-2 -ml-2.5 rounded-full border-[1.5px] border-ink/70 bg-canvas/90 shadow-2xs"
                      />
                    ))}
                  </div>
                ) : (
                  <div
                    className="absolute left-2 top-4 bottom-4 w-[2px] opacity-75 z-10"
                    style={{
                      backgroundImage: `repeating-linear-gradient(to bottom, ${
                        isCustomPhotoZine && coverImageStyle === "full"
                          ? "#FAF8F3"
                          : activeCover.textHex
                      } 0px, ${
                        isCustomPhotoZine && coverImageStyle === "full"
                          ? "#FAF8F3"
                          : activeCover.textHex
                      } 8px, transparent 8px, transparent 15px)`,
                    }}
                    aria-hidden="true"
                  />
                )}

                {/* Editorial Cover Title & Subtitle */}
                <div className={`relative z-10 space-y-1.5 ${isBinder ? "pl-5" : "pl-2.5"}`}>
                  <p className="font-serif text-base sm:text-lg font-semibold leading-snug break-words">
                    {coverTitle.trim() || "Sore di Yogyakarta Vol. 1"}
                  </p>
                  {(!isCustomPhotoZine || coverImageStyle !== "framed") && (
                    <p className="text-[10px] opacity-85 leading-relaxed line-clamp-2">
                      {colophonText.trim() ||
                        "Catatan kecil perjalanan, kopi sore, dan sudut kota yang tak ingin lupa."}
                    </p>
                  )}
                </div>

                {/* Framed (Not Full) Photo Window Preview */}
                {isCustomPhotoZine && coverImageStyle === "framed" && (
                  <div className="relative z-10 pl-2.5 my-2 flex-1 min-h-0 flex items-center justify-center">
                    <div className="w-full h-full max-h-[120px] border border-pine/25 bg-offwhite p-1 shadow-xs overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={coverPreviewPhotoUrl}
                        alt="Simulasi foto berbingkai cover depan"
                        className={`w-full h-full object-cover ${
                          printColorMode === "bw" ? "grayscale contrast-105" : ""
                        }`}
                      />
                    </div>
                  </div>
                )}

                {/* Small Centered Horizontal Brand Logo at Bottom */}
                <div className="relative z-10 pl-2 flex items-center justify-center pt-2">
                  <div className="inline-flex items-center gap-1 select-none">
                    <BrandEmblem
                      className="w-4 h-4 shrink-0"
                      theme={
                        isCustomPhotoZine && coverImageStyle === "full"
                          ? "dark"
                          : "print"
                      }
                    />
                    <div className="flex flex-col leading-none">
                      <span className="font-display text-[10px] font-bold tracking-tight leading-none">
                        {isCustomPhotoZine && coverImageStyle === "full" ? (
                          <>
                            <span className="text-[#E5A91A]">kala</span>
                            <span className="text-[#FAF8F3]">paper</span>
                            <span className="text-[#E5A91A]">.</span>
                          </>
                        ) : (
                          <>
                            <span className="text-[#E5A91A]">kala</span>
                            <span className="text-[#1E4D36]">paper</span>
                            <span className="text-[#E5A91A]">.</span>
                          </>
                        )}
                      </span>
                      <span
                        className={`text-[4.5px] font-semibold uppercase tracking-[0.18em] mt-[2px] ${
                          isCustomPhotoZine && coverImageStyle === "full"
                            ? "text-[#FAF8F3]/80"
                            : "text-[#1E4D36]/75"
                        }`}
                      >
                        MEMORIES &amp; STORIES
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={`spread-mockup-${layoutTheme}-${previewSpreadIndex}`}
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="w-full space-y-2.5"
              >
                <div
                  className={
                    printColorMode === "bw"
                      ? "grayscale contrast-105 transition-all"
                      : "transition-all"
                  }
                >
                  <LayoutSpreadPreview
                    themeId={layoutTheme}
                    coverHex={activeCover.hex}
                    size={size}
                    pageCount={pageCount}
                    coverTitle={coverTitle}
                    spreadVariant={previewSpreadIndex}
                    compact
                  />
                </div>
                <p className="text-[10px] font-mono text-center text-pine/75 uppercase tracking-wider">
                  {activeTheme.name}
                  {printColorMode === "bw" ? " • B&W" : ""} •{" "}
                  {previewSpreadIndex === 0 ? "Hal 02–03" : "Hal 08–09"}
                </p>
              </motion.div>
            )}
            </AnimatePresence>
          </div>

          {/* Ringkasan Spesifikasi */}
          <dl className="space-y-2 text-xs bg-surface-soft rounded-[16px] p-4 border border-hairline">
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Paket</dt>
              <dd className="font-bold text-pine text-right">{activeVariant.name}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Jenis Jilid</dt>
              <dd className="font-semibold text-charcoal text-right">
                {activeBindingMeta.shortLabel}
              </dd>
            </div>
            {isPostBound && (
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Warna Baut</dt>
                <dd className="font-semibold text-charcoal text-right inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full border inline-block shrink-0"
                    style={{
                      backgroundColor: activeHardware.hex,
                      borderColor: activeHardware.ringHex,
                    }}
                  />
                  <span>{activeHardware.name}</span>
                </dd>
              </div>
            )}
            {activeProductKind !== "standard_goods" && (
              <div className="flex justify-between gap-2">
                <dt className="text-muted">
                  {isRefillPack
                    ? "Cover"
                    : isBinder
                      ? "Hardcover 220 gsm"
                      : "Cover 220 gsm"}
                </dt>
                <dd className="font-semibold text-charcoal text-right">
                  {isRefillPack ? "Tanpa Cover (Isi Ulang)" : activeCover.name}
                </dd>
              </div>
            )}
            {isCustomPhotoZine && (
              <>
                {!isRefillPack && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">Gaya Cover</dt>
                    <dd className="font-semibold text-charcoal text-right">
                      {getCoverImageStyleMeta(coverImageStyle).shortLabel}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Template</dt>
                  <dd className="font-semibold text-charcoal text-right">{activeTheme.name}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Warna Cetak Isi</dt>
                  <dd className="font-semibold text-charcoal text-right">
                    {printColorMode === "bw" ? "Hitam Putih (B&W)" : "Berwarna (Full Color)"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Foto</dt>
                  <dd className="font-semibold text-charcoal text-right">
                    {photoSource === "upload"
                      ? `${localPhotos.length} file dipilih`
                      : gdriveLink
                        ? "Tautan Google Drive"
                        : "Belum diisi"}
                  </dd>
                </div>
              </>
            )}
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Jumlah</dt>
              <dd className="font-semibold text-charcoal text-right">{quantity} buku</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Ongkos Kirim</dt>
              <dd className="font-bold text-pine text-right">
                Gratis <span className="font-normal text-muted">(Seluruh Indonesia)</span>
              </dd>
            </div>
            <div className="flex justify-between gap-2 pt-3 mt-2 border-t-[1.5px] border-pine/25 items-baseline">
              <dt className="text-sm font-bold text-pine">Total Estimasi</dt>
              <dd className="font-serif text-2xl font-extrabold text-pine">
                {formatIDR(totalAmount)}
              </dd>
            </div>
          </dl>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 bg-red-50 border border-red-400 text-red-900 p-3 text-xs leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {uploadProgressText && (
            <div className="bg-canvas-mint border border-ink/25 rounded-[16px] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-ink">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>{uploadProgressText}</span>
                </span>
                {uploadProgressPercent !== null && (
                  <span className="font-mono font-bold">{uploadProgressPercent}%</span>
                )}
              </div>
              {uploadProgressPercent !== null && (
                <div className="w-full h-2 bg-canvas border border-ink/20 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-200"
                    style={{ width: `${uploadProgressPercent}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {isSelectedProductOutOfStock && (
            <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-[16px] px-3.5 py-3 text-xs text-red-900">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-error" />
              <p className="leading-relaxed">
                <strong>Stok produk ini sedang habis.</strong> Silakan pilih paket atau ukuran lain
                yang masih tersedia di Langkah 01 atau di{" "}
                <Link href="/katalog" className="underline font-semibold text-ink">
                  halaman Katalog
                </Link>
                .
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="jr-btn-green w-full h-12 px-5 text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {isSelectedProductOutOfStock ? (
              <span>Stok Tidak Tersedia — Cek Paket Lain</span>
            ) : submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Memproses Pesanan...
              </>
            ) : (
              <>
                Lanjut ke Pembayaran
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <p className="text-[11px] text-muted text-center leading-relaxed">
            Pembayaran diproses aman melalui{" "}
            <strong className="text-pine">DOKU</strong> (QRIS, VA, E-Wallet, Kartu) &amp;{" "}
            <strong className="text-pine">gratis ongkir seluruh Indonesia</strong>. Estimasi cetak
            &amp; jahit tangan 2–3 hari kerja.
          </p>
        </div>

        <div className="paper-card-subtle p-4 text-xs text-muted">
          <p className="leading-relaxed">
            Bingung memilih jumlah foto atau butuh bantuan sebelum pesan? Hubungi kami di Instagram{" "}
            <a
              href="https://instagram.com/kalapaperid"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-pine underline"
            >
              @kalapaperid
            </a>
            .
          </p>
        </div>
      </aside>

      {/* Mobile Sticky Checkout Bar (< lg) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-offwhite/95 backdrop-blur-sm border-t border-pine/20 px-4 py-3 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-mono uppercase tracking-wider text-pine/80 truncate">
              {activeBindingMeta.shortLabel} • {size} • {pageCount} Hal
            </p>
            <p className="font-serif text-lg font-extrabold text-pine leading-tight">
              {formatIDR(totalAmount)}
            </p>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="editorial-btn-primary shrink-0 px-4 py-2.5 text-xs inline-flex items-center gap-1.5 rounded-sm disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Proses...
              </>
            ) : (
              <>
                Bayar Sekarang
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmClearPhotos}
        eyebrow="Hapus Pilihan Foto"
        title={`Hapus semua ${localPhotos.length} file yang sudah dipilih?`}
        description="Daftar foto yang sudah kamu pilih akan dikosongkan dan kamu perlu memilih ulang file dari perangkatmu."
        confirmLabel="Ya, Hapus Semua"
        variant="danger"
        onCancel={() => setConfirmClearPhotos(false)}
        onConfirm={() => {
          clearAllLocalPhotos();
          setPhotoSelectionWarning(null);
          setConfirmClearPhotos(false);
        }}
      />
    </form>
  );
}
