"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function HomeScrollAnimations({
  children,
}: {
  children: React.ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        // 1. Hero staggered entrance on initial load
        const heroItems = root.querySelectorAll("[data-gsap-hero]");
        if (heroItems.length > 0) {
          gsap.from(heroItems, {
            y: 26,
            opacity: 0,
            duration: 0.72,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform,opacity",
          });
        }

        // 2. Subtle scrub parallax on Hero video card
        const heroVideo = root.querySelector("[data-gsap-hero-video]");
        const heroSection = root.querySelector("[data-gsap-hero-section]");
        if (heroVideo && heroSection) {
          gsap.to(heroVideo, {
            yPercent: -6,
            ease: "none",
            scrollTrigger: {
              trigger: heroSection,
              start: "top top",
              end: "bottom top",
              scrub: 0.6,
            },
          });
        }

        // 3. Hero trust stats staggered reveal
        const statItems = root.querySelectorAll("[data-gsap-stat]");
        if (statItems.length > 0) {
          gsap.from(statItems, {
            y: 24,
            opacity: 0,
            duration: 0.65,
            stagger: 0.1,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: statItems[0],
              start: "top 88%",
              once: true,
            },
          });
        }

        // 4. Process 3-step feature cards stagger lift
        const processCards = root.querySelectorAll("[data-gsap-process-card]");
        if (processCards.length > 0) {
          gsap.from(processCards, {
            y: 36,
            opacity: 0,
            duration: 0.72,
            stagger: 0.12,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: processCards[0],
              start: "top 85%",
              once: true,
            },
          });
        }

        // 5. Dark featured craft quote band reveal
        const darkBandItems = root.querySelectorAll("[data-gsap-dark-band]");
        if (darkBandItems.length > 0) {
          gsap.from(darkBandItems, {
            y: 30,
            opacity: 0,
            duration: 0.8,
            stagger: 0.1,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: darkBandItems[0],
              start: "top 85%",
              once: true,
            },
          });
        }

        // 6. Generic section headings & closing CTA reveals
        const revealEls = root.querySelectorAll("[data-gsap-reveal]");
        revealEls.forEach((el) => {
          gsap.from(el, {
            y: 28,
            opacity: 0,
            duration: 0.7,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: el,
              start: "top 86%",
              once: true,
            },
          });
        });
      }, root);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  return <div ref={containerRef}>{children}</div>;
}
