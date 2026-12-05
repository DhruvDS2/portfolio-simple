"use client";

import { usePathname } from "next/navigation";
import { site } from "@content/site";
import { pillBox } from "@/components/nav/pill";
import { Link } from "@/components/ui/Link";

// Case studies only: the name (→ "/", through the page wipe) at the top of the page, scrolling away with it; only the
// Menu pill stays fixed. On "/" the intro holds the top left (V2 #5 "Located in Dallas", which replaced the clock).
// The right column reserves an invisible copy of the pill, so the name shares its centre line and never runs under it.
export function Header() {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return (
    <header className="absolute inset-x-0 top-0 z-(--z-header) flex items-center justify-between gap-4 px-gutter pt-4 text-text">
      <Link
        href="/"
        className="text-small font-medium whitespace-nowrap transition-opacity duration-(--t-fast) ease-(--ease) hover:opacity-60"
      >
        {site.name}
      </Link>
      <span aria-hidden="true" className={`${pillBox} invisible`}>
        {site.ui.close}
      </span>
    </header>
  );
}
