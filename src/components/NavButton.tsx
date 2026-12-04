"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Loader2 } from "lucide-react";
import { sendAnalyticsEvent } from "@/lib/analytics";

interface NavButtonProps extends Omit<React.ComponentProps<typeof Link>, "href"> {
  href: string;
  children: React.ReactNode;
  loadingLabel?: string;
  trackSource?: string;
  className?: string;
  spinnerClassName?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

function extractPath(href: string): string {
  const withoutHash = href.split("#")[0] || "/";
  return withoutHash.split("?")[0] || "/";
}

export function NavButton({
  href,
  children,
  loadingLabel,
  trackSource,
  className = "",
  spinnerClassName = "w-4 h-4 animate-spin shrink-0",
  onClick,
  ...rest
}: NavButtonProps) {
  const pathname = usePathname();
  const [navigatingFromPath, setNavigatingFromPath] = useState<string | null>(null);

  const isNavigating = navigatingFromPath !== null && navigatingFromPath === pathname;

  useEffect(() => {
    if (!isNavigating) return;
    const timer = window.setTimeout(() => setNavigatingFromPath(null), 8000);
    return () => window.clearTimeout(timer);
  }, [isNavigating]);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }

    // Catat klik CTA "Pesan Sekarang" / menuju /order untuk analitik admin
    const targetPath = extractPath(href);
    if (targetPath === "/order") {
      const inferredSource =
        trackSource ||
        (pathname?.startsWith("/blog")
          ? "blog"
          : pathname === "/katalog"
            ? "catalog_card"
            : "other");
      sendAnalyticsEvent({
        event_type: "order_cta_click",
        path: pathname || "/",
        source: inferredSource,
      });
    }

    // Skip loading state for same-page hash navigation
    if (href.startsWith("#")) return;
    if (targetPath === pathname && href.includes("#")) return;

    setNavigatingFromPath(pathname);
  };

  return (
    <Link
      href={href}
      onClick={handleClick}
      aria-busy={isNavigating}
      className={`${className} ${isNavigating ? "pointer-events-none opacity-85" : ""}`}
      {...rest}
    >
      {isNavigating ? (
        <>
          <Loader2 className={spinnerClassName} aria-hidden="true" />
          <span>{loadingLabel ?? "Memuat..."}</span>
        </>
      ) : (
        children
      )}
    </Link>
  );
}
