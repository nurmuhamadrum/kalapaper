"use client";

import React, { useEffect } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useSmoothScroll } from "@/components/motion/SmoothScrollProvider";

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
  const { setScrollLocked } = useSmoothScroll();

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setScrollLocked(true);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        onCancel();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      setScrollLocked(false);
    };
  }, [loading, onCancel, open, setScrollLocked]);

  const iconBoxClass =
    variant === "danger"
      ? "bg-red-50 text-error border-red-200 rounded-full"
      : variant === "warning"
        ? "bg-canvas-mint text-ink border-ink rounded-full"
        : "bg-primary text-on-primary border-primary-hover rounded-full";

  const confirmBtnClass =
    variant === "danger"
      ? "inline-flex items-center justify-center gap-1.5 px-5 py-2 text-xs font-semibold bg-error text-on-dark border border-error hover:bg-red-700 rounded-full cursor-pointer disabled:opacity-60 transition-colors"
      : variant === "warning"
        ? "jr-btn-green inline-flex items-center justify-center gap-1.5 px-5 py-2 text-xs cursor-pointer disabled:opacity-60"
        : "editorial-btn-primary inline-flex items-center justify-center gap-1.5 px-5 py-2 text-xs cursor-pointer disabled:opacity-60";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="confirm-dialog-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kalapaper-confirm-title"
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={() => {
            if (!loading) onCancel();
          }}
          className="fixed inset-0 z-50 bg-charcoal/55 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <motion.div
            key="confirm-dialog-card"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full bg-canvas border border-hairline rounded-[24px] shadow-[0_14px_40px_rgba(0,0,0,0.16)] p-6 space-y-5"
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

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-hairline">
              <button
                type="button"
                disabled={loading}
                onClick={onCancel}
                className="editorial-btn-secondary px-5 py-2 text-xs cursor-pointer disabled:opacity-50"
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
