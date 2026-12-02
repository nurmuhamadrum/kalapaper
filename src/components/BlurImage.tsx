"use client";

import React, { useState } from "react";
import Image, { type ImageProps } from "next/image";

const PAPER_BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTIiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjE2IiBoZWlnaHQ9IjEyIiBmaWxsPSIjRUFFNUQ5Ii8+PC9zdmc+";

export function BlurImage({
  className = "",
  placeholder = "blur",
  blurDataURL = PAPER_BLUR_DATA_URL,
  loading,
  priority,
  onLoad,
  alt,
  ...props
}: ImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <Image
      alt={alt}
      priority={priority}
      loading={priority ? undefined : (loading ?? "lazy")}
      placeholder={placeholder}
      blurDataURL={blurDataURL}
      onLoad={(e) => {
        setIsLoaded(true);
        onLoad?.(e);
      }}
      className={`${className} transition-[filter,transform] duration-500 ease-out ${
        isLoaded ? "blur-0 scale-100" : "blur-md scale-[1.03]"
      }`}
      {...props}
    />
  );
}
