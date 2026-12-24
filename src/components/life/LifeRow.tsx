"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import type { Photo } from "@content/site";
import { ease, prefersReducedMotion, whenNearToggle } from "@/lib/motion";
import { readToken, tokenSeconds } from "@/lib/tokens";
import s from "./life.module.css";

// The row height in px at the 1512 × 982 desktop design size, for the image `sizes` hint; it matches --life-row-h.
const ROW_H = 224;
// The release velocity is measured over this much pointer history, in ms.
const VELOCITY_WINDOW = 100;

const sizesFor = (p: Photo) => `${Math.round((ROW_H * p.width) / p.height)}px`;

// One photo row. The photos repeat in the same track, shown at its position modulo one set, so the loop is seamless in
// both directions; a short row repeats until a set plus the viewport fits. The extra sets are aria-hidden and use the
// same src and sizes, so the browser reuses the images. The row drifts, and can be dragged (mouse, touch) or scrolled
// sideways (trackpad); a fling carries on and decays, then the drift comes back in the fling's direction. A hovered
// (mouse) or tapped (touch) photo is marked data-active and lifts.
export function LifeRow({ photos, speedToken }: { photos: Photo[]; speedToken: string }) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(2);

  useEffect(() => {
    const vp = viewport.current;
    const tr = track.current;
    if (!vp || !tr) return;
    const reduced = prefersReducedMotion();
    const num = (name: string, fallback: number) => parseFloat(readToken(name)) || fallback;
    const speed = reduced ? 0 : num(speedToken, 0);
    const lerp = num("--life-hover-lerp", 0.06);
    const grab = num("--life-grab", 6);
    const maxFling = num("--life-fling-max", 4000);
    const rest = num("--life-fling-rest", 10);
    const decay = tokenSeconds("--life-fling-decay") || 0.325;
    const delay = tokenSeconds("--life-resume-delay") || 1.5;
    const ramp = tokenSeconds("--life-resume-ramp") || 0.8;
    const rampEase = gsap.parseEase(ease.v2);
    const count = photos.length;

    let loop = 0;
    let pos = 0; // px the track has moved left, unbounded; shown modulo one set
    let shown = NaN;
    let dir = 1; // drift direction: 1 left, -1 right
    let hover = 1; // drift factor, eased to 0 while hovered or while a tapped photo is lifted
    let hovered = false;
    let velocity = 0; // fling, px/s
    let still = Infinity; // seconds since the last drag, fling or wheel came to rest
    let press: { id: number; x: number; y: number; pos: number; grabbed: boolean } | null = null;
    let samples: { t: number; x: number }[] = [];
    let swallowClick = false;
    let active: HTMLElement | null = null;
    let held = false;
    let lastType = "mouse";

    const render = () => {
      if (!loop) return;
      const x = ((pos % loop) + loop) % loop;
      if (x === shown) return;
      shown = x;
      tr.style.transform = `translate3d(${-x}px,0,0)`;
    };

    const frame = (_time: number, delta: number) => {
      const dt = Math.min(delta, 100) / 1000;
      hover += ((hovered || held ? 0 : 1) - hover) * (1 - Math.pow(1 - lerp, (dt * 1000) / 16.67));
      if (press?.grabbed) return;
      if (velocity) {
        const k = Math.exp(-dt / decay);
        pos += velocity * decay * (1 - k);
        velocity = Math.abs(velocity * k) < rest ? 0 : velocity * k;
        still = 0;
      } else {
        still += dt;
        const t = (still - delay) / ramp;
        pos += dir * speed * hover * (t <= 0 ? 0 : t >= 1 ? 1 : rampEase(t)) * dt;
      }
      render();
    };

    const tileOf = (target: EventTarget | null) => (target as Element | null)?.closest<HTMLElement>("[data-tile]") ?? null;

    const activate = (tile: HTMLElement | null) => {
      if (tile === active) return;
      active?.removeAttribute("data-active");
      active = tile;
      tile?.setAttribute("data-active", "");
      held = !!tile && lastType !== "mouse";
    };

    const release = () => {
      press = null;
      delete vp.dataset.dragging;
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
    };

    const move = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return;
      if (!press.grabbed) {
        const dx = Math.abs(e.clientX - press.x);
        const dy = Math.abs(e.clientY - press.y);
        if (dy >= grab && dy >= dx) return release();
        if (dx < grab || dx <= dy) return;
        press = { ...press, x: e.clientX, pos, grabbed: true };
        samples = [];
        swallowClick = true;
        activate(null);
        vp.dataset.dragging = "";
        try {
          vp.setPointerCapture(e.pointerId);
        } catch {} // the pointer can already be gone; the window listeners still follow it
      }
      pos = press.pos - (e.clientX - press.x);
      samples.push({ t: e.timeStamp, x: e.clientX });
      while (samples.length > 1 && e.timeStamp - samples[0].t > VELOCITY_WINDOW) samples.shift();
      render();
    };

    const up = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return;
      if (press.grabbed) {
        const first = samples.find((p) => e.timeStamp - p.t <= VELOCITY_WINDOW) ?? { t: e.timeStamp, x: e.clientX };
        const dt = e.timeStamp - first.t;
        const v = e.type === "pointerup" && dt > 0 ? ((first.x - e.clientX) / dt) * 1000 : 0;
        velocity = reduced ? 0 : Math.max(-maxFling, Math.min(maxFling, v));
        dir = Math.sign(velocity) || Math.sign(pos - press.pos) || dir;
        still = 0;
      }
      release();
    };

    const down = (e: PointerEvent) => {
      lastType = e.pointerType;
      if (press || e.button !== 0) return;
      swallowClick = velocity !== 0;
      velocity = 0;
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, pos, grabbed: false };
      window.addEventListener("pointermove", move, true);
      window.addEventListener("pointerup", up, true);
      window.addEventListener("pointercancel", up, true);
    };

    const click = (e: MouseEvent) => {
      if (swallowClick) {
        swallowClick = false;
        return;
      }
      if (lastType === "mouse") return;
      const tile = tileOf(e.target);
      activate(tile === active ? null : tile);
    };

    const pointerMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && !press?.grabbed) activate(tileOf(e.target));
    };
    const enter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") hovered = true;
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      hovered = false;
      activate(null);
    };
    const outside = (e: PointerEvent) => {
      if (!vp.contains(e.target as Node)) activate(null);
    };

    const wheel = (e: WheelEvent) => {
      if (press?.grabbed || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      // Kept from ScrollSmoother's normalizer too, which would scroll the page by the small deltaY.
      e.preventDefault();
      e.stopPropagation();
      velocity = 0;
      pos += e.deltaX;
      dir = Math.sign(e.deltaX);
      still = 0;
      render();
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
      shown = NaN;
      render();
      setCopies(Math.max(2, Math.ceil(vp.clientWidth / loop) + 1));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(vp);
    ro.observe(tr);

    vp.addEventListener("pointerdown", down);
    vp.addEventListener("pointermove", pointerMove);
    vp.addEventListener("pointerenter", enter);
    vp.addEventListener("pointerleave", leave);
    vp.addEventListener("click", click);
    vp.addEventListener("wheel", wheel, { passive: false });
    document.addEventListener("pointerdown", outside);

    return () => {
      release();
      stopNear();
      ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
      vp.removeEventListener("pointerdown", down);
      vp.removeEventListener("pointermove", pointerMove);
      vp.removeEventListener("pointerenter", enter);
      vp.removeEventListener("pointerleave", leave);
      vp.removeEventListener("click", click);
      vp.removeEventListener("wheel", wheel);
      document.removeEventListener("pointerdown", outside);
      gsap.ticker.remove(frame);
      active?.removeAttribute("data-active");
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
                      draggable={false}
                      className={s.img}
                      style={photo.position ? { objectPosition: photo.position } : undefined}
                    />
                    {photo.caption && <span className={s.caption}>{photo.caption}</span>}
                  </div>
                </div>
              </figure>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
