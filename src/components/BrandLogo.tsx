import React from "react";

export type BrandLogoTheme = "ui" | "dark" | "print";

interface BrandLogoProps {
  variant?: "horizontal" | "stacked";
  showSubtext?: boolean;
  size?: "sm" | "md" | "lg";
  theme?: BrandLogoTheme;
  className?: string;
}

/**
 * Emblem vektor Kalapaper: buku saku terbuka dengan jahitan benang punggung & ikon kamera.
 * - theme="ui" (default): palet Jobright (#000000 stroke + #00F0A0 Spring Mint cover mark)
 * - theme="dark": untuk pita hitam Jobright (#000000) dengan garis putih + #00F0A0 Spring Mint
 * - theme="print": mempertahankan warna cetak fisik Kalapaper (#1E4D36 + #E5A91A)
 */
export function BrandEmblem({
  className = "w-10 h-10",
  theme = "ui",
}: {
  className?: string;
  theme?: BrandLogoTheme;
}) {
  const stroke =
    theme === "print" ? "#1E4D36" : theme === "dark" ? "#FFFFFF" : "#000000";
  const pageFill =
    theme === "print" ? "#FAF8F3" : theme === "dark" ? "#1A1A1A" : "#FFFFFF";
  const coverFill =
    theme === "print" ? "#E5A91A" : "#00F0A0";
  const lensBg = theme === "dark" ? "#000000" : "#FFFFFF";

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Sunburst / shutter rays above camera */}
      <path
        d="M32 6V9.5M23.5 8.5L25.5 11.5M40.5 8.5L38.5 11.5M18 14L21 16M46 14L43 16"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Camera body */}
      <path
        d="M25 16.5H27.4L28.7 14.5H35.3L36.6 16.5H39C40.1 16.5 41 17.4 41 18.5V24.5C41 25.6 40.1 26.5 39 26.5H25C23.9 26.5 23 25.6 23 24.5V18.5C23 17.4 23.9 16.5 25 16.5Z"
        fill={stroke}
      />
      <circle cx="32" cy="21.5" r="2.7" fill={lensBg} />
      <circle cx="32" cy="21.5" r="1.2" fill={stroke} />

      {/* Open book outer pages (back fan) */}
      <path
        d="M32 34L17 24.5L13 28.5L32 38L51 28.5L47 24.5L32 34Z"
        fill={pageFill}
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Open book inner page edges */}
      <path
        d="M15.5 26.5L32 35.8L48.5 26.5"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Left cover */}
      <path
        d="M11 28.5L32 37.5V58L11 49V28.5Z"
        fill={coverFill}
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Right cover */}
      <path
        d="M53 28.5L32 37.5V58L53 49V28.5Z"
        fill={coverFill}
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Saddle-stitched dashed spine thread */}
      <path
        d="M32 38V57"
        stroke={theme === "print" ? "#1E4D36" : "#000000"}
        strokeWidth="2.2"
        strokeDasharray="3.2 2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BrandLogo({
  variant = "horizontal",
  showSubtext = true,
  size = "md",
  theme = "ui",
  className = "",
}: BrandLogoProps) {
  const firstWordClass =
    theme === "print"
      ? "text-[#E5A91A]"
      : theme === "dark"
        ? "text-primary"
        : "text-ink";
  const secondWordClass =
    theme === "print"
      ? "text-[#1E4D36]"
      : theme === "dark"
        ? "text-on-dark"
        : "text-ink";
  const subtextClass =
    theme === "print"
      ? "text-[#2B2B2B]/80"
      : theme === "dark"
        ? "text-on-dark/70"
        : "text-muted";

  if (variant === "stacked") {
    const emblemSize =
      size === "lg" ? "w-14 h-14" : size === "sm" ? "w-9 h-9" : "w-12 h-12";
    const wordSize =
      size === "lg"
        ? "text-4xl leading-[0.88]"
        : size === "sm"
          ? "text-2xl leading-[0.9]"
          : "text-3xl leading-[0.88]";
    const subSize =
      size === "lg"
        ? "text-[11px] tracking-[0.22em]"
        : "text-[9px] tracking-[0.2em]";

    return (
      <div className={`inline-flex flex-col items-center select-none ${className}`}>
        <BrandEmblem theme={theme} className={`${emblemSize} mb-1`} />
        <div className={`font-display font-bold tracking-tight text-center ${wordSize}`}>
          <span className={`block ${firstWordClass}`}>kala</span>
          <span className={`block ${secondWordClass}`}>
            paper
            {theme !== "print" && <span className="text-primary">.</span>}
          </span>
        </div>
        {showSubtext && (
          <span
            className={`mt-1.5 font-sans font-medium uppercase ${subtextClass} ${subSize}`}
          >
            MEMORIES &amp; STORIES
          </span>
        )}
      </div>
    );
  }

  const emblemSize =
    size === "lg" ? "w-11 h-11" : size === "sm" ? "w-8 h-8" : "w-9 h-9";
  const wordSize =
    size === "lg"
      ? "text-[26px] leading-[0.92]"
      : size === "sm"
        ? "text-[20px] leading-[0.92]"
        : "text-[22px] leading-[0.92]";

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <BrandEmblem theme={theme} className={emblemSize} />
      <div className="flex flex-col">
        <div className={`font-display font-bold tracking-tight ${wordSize}`}>
          <span className={firstWordClass}>kala</span>
          <span className={secondWordClass}>paper</span>
          {theme !== "print" && (
            <span
              className="inline-block w-1.5 h-1.5 rounded-full bg-primary ml-0.5 align-baseline"
              aria-hidden="true"
            />
          )}
        </div>
        {showSubtext && (
          <span
            className={`mt-1 text-[8px] font-sans font-semibold uppercase tracking-[0.18em] ${subtextClass}`}
          >
            MEMORIES &amp; STORIES
          </span>
        )}
      </div>
    </div>
  );
}
