"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  PackageX,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import {
  BINDING_TYPES,
  PRODUCT_CATEGORIES,
  PRODUCT_KINDS,
  formatIDR,
  getDefaultProductColors,
  getProductCategoryLabel,
  isProductEffectivelyOutOfStock,
  normalizeBindingType,
  pickContrastTextOnCover,
  resolveProductColors,
  resolveProductKind,
} from "@/lib/catalog";
import { AdminDropdown } from "@/components/AdminDropdown";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import type {
  BindingType,
  Product,
  ProductCategory,
  ProductColorOption,
  ProductKind,
} from "@/types/database";

const SIZE_PRESETS = ["A6", "A5", "B5", "15×15 cm", "Custom"];

function DynamicColorsEditor({
  colors,
  onChange,
}: {
  colors: ProductColorOption[];
  onChange: (next: ProductColorOption[]) => void;
}) {
  const handleAddColor = () => {
    const idx = colors.length + 1;
    const defaultHex = "#C97B5A";
    onChange([
      ...colors,
      {
        id: `warna_${Date.now().toString(36)}_${idx}`,
        name: `Warna Baru ${idx}`,
        hex: defaultHex,
        textOnCover: pickContrastTextOnCover(defaultHex),
        image_url: null,
        in_stock: true,
      },
    ]);
  };

  const handleUpdate = (idx: number, patch: Partial<ProductColorOption>) => {
    onChange(
      colors.map((c, i) => {
        if (i !== idx) return c;
        const next = { ...c, ...patch };
        if (patch.name !== undefined && !["kuning", "biru", "hijau", "merah_muda"].includes(c.id)) {
          const slug = patch.name
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "_")
            .replace(/^_+|_+$/g, "");
          if (slug) next.id = slug;
        }
        return next;
      })
    );
  };

  const handleRemove = (idx: number) => {
    if (colors.length <= 1) return;
    onChange(colors.filter((_, i) => i !== idx));
  };

  return (
    <div className="sm:col-span-2 border border-pine/20 bg-ivory/70 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-pine" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-pine">
              Pilihan Warna Cover Dinamis ({colors.length})
            </p>
            <p className="text-[11px] text-muted">
              Atur warna yang tersedia untuk produk ini, tambah warna kustom, atau tandai warna tertentu sedang habis.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange(getDefaultProductColors())}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-offwhite border border-pine/25 text-pine hover:border-pine cursor-pointer"
            title="Kembalikan ke 4 warna pastel bawaan"
          >
            <RotateCcw className="w-3 h-3" />
            Reset 4 Bawaan
          </button>
          <button
            type="button"
            onClick={handleAddColor}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-pine text-ivory border border-pine hover:bg-pine-dark cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            Tambah Warna
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {colors.map((clr, idx) => {
          const inStock = clr.in_stock !== false;
          return (
            <div
              key={`${clr.id}-${idx}`}
              className={`border p-3 bg-offwhite space-y-2.5 ${
                inStock ? "border-pine/20" : "border-red-300 bg-red-50/40"
              }`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                {/* Color Picker + Hex */}
                <div className="sm:col-span-3 flex items-center gap-2">
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(clr.hex) ? clr.hex : "#D4D49E"}
                    onChange={(e) => {
                      const nextHex = e.target.value.toUpperCase();
                      handleUpdate(idx, {
                        hex: nextHex,
                        textOnCover: pickContrastTextOnCover(nextHex),
                      });
                    }}
                    aria-label={`Pilih kode warna ${clr.name}`}
                    className="w-9 h-9 p-0.5 border border-pine/30 bg-ivory cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={clr.hex}
                    onChange={(e) => handleUpdate(idx, { hex: e.target.value })}
                    placeholder="#D4D49E"
                    className="w-full px-2 py-1.5 bg-ivory border border-pine/25 font-mono text-[11px] uppercase focus:border-pine focus:outline-none"
                  />
                </div>

                {/* Nama Warna */}
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    required
                    value={clr.name}
                    onChange={(e) => handleUpdate(idx, { name: e.target.value })}
                    placeholder="Nama warna (mis. Terracotta)"
                    className="w-full px-2.5 py-1.5 bg-ivory border border-pine/25 text-xs font-semibold focus:border-pine focus:outline-none"
                  />
                </div>

                {/* Warna Teks di Cover */}
                <div className="sm:col-span-3">
                  <AdminDropdown<"pine" | "ivory" | "charcoal">
                    ariaLabel={`Warna teks untuk ${clr.name}`}
                    size="compact"
                    bgClass="bg-ivory"
                    value={clr.textOnCover ?? pickContrastTextOnCover(clr.hex)}
                    onChange={(val) => handleUpdate(idx, { textOnCover: val })}
                    options={[
                      { value: "pine", label: "Teks Hijau Pinus" },
                      { value: "ivory", label: "Teks Putih Gading" },
                      { value: "charcoal", label: "Teks Arang Gelap" },
                    ]}
                  />
                </div>

                {/* Stok Warna + Hapus */}
                <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleUpdate(idx, { in_stock: !inStock })}
                    className={`px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider border cursor-pointer ${
                      inStock
                        ? "bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100"
                        : "bg-red-100 text-red-800 border-red-300 hover:bg-red-200"
                    }`}
                    title={inStock ? "Klik untuk tandai warna ini habis" : "Klik untuk tandai warna ini tersedia"}
                  >
                    {inStock ? "Tersedia" : "Habis"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    disabled={colors.length <= 1}
                    className="p-1.5 text-muted hover:text-red-700 disabled:opacity-30 cursor-pointer"
                    title="Hapus warna"
                    aria-label={`Hapus warna ${clr.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Opsional URL Foto Katalog khusus warna ini */}
              <input
                type="text"
                value={clr.image_url ?? ""}
                onChange={(e) =>
                  handleUpdate(idx, {
                    image_url: e.target.value.trim() ? e.target.value : null,
                  })
                }
                placeholder="URL foto khusus warna ini (opsional — kosongkan untuk foto bawaan)"
                className="w-full px-2.5 py-1.5 bg-ivory/80 border border-pine/15 text-[11px] text-muted focus:text-charcoal focus:border-pine focus:outline-none"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface AdminProductsManagerProps {
  initialProducts: Product[];
}

export function AdminProductsManager({ initialProducts }: AdminProductsManagerProps) {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialProducts[0]?.id ?? null
  );
  const [showAddForm, setShowAddForm] = useState(false);

  const selectedProduct = products.find((p) => p.id === selectedId) ?? null;

  // Edit form states
  const [editName, setEditName] = useState(selectedProduct?.name ?? "");
  const [editCategory, setEditCategory] = useState<ProductCategory>(
    selectedProduct?.category ?? "photo_zine"
  );
  const [editKind, setEditKind] = useState<ProductKind>(
    resolveProductKind(selectedProduct)
  );
  const [editBindingType, setEditBindingType] = useState<BindingType>(
    normalizeBindingType(selectedProduct?.binding_type)
  );
  const [editSize, setEditSize] = useState<string>(selectedProduct?.size ?? "A5");
  const [editDimensions, setEditDimensions] = useState<string>(
    selectedProduct?.dimensions_label ?? ""
  );
  const [editPages, setEditPages] = useState<string>(
    String(selectedProduct?.page_count ?? 24)
  );
  const [editPrice, setEditPrice] = useState(String(selectedProduct?.price_idr ?? 129000));
  const [editPhotoSlot, setEditPhotoSlot] = useState(selectedProduct?.photo_slot_count ?? "");
  const [editImageUrl, setEditImageUrl] = useState(selectedProduct?.image_url ?? "");
  const [editBadge, setEditBadge] = useState(selectedProduct?.badge ?? "");
  const [editDescription, setEditDescription] = useState(selectedProduct?.description ?? "");
  const [editSortOrder, setEditSortOrder] = useState(String(selectedProduct?.sort_order ?? 1));
  const [editIsActive, setEditIsActive] = useState(selectedProduct?.is_active ?? true);
  const [editIsOutOfStock, setEditIsOutOfStock] = useState(
    selectedProduct?.is_out_of_stock ?? false
  );
  const [editColors, setEditColors] = useState<ProductColorOption[]>(() =>
    resolveProductColors(selectedProduct)
  );

  // Add new product form states
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<ProductCategory>("photo_zine");
  const [newKind, setNewKind] = useState<ProductKind>("custom_photo_zine");
  const [newBindingType, setNewBindingType] = useState<BindingType>("saddle_stitch");
  const [newSize, setNewSize] = useState<string>("A5");
  const [newDimensions, setNewDimensions] = useState<string>("");
  const [newPages, setNewPages] = useState<string>("24");
  const [newPrice, setNewPrice] = useState("129000");
  const [newPhotoSlot, setNewPhotoSlot] = useState("22–28 Foto");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newBadge, setNewBadge] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newIsOutOfStock, setNewIsOutOfStock] = useState(false);
  const [newColors, setNewColors] = useState<ProductColorOption[]>(() =>
    getDefaultProductColors()
  );

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pendingDeleteProduct, setPendingDeleteProduct] = useState<Product | null>(null);

  const selectProduct = (p: Product) => {
    setSelectedId(p.id);
    setEditName(p.name);
    setEditCategory(p.category ?? "photo_zine");
    setEditKind(resolveProductKind(p));
    setEditBindingType(normalizeBindingType(p.binding_type));
    setEditSize(p.size);
    setEditDimensions(p.dimensions_label ?? "");
    setEditPages(String(p.page_count));
    setEditPrice(String(p.price_idr));
    setEditPhotoSlot(p.photo_slot_count);
    setEditImageUrl(p.image_url ?? "");
    setEditBadge(p.badge ?? "");
    setEditDescription(p.description);
    setEditSortOrder(String(p.sort_order));
    setEditIsActive(p.is_active);
    setEditIsOutOfStock(Boolean(p.is_out_of_stock));
    setEditColors(resolveProductColors(p));
    setFeedback(null);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/products/${selectedProduct.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          category: editCategory,
          product_kind: editKind,
          binding_type: editBindingType,
          size: editSize.trim(),
          dimensions_label: editDimensions.trim() || null,
          page_count: Number(editPages) || 0,
          price_idr: Number(editPrice),
          photo_slot_count: editPhotoSlot.trim(),
          image_url: editImageUrl.trim() || null,
          badge: editBadge.trim() || null,
          description: editDescription.trim(),
          sort_order: Number(editSortOrder) || 0,
          is_active: editIsActive,
          is_out_of_stock: editIsOutOfStock,
          available_colors: editKind === "standard_goods" ? null : editColors,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memperbarui produk.");
      }

      const updated = data.product as Product;
      setProducts((prev) =>
        prev
          .map((item) => (item.id === updated.id ? updated : item))
          .sort((a, b) => a.sort_order - b.sort_order)
      );
      setFeedback(`"${updated.name}" berhasil disimpan & disinkronkan ke Toko.`);
      router.refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Gagal memperbarui produk.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (p: Product) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !p.is_active }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengubah status aktif.");

      const updated = data.product as Product;
      setProducts((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      if (selectedId === updated.id) setEditIsActive(updated.is_active);
      setFeedback(
        `"${updated.name}" kini ${updated.is_active ? "Aktif di Katalog" : "Disembunyikan dari Katalog"}.`
      );
      router.refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Gagal mengubah status produk.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStock = async (p: Product) => {
    setSaving(true);
    setFeedback(null);
    try {
      const nextOut = !Boolean(p.is_out_of_stock);
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_out_of_stock: nextOut }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengubah status stok.");

      const updated = data.product as Product;
      setProducts((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      if (selectedId === updated.id) {
        setEditIsOutOfStock(Boolean(updated.is_out_of_stock));
      }
      setFeedback(
        `"${updated.name}" ditandai ${updated.is_out_of_stock ? "Stok Habis" : "Stok Tersedia"}.`
      );
      router.refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Gagal mengubah status stok.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          category: newCategory,
          product_kind: newKind,
          binding_type: newBindingType,
          size: newSize.trim(),
          dimensions_label: newDimensions.trim() || null,
          page_count: Number(newPages) || 0,
          price_idr: Number(newPrice),
          photo_slot_count: newPhotoSlot.trim(),
          image_url: newImageUrl.trim() || null,
          badge: newBadge.trim() || null,
          description: newDescription.trim(),
          sort_order: products.length + 1,
          is_active: true,
          is_out_of_stock: newIsOutOfStock,
          available_colors: newKind === "standard_goods" ? null : newColors,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menambah produk.");

      const created = data.product as Product;
      setProducts((prev) => [...prev, created].sort((a, b) => a.sort_order - b.sort_order));
      selectProduct(created);
      setShowAddForm(false);
      setNewName("");
      setNewDescription("");
      setNewDimensions("");
      setNewImageUrl("");
      setNewBadge("");
      setNewIsOutOfStock(false);
      setNewColors(getDefaultProductColors());
      setFeedback(`Produk baru "${created.name}" berhasil ditambahkan.`);
      router.refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Gagal menambah produk.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus produk.");

      const nextList = products.filter((item) => item.id !== p.id);
      setProducts(nextList);
      if (selectedId === p.id) {
        if (nextList[0]) selectProduct(nextList[0]);
        else setSelectedId(null);
      }
      setFeedback(`"${p.name}" berhasil dihapus.`);
      setPendingDeleteProduct(null);
      router.refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Gagal menghapus produk.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-pine">
            Kelola Produk &amp; Harga Katalog
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Setiap perubahan harga langsung tersinkron ke Landing Page (/), Form Order (/order),
            dan tagihan DOKU Checkout.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="editorial-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs rounded-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showAddForm ? "Tutup Form Tambah" : "Tambah Produk Baru"}
        </button>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 text-xs font-semibold text-ink bg-canvas-mint border border-ink/20 rounded-[16px] px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Form Tambah Produk Baru */}
      {showAddForm && (
        <form
          onSubmit={handleCreateProduct}
          className="paper-card p-5 sm:p-6 space-y-4 bg-offwhite"
        >
          <h3 className="font-serif text-lg font-bold text-pine border-b border-dashed border-pine/30 pb-2">
            Tambah Varian / Produk Baru
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                Nama Produk
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Contoh: A6 Pocket Zine 32 Hal"
                className="w-full px-3 py-2.5 bg-ivory border border-pine/25 text-sm sm:text-xs focus:border-pine focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                Harga (IDR)
              </label>
              <input
                type="number"
                required
                min={1000}
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="w-full px-3 py-2.5 bg-ivory border border-pine/25 font-mono text-sm sm:text-xs focus:border-pine focus:outline-none"
              />
            </div>
            <AdminDropdown
              label="Kategori"
              value={newCategory}
              options={PRODUCT_CATEGORIES.map((c) => ({
                value: c.id,
                label: c.label,
              }))}
              onChange={setNewCategory}
              bgClass="bg-ivory"
            />
            <AdminDropdown
              label="Alur Pemesanan Produk"
              value={newKind}
              options={PRODUCT_KINDS.map((k) => ({
                value: k.id,
                label: k.label,
                description: k.description,
              }))}
              onChange={setNewKind}
              bgClass="bg-ivory"
            />
            <AdminDropdown
              label="Jenis Jilid (Binding Type)"
              value={newBindingType}
              options={BINDING_TYPES.map((b) => ({
                value: b.id,
                label: b.shortLabel,
                description: b.tagline,
              }))}
              onChange={setNewBindingType}
              bgClass="bg-ivory"
            />
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                Ukuran
              </label>
              <input
                type="text"
                list="kalapaper-size-presets"
                required
                value={newSize}
                onChange={(e) => setNewSize(e.target.value)}
                placeholder="A5 / A6 / B5"
                className="w-full px-3 py-2.5 bg-ivory border border-pine/25 text-sm sm:text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                Jumlah Halaman (0 jika non-buku)
              </label>
              <input
                type="number"
                min={0}
                value={newPages}
                onChange={(e) => setNewPages(e.target.value)}
                className="w-full px-3 py-2.5 bg-ivory border border-pine/25 font-mono text-sm sm:text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                Label Dimensi (Opsional)
              </label>
              <input
                type="text"
                value={newDimensions}
                onChange={(e) => setNewDimensions(e.target.value)}
                placeholder="14,8 × 21 cm"
                className="w-full px-3 py-2.5 bg-ivory border border-pine/25 text-sm sm:text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                Kapasitas Foto / Isi
              </label>
              <input
                type="text"
                value={newPhotoSlot}
                onChange={(e) => setNewPhotoSlot(e.target.value)}
                placeholder="22–28 Foto / 80 Hal Polos"
                className="w-full px-3 py-2.5 bg-ivory border border-pine/25 text-sm sm:text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                URL Foto Katalog (Opsional)
              </label>
              <input
                type="text"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="/images/catalog/... atau https://..."
                className="w-full px-3 py-2.5 bg-ivory border border-pine/25 text-sm sm:text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                Badge (Opsional)
              </label>
              <input
                type="text"
                value={newBadge}
                onChange={(e) => setNewBadge(e.target.value)}
                placeholder="Paling Populer"
                className="w-full px-3 py-2.5 bg-ivory border border-pine/25 text-sm sm:text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                Deskripsi
              </label>
              <input
                type="text"
                required
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Deskripsi singkat paket zine..."
                className="w-full px-3 py-2.5 bg-ivory border border-pine/25 text-sm sm:text-xs"
              />
            </div>
            <div className="flex items-end pb-1">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-red-700">
                <input
                  type="checkbox"
                  checked={newIsOutOfStock}
                  onChange={(e) => setNewIsOutOfStock(e.target.checked)}
                  className="w-4 h-4 accent-red-700"
                />
                Tandai Stok Habis
              </label>
            </div>
            {newKind !== "standard_goods" && (
              <div className="sm:col-span-3">
                <DynamicColorsEditor colors={newColors} onChange={setNewColors} />
              </div>
            )}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="editorial-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs rounded-sm disabled:opacity-60 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Simpan Produk Baru
          </button>
        </form>
      )}

      {/* Split Panel: Daftar Produk (Kiri) & Editor Harga/Detail (Kanan) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-3">
          {products.map((p) => {
            const isSelected = p.id === selectedId;
            return (
              <div
                key={p.id}
                onClick={() => selectProduct(p)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") selectProduct(p);
                }}
                className={`p-4 border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-offwhite border-pine ring-1 ring-pine/25"
                    : "bg-offwhite/70 border-pine/30 hover:border-pine"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] text-muted uppercase">
                      #{p.sort_order} • {getProductCategoryLabel(p.category)} • {p.size}
                      {p.page_count > 0 ? ` • ${p.page_count} Hal` : ""}
                    </p>
                    <h3 className="font-serif text-base font-bold text-pine mt-0.5">
                      {p.name}
                    </h3>
                  </div>
                  <span className="font-serif text-lg font-extrabold text-pine shrink-0">
                    {formatIDR(p.price_idr)}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 border font-bold ${
                        p.is_active
                          ? "bg-pine text-ivory border-pine"
                          : "bg-charcoal/10 text-charcoal border-charcoal/30"
                      }`}
                    >
                      {p.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                    {isProductEffectivelyOutOfStock(p) && (
                      <span className="px-2 py-0.5 bg-red-100 border border-red-300 font-bold text-red-800">
                        Stok Habis
                      </span>
                    )}
                    {p.badge && (
                      <span className="px-2.5 py-0.5 rounded-full bg-primary border border-ink font-semibold text-on-primary">
                        {p.badge}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleStock(p);
                      }}
                      className="inline-flex items-center gap-1 text-red-700 hover:underline font-semibold cursor-pointer"
                      title={
                        p.is_out_of_stock
                          ? "Tandai stok kembali tersedia"
                          : "Tandai produk ini stok habis"
                      }
                    >
                      <PackageX className="w-3.5 h-3.5" />
                      {p.is_out_of_stock ? "Stok Tersedia" : "Tandai Habis"}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleActive(p);
                      }}
                      className="inline-flex items-center gap-1 text-pine hover:underline font-semibold cursor-pointer"
                      title={p.is_active ? "Sembunyikan dari Katalog" : "Tampilkan di Katalog"}
                    >
                      {p.is_active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {p.is_active ? "Sembunyikan" : "Aktifkan"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-7">
          {!selectedProduct ? (
            <div className="paper-card p-10 text-center text-sm text-muted">
              Pilih salah satu produk di sebelah kiri untuk mengubah harga dan detailnya.
            </div>
          ) : (
            <form onSubmit={handleSaveProduct} className="paper-card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-pine/30 pb-3">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-muted">
                    Slug: {selectedProduct.slug}
                  </p>
                  <h3 className="font-serif text-xl font-bold text-pine">
                    Edit: {selectedProduct.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingDeleteProduct(selectedProduct)}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700 hover:text-red-900 border border-red-300 bg-red-50 px-3 py-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    Nama Produk
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2.5 bg-ivory border border-pine/25 text-sm sm:text-xs font-semibold focus:border-pine focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    Harga Satuan (IDR)
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    step={1000}
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full px-3 py-2.5 bg-ivory border border-pine/25 font-mono text-sm sm:text-xs font-bold text-pine focus:border-pine focus:outline-none"
                  />
                </div>

                <AdminDropdown
                  label="Kategori Katalog"
                  value={editCategory}
                  options={PRODUCT_CATEGORIES.map((c) => ({
                    value: c.id,
                    label: c.label,
                  }))}
                  onChange={setEditCategory}
                  bgClass="bg-ivory"
                />

                <AdminDropdown
                  label="Alur Pemesanan Produk"
                  value={editKind}
                  options={PRODUCT_KINDS.map((k) => ({
                    value: k.id,
                    label: k.label,
                    description: k.description,
                  }))}
                  onChange={setEditKind}
                  bgClass="bg-ivory"
                />

                <div className="sm:col-span-2">
                  <AdminDropdown
                    label="Jenis Jilid (Binding Type)"
                    value={editBindingType}
                    options={BINDING_TYPES.map((b) => ({
                      value: b.id,
                      label: b.label,
                      description: b.tagline,
                    }))}
                    onChange={setEditBindingType}
                    bgClass="bg-ivory"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    Ukuran Produk
                  </label>
                  <input
                    type="text"
                    list="kalapaper-size-presets"
                    required
                    value={editSize}
                    onChange={(e) => setEditSize(e.target.value)}
                    className="w-full px-3 py-2.5 bg-ivory border border-pine/25 text-sm sm:text-xs focus:border-pine focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    Jumlah Halaman (0 jika non-buku)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editPages}
                    onChange={(e) => setEditPages(e.target.value)}
                    className="w-full px-3 py-2.5 bg-ivory border border-pine/25 font-mono text-sm sm:text-xs focus:border-pine focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    Label Dimensi (Opsional)
                  </label>
                  <input
                    type="text"
                    value={editDimensions}
                    onChange={(e) => setEditDimensions(e.target.value)}
                    placeholder="Contoh: 14,8 × 21 cm"
                    className="w-full px-3 py-2.5 bg-ivory border border-pine/25 text-sm sm:text-xs focus:border-pine focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    Kapasitas Foto / Isi
                  </label>
                  <input
                    type="text"
                    value={editPhotoSlot}
                    onChange={(e) => setEditPhotoSlot(e.target.value)}
                    className="w-full px-3 py-2.5 bg-ivory border border-pine/25 text-sm sm:text-xs focus:border-pine focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    URL Foto Katalog Kustom (Opsional)
                  </label>
                  <input
                    type="text"
                    value={editImageUrl}
                    onChange={(e) => setEditImageUrl(e.target.value)}
                    placeholder="Kosongkan untuk memakai foto bawaan zine, atau isi /images/... / https://..."
                    className="w-full px-3 py-2.5 bg-ivory border border-pine/25 text-sm sm:text-xs focus:border-pine focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    Badge Katalog (Opsional)
                  </label>
                  <input
                    type="text"
                    value={editBadge}
                    onChange={(e) => setEditBadge(e.target.value)}
                    placeholder="Contoh: Paling Populer"
                    className="w-full px-3 py-2.5 bg-ivory border border-pine/25 text-sm sm:text-xs focus:border-pine focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    Urutan Tampil
                  </label>
                  <input
                    type="number"
                    value={editSortOrder}
                    onChange={(e) => setEditSortOrder(e.target.value)}
                    className="w-full px-3 py-2.5 bg-ivory border border-pine/25 font-mono text-sm sm:text-xs focus:border-pine focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-5 sm:col-span-2 pt-1">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-xs font-bold text-pine">
                    <input
                      type="checkbox"
                      checked={editIsActive}
                      onChange={(e) => setEditIsActive(e.target.checked)}
                      className="w-4 h-4 accent-pine"
                    />
                    Tampilkan aktif di Katalog
                  </label>

                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-xs font-bold text-red-700">
                    <input
                      type="checkbox"
                      checked={editIsOutOfStock}
                      onChange={(e) => setEditIsOutOfStock(e.target.checked)}
                      className="w-4 h-4 accent-red-700"
                    />
                    Stok Habis (tampil di katalog, tidak bisa dipesan)
                  </label>
                </div>

                {editKind !== "standard_goods" && (
                  <DynamicColorsEditor colors={editColors} onChange={setEditColors} />
                )}

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
                    Deskripsi Produk
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full px-3 py-2 bg-ivory border border-pine/25 text-sm sm:text-xs focus:border-pine focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="editorial-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs rounded-sm disabled:opacity-60 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Simpan Perubahan Produk
              </button>
            </form>
          )}
        </div>
      </div>
      <datalist id="kalapaper-size-presets">
        {SIZE_PRESETS.map((sz) => (
          <option key={sz} value={sz} />
        ))}
      </datalist>

      <ConfirmDialog
        open={Boolean(pendingDeleteProduct)}
        eyebrow="Hapus Produk Katalog"
        title={
          pendingDeleteProduct
            ? `Hapus "${pendingDeleteProduct.name}"?`
            : "Hapus produk?"
        }
        description={
          <>
            Produk ini akan dihapus permanen dari daftar katalog Kalapaper. Pesanan lama yang
            sudah tercatat tetap tersimpan aman.
          </>
        }
        confirmLabel="Ya, Hapus Produk"
        variant="danger"
        loading={saving}
        onCancel={() => setPendingDeleteProduct(null)}
        onConfirm={() => {
          if (pendingDeleteProduct) {
            void handleDeleteProduct(pendingDeleteProduct);
          }
        }}
      />
    </div>
  );
}
