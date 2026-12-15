"use client";

import { useEffect } from "react";
import { useSmoothScroll } from "@/components/motion/SmoothScrollProvider";

export function HashScrollHandler() {
  const { scrollToElement } = useSmoothScroll();

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || hash.length <= 1) return;

    const targetId = hash.slice(1);
    let attempts = 0;

    const tryScroll = () => {
      if (scrollToElement(targetId)) {
        return;
      }
      attempts += 1;
      if (attempts < 10) {
        window.setTimeout(tryScroll, 80);
      }
    };

    const rafId = window.requestAnimationFrame(tryScroll);
    return () => window.cancelAnimationFrame(rafId);
  }, [scrollToElement]);

  return null;
}
