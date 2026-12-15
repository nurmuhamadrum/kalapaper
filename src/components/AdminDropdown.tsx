"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface AdminDropdownOption<T extends string | number> {
  value: T;
  label: string;
  description?: string;
}

interface AdminDropdownProps<T extends string | number> {
  label?: string;
  ariaLabel?: string;
  value: T;
  options: AdminDropdownOption<T>[];
  onChange: (next: T) => void;
  bgClass?: string;
  size?: "default" | "compact";
  className?: string;
}

export function AdminDropdown<T extends string | number>({
  label,
  ariaLabel,
  value,
  options,
  onChange,
  bgClass = "bg-offwhite",
  size = "default",
  className = "",
}: AdminDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutsideClick);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onOutsideClick);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  const activeOption = options.find((opt) => opt.value === value);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <label className="block text-[11px] font-bold uppercase tracking-wider text-pine mb-1">
          {label}
        </label>
      )}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel || label}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full ${
          size === "compact" ? "min-h-[38px] px-3 py-2" : "min-h-[44px] px-3.5 py-2.5"
        } ${bgClass} border border-hairline rounded-[12px] focus:border-ink focus:outline-none flex items-center justify-between gap-2 text-left text-sm sm:text-xs font-medium text-ink cursor-pointer`}
      >
        <span className="truncate">{activeOption?.label ?? String(value)}</span>
        <ChevronDown
          className={`w-4 h-4 text-muted shrink-0 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 mt-1 z-50 max-h-64 overflow-y-auto bg-canvas border border-hairline rounded-[16px] shadow-lg divide-y divide-hairline"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={String(opt.value)} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full px-3.5 py-3 sm:py-2.5 text-left text-sm sm:text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-canvas-mint text-ink font-semibold"
                      : "text-ink hover:bg-surface-soft font-normal"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="truncate block">{opt.label}</span>
                    {opt.description && (
                      <span
                        className={`block text-[10px] font-normal truncate mt-0.5 ${
                          isSelected ? "text-ink/75" : "text-muted"
                        }`}
                      >
                        {opt.description}
                      </span>
                    )}
                  </span>
                  {isSelected && <Check className="w-4 h-4 shrink-0 text-ink" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
