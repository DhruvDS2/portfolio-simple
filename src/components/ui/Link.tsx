"use client";

import NextLink from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { isExternal, isFilled } from "@/lib/content";
import { useTransitionNav } from "@/lib/transition";

// Internal links go through the page transition; external ones open in a new tab with ↗.
// A TODO or empty href renders nothing.
export function Link({
  href,
  children,
  className = "",
  title,
  arrow,
  onClick,
  ...rest
}: {
  href: string;
  children: ReactNode;
  className?: string;
  title?: string;
  arrow?: boolean;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
  "aria-current"?: "page" | undefined;
  "aria-label"?: string;
}) {
  const navigate = useTransitionNav();
  if (!isFilled(href)) return null;

  if (isExternal(href)) {
    const showArrow = arrow ?? true;
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className} onClick={onClick} {...rest}>
        {children}
        {showArrow && <span aria-hidden="true"> ↗</span>}
      </a>
    );
  }

  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (href.startsWith("#")) return;
    e.preventDefault();
    navigate(href, title);
  };

  return (
    <NextLink href={href} className={className} onClick={handle} {...rest}>
      {children}
      {arrow && <span aria-hidden="true"> →</span>}
    </NextLink>
  );
}
