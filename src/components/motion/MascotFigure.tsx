"use client";

import React from "react";
import Image from "next/image";

export type MascotMotionVariant = "peek" | "float" | "grounded";

export interface MascotFigureProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  variant?: MascotMotionVariant;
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
  sizes,
  priority = false,
  className = "",
  imgClassName = "",
}: MascotFigureProps) {
  return (
    <div className={`select-none ${className}`}>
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
    </div>
  );
}
