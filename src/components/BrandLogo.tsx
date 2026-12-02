import React from "react";

interface BrandLogoProps {
  variant?: "horizontal" | "stacked";
  showSubtext?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Emblem vektor Kalapaper: buku saku terbuka warna Kuning Kunyit (#E5A91A)
 * dengan jahitan benang putus-putus di punggung buku & ikon kamera Hijau Pinus (#1E4D36).
 */
export function BrandEmblem({ className = "w-10 h-10" }: { className?: string }) {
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
        stroke="#1E4D36"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Camera body */}
      <path
        d="M25 16.5H27.4L28.7 14.5H35.3L36.6 16.5H39C40.1 16.5 41 17.4 41 18.5V24.5C41 25.6 40.1 26.5 39 26.5H25C23.9 26.5 23 25.6 23 24.5V18.5C23 17.4 23.9 16.5 25 16.5Z"
        fill="#1E4D36"
      />
      <circle cx="32" cy="21.5" r="2.7" fill="#FAF8F3" />
      <circle cx="32" cy="21.5" r="1.2" fill="#1E4D36" />

      {/* Open book outer pages (back fan) */}
      <path
        d="M32 34L17 24.5L13 28.5L32 38L51 28.5L47 24.5L32 34Z"
        fill="#FAF8F3"
        stroke="#1E4D36"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Open book inner page edges */}
      <path
        d="M15.5 26.5L32 35.8L48.5 26.5"
        stroke="#1E4D36"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Left turmeric cover */}
      <path
        d="M11 28.5L32 37.5V58L11 49V28.5Z"
        fill="#E5A91A"
        stroke="#1E4D36"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Right turmeric cover */}
      <path
        d="M53 28.5L32 37.5V58L53 49V28.5Z"
        fill="#E5A91A"
        stroke="#1E4D36"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Saddle-stitched dashed spine thread */}
      <path
        d="M32 38V57"
        stroke="#1E4D36"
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
  className = "",
}: BrandLogoProps) {
  if (variant === "stacked") {
    const emblemSize =
      size === "lg" ? "w-14 h-14" : size === "sm" ? "w-9 h-9" : "w-12 h-12";
    const wordSize =
      size === "lg"
        ? "text-4xl leading-[0.84]"
        : size === "sm"
          ? "text-2xl leading-[0.86]"
          : "text-3xl leading-[0.85]";
    const subSize =
      size === "lg"
        ? "text-[11px] tracking-[0.28em]"
        : "text-[9px] tracking-[0.24em]";

    return (
      <div className={`inline-flex flex-col items-center select-none ${className}`}>
        <BrandEmblem className={`${emblemSize} mb-1`} />
        <div className={`font-sans font-extrabold tracking-tight text-center ${wordSize}`}>
          <span className="block text-turmeric">kala</span>
          <span className="block text-pine">paper</span>
        </div>
        {showSubtext && (
          <span
            className={`mt-1.5 font-sans font-semibold uppercase text-charcoal/80 ${subSize}`}
          >
            MEMORIES &amp; STORIES
          </span>
        )}
      </div>
    );
  }

  const emblemSize =
    size === "lg" ? "w-12 h-12" : size === "sm" ? "w-9 h-9" : "w-10 h-10";
  const wordSize =
    size === "lg"
      ? "text-2xl leading-[0.85]"
      : size === "sm"
        ? "text-[19px] leading-[0.85]"
        : "text-[22px] leading-[0.85]";

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <BrandEmblem className={emblemSize} />
      <div className="flex flex-col">
        <div className={`font-sans font-extrabold tracking-tight ${wordSize}`}>
          <span className="block text-turmeric">kala</span>
          <span className="block text-pine">paper</span>
        </div>
        {showSubtext && (
          <span className="mt-1 text-[8px] font-bold uppercase tracking-[0.22em] text-charcoal/75">
            MEMORIES &amp; STORIES
          </span>
        )}
      </div>
    </div>
  );
}
