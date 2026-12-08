"use client";

import { site } from "@content/site";
import { useReturnHome } from "./useReturnHome";

// Decorative: the case study's "← back" link is the accessible way back. Slides down with the pull, under the header.
export function ReturnHome() {
  const { progress, active } = useReturnHome();

  return (
    <div
      aria-hidden="true"
      data-return-home={active ? "active" : undefined}
      style={{ translate: `0 ${(Math.min(1, progress * 2) - 1) * 100}%` }}
      className={`pointer-events-none fixed inset-x-0 top-[calc(var(--space-9)-var(--space-3))] z-(--z-header) flex justify-center transition-[opacity,translate] duration-(--dur-fast) ease-out motion-reduce:transition-none ${
        active ? "opacity-100" : "opacity-0"
      }`}
    >
      <div data-scheme="dark" className="flex flex-col items-center gap-2 rounded-pill bg-bg px-4 py-2 font-mono text-label uppercase tracking-label text-text">
        <span>
          <span aria-hidden="true">↑ </span>
          {site.ui.sections.projects}
        </span>
        <span className="block h-0.5 w-full overflow-hidden bg-line-strong">
          <span
            data-return-bar
            style={{ transform: `scaleX(${progress})` }}
            className="block h-full w-full origin-left bg-accent transition-transform duration-(--dur-fast) ease-out motion-reduce:transition-none"
          />
        </span>
      </div>
    </div>
  );
}
