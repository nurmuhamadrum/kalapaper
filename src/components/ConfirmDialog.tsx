"use client";

import React, { useEffect } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Trash2, X } from "lucide-react";

export type ConfirmDialogVariant = "danger" | "primary" | "warning";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  eyebrow?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmDialogVariant;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  eyebrow = "Konfirmasi",
  confirmLabel = "Ya, Lanjutkan",
  cancelLabel = "Batal",
  variant = "primary",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        onCancel();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [loading, onCancel, open]);

  if (!open) return null;

  const iconBoxClass =
    variant === "danger"
      ? "bg-red-50 text-red-700 border-red-300"
      : variant === "warning"
        ? "bg-turmeric/25 text-pine border-pine/40"
        : "bg-pine/10 text-pine border-pine/30";

  const confirmBtnClass =
    variant === "danger"
      ? "inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold bg-red-700 text-ivory border border-red-800 hover:bg-red-800 rounded-sm cursor-pointer disabled:opacity-60 transition-colors"
      : variant === "warning"
        ? "inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold bg-turmeric text-pine border border-pine hover:bg-turmeric-hover rounded-sm cursor-pointer disabled:opacity-60 transition-colors"
        : "editorial-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs rounded-sm cursor-pointer disabled:opacity-60";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kalapaper-confirm-title"
      onClick={() => {
        if (!loading) onCancel();
      }}
      className="fixed inset-0 z-50 bg-charcoal/55 backdrop-blur-[1px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-md w-full paper-card bg-offwhite p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-9 h-9 shrink-0 border flex items-center justify-center ${iconBoxClass}`}
            >
              {variant === "danger" ? (
                <Trash2 className="w-4 h-4" />
              ) : variant === "warning" ? (
                <AlertTriangle className="w-4 h-4" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-muted">
                {eyebrow}
              </p>
              <h3
                id="kalapaper-confirm-title"
                className="font-serif text-lg font-bold text-pine mt-0.5 leading-snug"
              >
                {title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            aria-label="Tutup dialog konfirmasi"
            className="p-1 text-muted hover:text-pine cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="text-xs sm:text-sm text-charcoal/85 leading-relaxed">
          {description}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-pine/15">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="editorial-btn-secondary px-4 py-2 text-xs rounded-sm cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={confirmBtnClass}
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
