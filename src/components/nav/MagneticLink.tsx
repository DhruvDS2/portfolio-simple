"use client";

import { useRef, type ReactNode } from "react";
import { Link } from "@/components/ui/Link";
import { useMagnetic } from "@/lib/motion";

// A panel link (Résumé, socials) that is pulled toward the pointer, its label a little more (V2 #3).
export function MagneticLink({ href, children }: { href: string; children: ReactNode }) {
  const root = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  useMagnetic(root, label);
  return (
    <span ref={root} className="-mx-2 inline-flex px-2 py-1">
      <Link href={href} className="group">
        <span ref={label} className="inline-block transition-colors duration-(--t-fast) ease-(--ease) group-hover:text-accent">
          {children}
        </span>
      </Link>
    </span>
  );
}
