"use client";

import React from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";

export type MascotMotionVariant = "peek" | "float" | "grounded";

export interface MascotFigureProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  variant: MascotMotionVariant;
  sizes: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
}

export function MascotFigure({
  src,
  alt,
  width,
  height,
  variant,
  sizes,
  priority = false,
  className = "",
  imgClassName = "",
}: MascotFigureProps) {
  const prefersReducedMotion = useReducedMotion();

  const initialState =
    variant === "peek"
      ? { opacity: 0, y: 26, scale: 0.96 }
      : variant === "float"
        ? { opacity: 0, y: 22, scale: 0.94 }
        : { opacity: 0, y: 24, scale: 0.96 };

  const visibleState = { opacity: 1, y: 0, scale: 1 };

  const idleAnimation = prefersReducedMotion
    ? undefined
    : variant === "peek"
      ? {
          y: [0, -1.5, 0],
          rotate: [0, -1.5, 0],
        }
      : variant === "float"
        ? {
            y: [0, -6, 0],
            rotate: [-0.8, 0.8, -0.8],
          }
        : {
            rotate: [-0.8, 0.8, -0.8],
          };

  const idleTransition = prefersReducedMotion
    ? undefined
    : variant === "peek"
      ? {
          duration: 4.6,
          repeat: Infinity,
          ease: "easeInOut" as const,
        }
      : variant === "float"
        ? {
            duration: 5.2,
            repeat: Infinity,
            ease: "easeInOut" as const,
          }
        : {
            duration: 5.8,
            repeat: Infinity,
            ease: "easeInOut" as const,
          };

  const hoverState = prefersReducedMotion
    ? undefined
    : variant === "peek"
      ? { y: -6, rotate: -3, scale: 1.03 }
      : variant === "float"
        ? { y: -5, rotate: 2, scale: 1.04 }
        : { y: -4, scale: 1.03 };

  const isPeekHero = variant === "peek" && priority;

  return (
    <motion.div
      initial={prefersReducedMotion ? false : initialState}
      animate={isPeekHero ? visibleState : undefined}
      whileInView={isPeekHero ? undefined : visibleState}
      viewport={isPeekHero ? undefined : { once: true, amount: 0.2 }}
      transition={{
        duration: 0.62,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`select-none ${className}`}
    >
      <motion.div
        animate={idleAnimation}
        transition={idleTransition}
        whileHover={hoverState}
        style={{
          transformOrigin:
            variant === "grounded" || variant === "peek"
              ? "bottom center"
              : "center center",
        }}
        className="will-change-transform"
      >
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes={sizes}
          priority={priority}
          draggable={false}
          className={`w-full h-auto block pointer-events-none drop-shadow-[0_10px_18px_rgba(30,77,54,0.16)] ${imgClassName}`}
        />
      </motion.div>
    </motion.div>
  );
}
