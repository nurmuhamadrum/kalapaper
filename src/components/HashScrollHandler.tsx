"use client";

import { useEffect } from "react";

export function HashScrollHandler() {
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || hash.length <= 1) return;

    const targetId = hash.slice(1);
    let attempts = 0;

    const tryScroll = () => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      attempts += 1;
      if (attempts < 10) {
        window.setTimeout(tryScroll, 80);
      }
    };

    const rafId = window.requestAnimationFrame(tryScroll);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return null;
}
