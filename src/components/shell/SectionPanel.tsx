import type { ReactNode } from "react";

export type GroundName = "intro" | "about" | "projects" | "experience" | "life" | "hi";

// A section after the intro is its own mist ground under a 1px --section-line. A `sheet` panel (Experience) sits above
// the Projects deck; while the deck runs (data-sheet="on", set by Projects) it trades the line for the sheet's shadow
// (design/tokens.css), and the deck moves it and rounds its top corners.
export function SectionPanel({ to, sheet = false, children }: { from?: GroundName; to: GroundName; sheet?: boolean; children: ReactNode }) {
  const look = sheet ? " z-(--z-content)" : "";
  return (
    <div data-panel={to} className={`relative flow-root border-t border-(--section-line)${look}`} style={{ background: `var(--bg-${to})` }}>
      {children}
    </div>
  );
}
