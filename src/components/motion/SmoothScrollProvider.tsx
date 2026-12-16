"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
} from "react";
import { MotionConfig } from "motion/react";

interface SmoothScrollContextValue {
  scrollToElement: (targetId: string, offset?: number) => boolean;
  setScrollLocked: (locked: boolean) => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollToElement: () => false,
  setScrollLocked: () => {},
});

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}

/**
 * Global motion provider using native browser scrolling (Lenis disabled for zero wheel lag).
 * Keeps GSAP ScrollTrigger & Motion reducedMotion support active.
 */
export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const scrollToElement = useCallback((targetId: string, offset = -76) => {
    const el = document.getElementById(targetId);
    if (!el) return false;

    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({
      top: Math.max(0, top),
      behavior: "smooth",
    });
    return true;
  }, []);

  const setScrollLocked = useCallback((_locked: boolean) => {
    // Native body overflow locking is handled directly by modal components.
    void _locked;
  }, []);

  const value = useMemo(
    () => ({
      scrollToElement,
      setScrollLocked,
    }),
    [scrollToElement, setScrollLocked]
  );

  return (
    <SmoothScrollContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </SmoothScrollContext.Provider>
  );
}
