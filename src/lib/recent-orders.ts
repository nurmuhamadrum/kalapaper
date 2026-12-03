"use client";

import { useMemo, useSyncExternalStore } from "react";

const STORAGE_KEY = "kalapaper_recent_orders";
const EVENT_NAME = "kalapaper-recent-orders-change";
const MAX_RECENT_ORDERS = 5;

export interface RecentOrderEntry {
  code: string;
  coverTitle?: string;
  savedAt: string;
}

function subscribeRecentOrders(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === STORAGE_KEY) {
      callback();
    }
  };
  const handleCustom = () => callback();

  window.addEventListener("storage", handleStorage);
  window.addEventListener(EVENT_NAME, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(EVENT_NAME, handleCustom);
  };
}

function getClientSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function getServerSnapshot(): string {
  return "[]";
}

function parseRecentOrders(raw: string): RecentOrderEntry[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RecentOrderEntry =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof item.code === "string" &&
        item.code.trim().length > 0
    );
  } catch {
    return [];
  }
}

export function saveRecentOrder(entry: {
  code: string;
  coverTitle?: string;
}): void {
  if (typeof window === "undefined") return;
  const cleanCode = entry.code.trim().toUpperCase();
  if (!cleanCode) return;

  try {
    const existing = parseRecentOrders(getClientSnapshot());
    const nextEntry: RecentOrderEntry = {
      code: cleanCode,
      coverTitle: entry.coverTitle?.trim() || undefined,
      savedAt: new Date().toISOString(),
    };

    const filtered = existing.filter((item) => item.code !== cleanCode);
    const nextList = [nextEntry, ...filtered].slice(0, MAX_RECENT_ORDERS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    window.dispatchEvent(new Event(EVENT_NAME));
  } catch {
    // Abaikan jika browser menonaktifkan localStorage
  }
}

export function useRecentOrders(): RecentOrderEntry[] {
  const raw = useSyncExternalStore(
    subscribeRecentOrders,
    getClientSnapshot,
    getServerSnapshot
  );

  return useMemo(() => parseRecentOrders(raw), [raw]);
}
