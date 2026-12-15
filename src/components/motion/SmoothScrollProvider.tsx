"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionConfig } from "motion/react";

gsap.registerPlugin(ScrollTrigger);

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

export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  const isDisabledRoute = pathname.startsWith("/admin");

  useEffect(() => {
    if (isDisabledRoute) {
      lenisRef.current?.destroy();
      lenisRef.current = null;
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
      autoRaf: false,
    });

    lenisRef.current = lenis;

    // Sync Lenis scroll events with GSAP ScrollTrigger
    lenis.on("scroll", ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.off("scroll", ScrollTrigger.update);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [isDisabledRoute]);

  const scrollToElement = useCallback((targetId: string, offset = -76) => {
    const el = document.getElementById(targetId);
    if (!el) return false;

    const lenis = lenisRef.current;
    if (lenis) {
      lenis.scrollTo(el, {
        offset,
        duration: 1.05,
      });
      return true;
    }

    el.scrollIntoView({ behavior: "smooth", block: "start" });
    return true;
  }, []);

  const setScrollLocked = useCallback((locked: boolean) => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (locked) {
      lenis.stop();
    } else {
      lenis.start();
    }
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
