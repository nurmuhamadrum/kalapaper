"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import {
  PRODUCT_CATEGORIES,
  PRODUCT_KINDS,
  formatIDR,
  getProductCategoryLabel,
  resolveProductKind,
} from "@/lib/catalog";
import { AdminDropdown } from "@/components/AdminDropdown";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import type { Product, ProductCategory, ProductKind } from "@/types/database";

const SIZE_PRESETS = ["A6", "A5", "B5", "15×15 cm", "Custom"];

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

  // Add new product form states
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<ProductCategory>("photo_zine");
  const [newKind, setNewKind] = useState<ProductKind>("custom_photo_zine");
  const [newSize, setNewSize] = useState<string>("A5");
  const [newDimensions, setNewDimensions] = useState<string>("");
  const [newPages, setNewPages] = useState<string>("24");
  const [newPrice, setNewPrice] = useState("129000");
  const [newPhotoSlot, setNewPhotoSlot] = useState("22–28 Foto");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newBadge, setNewBadge] = useState("");
  const [newDescription, setNewDescription] = useState("");

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pendingDeleteProduct, setPendingDeleteProduct] = useState<Product | null>(null);

  const selectProduct = (p: Product) => {
    setSelectedId(p.id);
    setEditName(p.name);
    setEditCategory(p.category ?? "photo_zine");
    setEditKind(resolveProductKind(p));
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
        <div className="flex items-center gap-2 text-xs font-semibold text-pine bg-turmeric/15 border border-pine/25 px-4 py-3">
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

                <div className="mt-3 flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 border font-bold ${
                        p.is_active
                          ? "bg-pine text-ivory border-pine"
                          : "bg-charcoal/10 text-charcoal border-charcoal/30"
                      }`}
                    >
                      {p.is_active ? "Aktif di Katalog" : "Nonaktif"}
                    </span>
                    {p.badge && (
                      <span className="px-2 py-0.5 bg-turmeric/30 border border-pine/40 font-semibold text-pine">
                        {p.badge}
                      </span>
                    )}
                  </div>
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

                <div className="flex items-end pb-1">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-xs font-bold text-pine">
                    <input
                      type="checkbox"
                      checked={editIsActive}
                      onChange={(e) => setEditIsActive(e.target.checked)}
                      className="w-4 h-4 accent-pine"
                    />
                    Tampilkan aktif di Katalog Landing Page
                  </label>
                </div>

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
