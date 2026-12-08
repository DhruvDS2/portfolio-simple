"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { withScrollTrigger } from "@/lib/motion";
import { SECTION_IDS, type SectionId } from "@/lib/sections";

// The section under a line across the viewport on "/": the last section anchor whose top has passed it. The line is the
// viewport centre unless `line` gives one (px from the top, read on every refresh).
// #projects is a marker inside the About → Projects stage, so Projects is active from it until Experience.
// Under the centre line the last section (Say hi, half height) wins at the very bottom. Case studies belong to Projects.
export function useActiveSection(line?: () => number): SectionId | null {
  const pathname = usePathname();
  const home = pathname === "/";
  const [active, setActive] = useState<SectionId | null>(null);

  useEffect(() => {
    if (!home) return;
    return withScrollTrigger((ST) => {
      const start = line ? () => `top ${line()}px` : "top center";
      const anchors = SECTION_IDS.flatMap((id) => {
        const el = document.getElementById(id);
        return el ? [{ id, trigger: ST.create({ trigger: el, start, refreshPriority: -1 }) }] : [];
      });
      let current: SectionId | null = null;
      const update = (y: number, max: number) => {
        let next: SectionId | null = null;
        for (const a of anchors) if (y >= a.trigger.start) next = a.id;
        if (!line && anchors.length && y >= max - 2) next = anchors[anchors.length - 1].id;
        if (next !== current) {
          current = next;
          setActive(next);
        }
      };
      const master = ST.create({
        start: 0,
        end: "max",
        refreshPriority: -2,
        onUpdate: (self) => update(self.scroll(), self.end),
        onRefresh: (self) => update(self.scroll(), self.end),
      });
      return () => {
        master.kill();
        anchors.forEach((a) => a.trigger.kill());
      };
    });
  }, [home, line]);

  if (pathname.startsWith("/projects/")) return "projects";
  return home ? active : null;
}
