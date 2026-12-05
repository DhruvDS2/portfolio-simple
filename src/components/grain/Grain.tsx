"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import g from "./grain.module.css";

const TILES = 4;

// Four noise tiles are drawn once into canvases and kept as data URLs in memory; CSS steps() swaps between them, so no
// noise is generated per frame. Reduced motion shows the first tile only.
// Each tile is black at a random alpha, laid over the page with normal blending: the same result as multiplying by gray
// noise, without a full-screen blend pass every frame.
export function Grain() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const size = parseInt(getComputedStyle(el).getPropertyValue("--grain-tile")) || 160;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(size, size);
    for (let t = 0; t < TILES; t++) {
      for (let i = 0; i < img.data.length; i += 4) {
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 0;
        img.data[i + 3] = Math.random() * 255;
      }
      ctx.putImageData(img, 0, 0);
      el.style.setProperty(`--t${t}`, `url(${canvas.toDataURL("image/png")})`);
    }
    el.dataset.ready = prefersReducedMotion() ? "still" : "run";
    const sync = () => void (el.dataset.paused = String(document.hidden));
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  return <div ref={root} aria-hidden="true" className={g.grain} />;
}
