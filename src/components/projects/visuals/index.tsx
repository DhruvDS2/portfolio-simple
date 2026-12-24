"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { site, type VisualName } from "@content/site";
import { DemoWindow, type Clip, type Visual } from "./DemoWindow";
import type { TileText } from "./Tile";

const labels = site.ui.projects.demo.labels;
const DARK: VisualName = "shadowdiff";

// Each visual loads on its own (no SSR); until it arrives the same window shows an empty body, so nothing shifts.
const still = (name: VisualName) => () => <DemoWindow label={labels[name]} dark={name === DARK} />;
const live =
  (name: VisualName) =>
  ({ default: visual }: { default: Visual }) =>
    function Demo({ open, fill }: { open?: boolean; fill?: boolean }) {
      return <DemoWindow label={labels[name]} dark={name === DARK} visual={visual} open={open} fill={fill} />;
    };

const demos: Record<VisualName, ComponentType<{ open?: boolean; fill?: boolean }>> = {
  assay: dynamic(() => import("./Assay").then(live("assay")), { ssr: false, loading: still("assay") }),
  kindling: dynamic(() => import("./Kindling").then(live("kindling")), { ssr: false, loading: still("kindling") }),
  phonegym: dynamic(() => import("./PhoneGym").then(live("phonegym")), { ssr: false, loading: still("phonegym") }),
  faxtract: dynamic(() => import("./Faxtract").then(live("faxtract")), { ssr: false, loading: still("faxtract") }),
  shadowdiff: dynamic(() => import("./ShadowDiff").then(live("shadowdiff")), { ssr: false, loading: still("shadowdiff") }),
  endorse: still("endorse"), // no code visual: its card and open view play the clip
};

// A card shows its tile (and clip); the open project plays its clip, else its code visual, which only loads there.
// A project still being built has neither yet, so its open view shows the tile too.
export function ProjectDemo({ name, clip, open, tile, fill }: { name: VisualName; clip?: Clip; open?: boolean; tile?: TileText; fill?: boolean }) {
  if (tile) return <DemoWindow label={labels[name]} dark={name === DARK} clip={clip} tile={{ ...tile, art: name }} open={open} fill={fill} />;
  if (clip) return <DemoWindow label={labels[name]} dark={name === DARK} clip={clip} open={open} fill={fill} />;
  const Demo = demos[name];
  return <Demo open={open} fill={fill} />;
}
