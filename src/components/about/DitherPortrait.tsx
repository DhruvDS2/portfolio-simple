"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import type { Media } from "@content/site";
import { ease, revealOnce, useReducedMotion } from "@/lib/motion";
import { readToken, tokenRGB } from "@/lib/tokens";
import a from "./about.module.css";

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const HIDDEN = "inset(100% 0% 0% 0%)";
const SHOWN = "inset(0% 0% 0% 0%)";

const built = new Map<string, ImageData>();

function dither(img: HTMLImageElement, w: number, h: number): ImageData {
  const key = `${w}x${h}`;
  const cached = built.get(key);
  if (cached) return cached;
  const ink = tokenRGB("--about-dither-dark").map((v) => Math.round(v * 255));
  const paper = tokenRGB("--about-dither-light").map((v) => Math.round(v * 255));
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  ctx.canvas.width = w;
  ctx.canvas.height = h;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  const out = ctx.getImageData(0, 0, w, h);
  const px = out.data;
  for (let i = 0; i < px.length; i += 4) {
    const n = i / 4;
    const luma = (px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114) / 255;
    const rgb = luma > (BAYER[((Math.floor(n / w) & 3) << 2) | (n % w & 3)] + 0.5) / 16 ? paper : ink;
    px[i] = rgb[0];
    px[i + 1] = rgb[1];
    px[i + 2] = rgb[2];
    px[i + 3] = 255;
  }
  built.set(key, out);
  return out;
}

// The black-and-white About portrait beside the short version: a 4:5 box with the photo under a canvas of the same photo, ordered-dithered in two inks in
// blocks of --about-dither-block px (built once, cached). Hover (or a tap on touch) lerps the dither away on the shared
// ticker, which runs only while it is changing. Reduced motion, or no JS: the plain photo.
export function DitherPortrait({ media, sizes }: { media: Media; sizes: string }) {
  const reduced = useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const go = useRef<((target: number) => void) | null>(null);
  const shown = useRef(false);

  useEffect(() => {
    const frameEl = frame.current;
    const photoEl = photo.current;
    if (!frameEl || !photoEl) return;
    return revealOnce(
      frameEl,
      (tl) => {
        tl.fromTo(frameEl, { clipPath: HIDDEN }, { clipPath: SHOWN, duration: 1, ease: ease.v2 }, 0);
        tl.fromTo(photoEl, { scale: 1.12 }, { scale: 1, duration: 1, ease: ease.v2 }, 0);
      },
      { start: "clamp(top 90%)", end: "clamp(top 45%)" },
    );
  }, []);

  useEffect(() => {
    const canvasEl = canvas.current;
    const img = frame.current?.querySelector("img");
    if (reduced || !canvasEl || !img) return;
    const k = parseFloat(readToken("--about-dither-lerp")) || 0.08;
    const block = parseFloat(readToken("--about-dither-block")) || 3;
    let cur = 0;
    let target = 0;
    const tick = () => {
      cur += (target - cur) * k;
      if (Math.abs(target - cur) < 0.002) {
        cur = target;
        gsap.ticker.remove(tick);
      }
      canvasEl.style.opacity = String(1 - cur);
    };
    go.current = (to) => {
      target = to;
      gsap.ticker.add(tick);
    };

    const draw = () => {
      const w = Math.ceil(canvasEl.clientWidth / block);
      const h = Math.round((w * 5) / 4);
      canvasEl.width = w;
      canvasEl.height = h;
      canvasEl.getContext("2d")!.putImageData(dither(img, w, h), 0, 0);
      canvasEl.style.opacity = "1";
    };
    if (img.complete && img.naturalWidth) draw();
    else img.addEventListener("load", draw, { once: true });
    return () => {
      img.removeEventListener("load", draw);
      gsap.ticker.remove(tick);
      go.current = null;
      shown.current = false;
      canvasEl.style.opacity = "";
    };
  }, [reduced]);

  const hover = (e: PointerEvent, on: boolean) => {
    if (e.pointerType === "mouse") go.current?.(on ? 1 : 0);
  };
  const tap = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return;
    shown.current = !shown.current;
    go.current?.(shown.current ? 1 : 0);
  };

  return (
    <div ref={frame} data-speed="0.92" className={a.portrait} onPointerEnter={(e) => hover(e, true)} onPointerLeave={(e) => hover(e, false)} onPointerUp={tap}>
      <div ref={photo} className="absolute inset-0">
        <Image src={media.src} alt={media.alt} fill sizes={sizes} className="object-cover" />
        {!reduced && <canvas ref={canvas} aria-hidden="true" className={a.dither} />}
      </div>
    </div>
  );
}
