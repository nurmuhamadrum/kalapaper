"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface AnchorLinkProps extends Omit<React.ComponentProps<typeof Link>, "href"> {
  href: string;
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export function AnchorLink({
  href,
  children,
  className = "",
  onClick,
  ...rest
}: AnchorLinkProps) {
  const pathname = usePathname();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;

    const hashIndex = href.indexOf("#");
    if (hashIndex === -1) return;

    const basePath = href.slice(0, hashIndex) || "/";
    const targetId = href.slice(hashIndex + 1);
    const isSamePage =
      href.startsWith("#") ||
      (basePath === "/" && pathname === "/") ||
      basePath === pathname;

    if (isSamePage) {
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        e.preventDefault();
        window.history.replaceState(null, "", `${basePath}#${targetId}`);
        window.requestAnimationFrame(() => {
          targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
    }
  };

  return (
    <Link href={href} onClick={handleClick} className={className} {...rest}>
      {children}
    </Link>
  );
}
