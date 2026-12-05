"use client";

import { useRef } from "react";
import { site } from "@content/site";
import { LOCATED_POPOVER_ID, preloadLocated, toggleLocated, useLocated } from "@/components/intro/located-store";
import n from "./nav.module.css";

// The nav's Dallas chip: it expands between LIFE and SAY HI once the hero has left the viewport and opens the same popover
// as the hero pill.
export function LocatedChip() {
  const { open, gone } = useLocated();
  const button = useRef<HTMLButtonElement>(null);
  const { chip, chipShort, open: label } = site.ui.located;

  return (
    <span data-on={gone || undefined} inert={!gone} className={n.chip}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={LOCATED_POPOVER_ID}
        aria-haspopup="dialog"
        aria-label={label}
        onClick={() => toggleLocated(button.current!)}
        onPointerEnter={preloadLocated}
        onFocus={preloadLocated}
        className={`${n.chipButton} flex cursor-pointer items-center whitespace-nowrap bg-nav-bg font-mono text-label uppercase tracking-label text-nav-text`}
      >
        <span aria-hidden="true" className={n.chipDot} />
        <span aria-hidden="true" className="hidden desktop:inline">
          {chip}
        </span>
        <span aria-hidden="true" className="desktop:hidden">
          {chipShort}
        </span>
      </button>
    </span>
  );
}
