"use client";

import { scrollToSection } from "@/lib/nav";
import { MagneticButton } from "@/components/ui/MagneticButton";

// "↓ say hi" at the end of Life, in the accent (navy): glides to #hi (a plain #hi link without JS).
export function SayHiCue({ label }: { label: string }) {
  return (
    <MagneticButton
      href="#hi"
      variant="ghost"
      className="px-3! py-2! font-mono! text-label! uppercase tracking-label [--text:var(--accent)]"
      onClick={(e) => {
        e.preventDefault();
        scrollToSection("hi");
      }}
    >
      <span aria-hidden="true">↓</span>
      {label}
    </MagneticButton>
  );
}
