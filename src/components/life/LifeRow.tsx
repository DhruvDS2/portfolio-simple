"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import type { Photo } from "@content/site";
import { DESKTOP_QUERY } from "@/lib/constants";
import { isFilled } from "@/lib/content";
import { prefersReducedMotion, whenNearToggle } from "@/lib/motion";
import { readToken } from "@/lib/tokens";
import s from "./life.module.css";

// Row heights in px for the image `sizes` hint; they match --life-row-h (desktop layout and phone layout).
const ROW_H = 340;
const ROW_H_PHONE = 220;

const sizesFor = (p: Photo) => {
  const aspect = p.width / p.height;
  return `${DESKTOP_QUERY} ${Math.round(ROW_H * aspect)}px, ${Math.round(ROW_H_PHONE * aspect)}px`;
};

// One photo row. The photos repeat in the same track; the track drifts left and wraps by one set, so the loop is
// seamless. A short row repeats until a set plus the viewport fits. The extra sets are aria-hidden and use the same
// src and sizes, so the browser reuses the images. Under reduced motion only the first set shows, and it scrolls.
// A hovered (mouse) or tapped (touch) photo is marked data-active: it lifts and its card pops in below, shifted
// sideways once, at activation, to stay clear of the row's edge fade.
export function LifeRow({ photos, speedToken }: { photos: Photo[]; speedToken: string }) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(2);
  const held = useRef(false);

  useEffect(() => {
    const vp = viewport.current;
    if (!vp) return;
    const fade = parseFloat(readToken("--life-fade")) / 100 || 0;
    const inset = parseFloat(readToken("--space-3")) || 0;
    let active: HTMLElement | null = null;
    let lastType = "mouse";

    const tileOf = (target: EventTarget | null) => (target as Element | null)?.closest<HTMLElement>("[data-tile]") ?? null;

    const place = (tile: HTMLElement) => {
      const pop = tile.querySelector<HTMLElement>("[data-pop]");
      if (!pop) return;
      const v = vp.getBoundingClientRect();
      const t = tile.getBoundingClientRect();
      const edge = v.width * fade + inset;
      const left = t.left + t.width / 2 - pop.offsetWidth / 2;
      const clamped = Math.min(Math.max(left, v.left + edge), v.right - edge - pop.offsetWidth);
      tile.style.setProperty("--shift", `${clamped - left}px`);
    };

    const activate = (tile: HTMLElement | null) => {
      if (tile === active) return;
      active?.removeAttribute("data-active");
      active = tile;
      if (tile) {
        place(tile);
        tile.setAttribute("data-active", "");
      }
      held.current = !!tile && lastType !== "mouse";
    };

    const over = (e: PointerEvent) => {
      if (e.pointerType === "mouse") activate(tileOf(e.target));
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType === "mouse") activate(null);
    };
    const down = (e: PointerEvent) => {
      lastType = e.pointerType;
    };
    const click = (e: MouseEvent) => {
      if (lastType === "mouse") return;
      const tile = tileOf(e.target);
      activate(tile === active ? null : tile);
    };
    const outside = (e: PointerEvent) => {
      if (!vp.contains(e.target as Node)) activate(null);
    };

    vp.addEventListener("pointerover", over);
    vp.addEventListener("pointerleave", leave);
    vp.addEventListener("pointerdown", down);
    vp.addEventListener("click", click);
    document.addEventListener("pointerdown", outside);
    return () => {
      vp.removeEventListener("pointerover", over);
      vp.removeEventListener("pointerleave", leave);
      vp.removeEventListener("pointerdown", down);
      vp.removeEventListener("click", click);
      document.removeEventListener("pointerdown", outside);
      active?.removeAttribute("data-active");
      held.current = false;
    };
  }, []);

  useEffect(() => {
    const vp = viewport.current;
    const tr = track.current;
    if (!vp || !tr || prefersReducedMotion()) return;
    const speed = parseFloat(readToken(speedToken)) || 0;
    const lerp = parseFloat(readToken("--life-hover-lerp")) || 0.06;
    const count = photos.length;
    let loop = 0;
    let pos = 0;
    let factor = 1;
    let target = 1;

    const frame = (_time: number, delta: number) => {
      if (!loop) return;
      const dt = Math.min(delta, 100);
      factor += ((held.current ? 0 : target) - factor) * (1 - Math.pow(1 - lerp, dt / 16.67));
      pos = (pos + (factor * speed * dt) / 1000) % loop;
      tr.style.transform = `translate3d(${-pos}px,0,0)`;
    };

    let near = false;
    let running = false;
    const sync = () => {
      const want = near && !document.hidden;
      if (want && !running) gsap.ticker.add(frame);
      if (!want && running) gsap.ticker.remove(frame);
      running = want;
    };
    const stopNear = whenNearToggle(vp, (n) => {
      near = n;
      sync();
    });
    document.addEventListener("visibilitychange", sync);

    const measure = () => {
      const tiles = tr.children;
      if (tiles.length <= count) return;
      loop = (tiles[count] as HTMLElement).offsetLeft - (tiles[0] as HTMLElement).offsetLeft;
      if (!loop) return;
      pos %= loop;
      setCopies(Math.max(2, Math.ceil(vp.clientWidth / loop) + 1));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(vp);
    ro.observe(tr);

    const hover = (e: PointerEvent, to: number) => {
      if (e.pointerType === "mouse") target = to;
    };
    const enter = (e: PointerEvent) => hover(e, 0);
    const leave = (e: PointerEvent) => hover(e, 1);
    vp.addEventListener("pointerenter", enter);
    vp.addEventListener("pointerleave", leave);

    return () => {
      stopNear();
      ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
      vp.removeEventListener("pointerenter", enter);
      vp.removeEventListener("pointerleave", leave);
      gsap.ticker.remove(frame);
      tr.style.transform = "";
    };
  }, [photos.length, speedToken]);

  return (
    <div ref={viewport} className={s.viewport}>
      <div ref={track} className={s.track}>
        {Array.from({ length: copies }, (_, c) => (
          <Fragment key={c}>
            {photos.map((photo) => (
              <figure
                key={photo.src}
                className={s.tile}
                style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
                data-tile=""
                data-copy={c ? "" : undefined}
                aria-hidden={c ? true : undefined}
              >
                <div className={s.lift}>
                  <div className={s.frame}>
                    <Image
                      src={photo.src}
                      alt={c ? "" : photo.alt}
                      width={photo.width}
                      height={photo.height}
                      sizes={sizesFor(photo)}
                      className={s.img}
                      style={photo.position ? { objectPosition: photo.position } : undefined}
                    />
                    {photo.caption && <span className={s.caption}>{photo.caption}</span>}
                  </div>
                </div>
                {photo.note && (
                  <div className={s.pop} data-pop="">
                    <span className={s.label}>{photo.caption}</span>
                    {photo.note}
                    {isFilled(photo.place) && ` From ${photo.place}.`}
                  </div>
                )}
              </figure>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
