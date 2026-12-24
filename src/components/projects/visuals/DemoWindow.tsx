"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { site } from "@content/site";
import { DESKTOP_QUERY } from "@/lib/constants";
import { useReducedMotion } from "@/lib/motion";
import type { VisualName } from "@content/site";
import { Tile, type TileText } from "./Tile";
import s from "./demo.module.css";

// Every visual is a canvas 2D loop. draw() gets t in [0, loop) seconds and the body's size in CSS px (the context is
// already scaled for the device pixel ratio), so a visual sizes everything from w and h and never from fixed pixels.
export type Visual = {
  loop: number;
  stillT: number;
  draw: (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => void;
};

export type Clip = { src: string; poster?: string };

const ui = site.ui.projects.demo;

// One window plays at a time: while a project's detail window is mounted, every card window holds still.
let detailShown = false;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
const showDetail = (shown: boolean) => {
  detailShown = shown;
  listeners.forEach((fn) => fn());
};

// At rest the body shows one still frame at stillT. Hovering the nearest [data-demo-host] (else the window) plays it from
// there and lifts the window; leaving resets it. Touch devices and the phone layout autoplay at ≥ 50% in view. Nothing
// plays offscreen or with reduced motion, and the rAF runs only while playing. Without a visual it is the placeholder.
// A clip plays the same way from its start, and fetches nothing until it first plays.
// With `open` set it is a project's detail window: it plays while open (with reduced motion only once ▶ is pressed),
// the bar's ⏸ / ▶ toggles it, and closing puts the clip back on its poster at 0:00.
// With `tile` set it is a card window: the body is the project's tile, which plays its illustration, or crossfades to the
// clip and back; on hover devices blueprint lines give the body's real size.
// With `fill` set it fills its parent's box (the body takes the height under the bar) instead of keeping a 16:10 body.
export function DemoWindow({
  label,
  dark,
  visual,
  clip,
  open,
  tile,
  fill,
}: {
  label: string;
  dark?: boolean;
  visual?: Visual;
  clip?: Clip;
  open?: boolean;
  tile?: TileText & { art: VisualName };
  fill?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const reduced = useReducedMotion();
  const held = useSyncExternalStore(subscribe, () => detailShown, () => false);
  const [hovered, setHovered] = useState(false);
  const [view, setView] = useState({ any: false, half: false });
  const [autoplay, setAutoplay] = useState(false);
  const [covered, setCovered] = useState(false);
  const [paused, setPaused] = useState<boolean | null>(null);
  const [size, setSize] = useState<[number, number] | null>(null);
  const detail = open !== undefined;
  const dims = !!tile && !autoplay && !detail;
  const playable = !!(visual || clip || tile);
  const playing =
    playable &&
    (detail ? open && !(paused ?? reduced) : !held && !reduced && view.any && (autoplay ? view.half && !covered : hovered));

  useEffect(() => {
    if (!detail) return;
    showDetail(true);
    return () => showDetail(false);
  }, [detail]);

  useEffect(() => {
    if (!dims) return;
    const el = body.current!;
    const ro = new ResizeObserver(() => setSize([Math.round(el.clientWidth), Math.round(el.clientHeight)]));
    ro.observe(el);
    return () => ro.disconnect();
  }, [dims]);

  useEffect(() => {
    const el = root.current!;
    const host = el.closest<HTMLElement>("[data-demo-host]") ?? el;
    const desktop = matchMedia(DESKTOP_QUERY);
    const touch = matchMedia("(hover: none)");
    const mode = () => setAutoplay(touch.matches || !desktop.matches);
    const enter = (e: PointerEvent) => e.pointerType === "mouse" && setHovered(true);
    const leave = () => setHovered(false);
    const io = new IntersectionObserver(([e]) => setView({ any: e.isIntersecting, half: e.intersectionRatio >= 0.5 }), { threshold: [0, 0.5] });
    mode();
    desktop.addEventListener("change", mode);
    host.addEventListener("pointerenter", enter);
    host.addEventListener("pointerleave", leave);
    io.observe(el);
    return () => {
      desktop.removeEventListener("change", mode);
      host.removeEventListener("pointerenter", enter);
      host.removeEventListener("pointerleave", leave);
      io.disconnect();
    };
  }, []);

  // Autoplay only for the card on top: a deck card stacked behind the front one is in view but covered.
  useEffect(() => {
    if (!autoplay || !view.any) return;
    const el = root.current!;
    const host = el.closest<HTMLElement>("[data-demo-host]") ?? el;
    let raf = 0;
    let settle = 0;
    const check = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const x = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1);
      const y = Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1);
      const top = document.elementFromPoint(x, y);
      setCovered(!top || !host.contains(top));
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(check);
      clearTimeout(settle);
      settle = window.setTimeout(check, 400);
    };
    check();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(settle);
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
    };
  }, [autoplay, view.any]);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx || !visual) return;
    let raf = 0;
    let gone = false;
    const paint = (t: number) => {
      const dpr = Math.min(devicePixelRatio, 2);
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (el.width !== Math.round(w * dpr)) el.width = Math.round(w * dpr);
      if (el.height !== Math.round(h * dpr)) el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.beginPath();
      visual.draw(ctx, t, w, h);
      ctx.restore();
    };
    const still = () => !gone && paint(visual.stillT);
    const rest = () => !playing && still();
    const ro = new ResizeObserver(rest);
    ro.observe(el);
    // Canvas text starts a font (or subset) download on first use and draws a fallback meanwhile; repaint once it lands.
    document.fonts.ready.then(rest);
    document.fonts.addEventListener("loadingdone", rest);
    if (playing) {
      const start = performance.now() - visual.stillT * 1000;
      const tick = (now: number) => {
        paint(((now - start) / 1000) % visual.loop);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.fonts.removeEventListener("loadingdone", rest);
    };
  }, [visual, playing]);

  useEffect(() => {
    const v = video.current;
    if (!v || !clip) return;
    if (playing) {
      if (v.getAttribute("src") !== clip.src) v.src = clip.src;
      v.play().catch(() => {});
    } else if (v.getAttribute("src")) {
      v.pause();
      if (tile) v.currentTime = 0; // fades back to the tile from its first frame
      else if (!open) v.load(); // back to the poster at 0:00; the detail window's ⏸ only pauses
    }
  }, [clip, playing, open, tile]);

  return (
    <div
      ref={root}
      aria-hidden={!detail || undefined}
      data-dark={dark || undefined}
      data-fill={fill || undefined}
      data-lift={(!detail && hovered && playing) || undefined}
      data-playing={playing || undefined}
      className={s.window}
    >
      <div className={s.bar}>
        <i className={s.dot} />
        <i className={s.dot} />
        <i className={s.dot} />
        <span aria-hidden="true" className={s.label}>{label}</span>
        {detail && tile?.building ? (
          <span className={s.hint}>{site.ui.projects.building}</span>
        ) : detail
          ? playable && (
              <button type="button" aria-label={playing ? ui.pause : ui.play} onClick={() => setPaused(playing)} className={s.toggle}>
                {playing ? "⏸︎" : "▶︎"}
              </button>
            )
          : playable && !reduced && <span className={s.hint}>{playing ? ui.playing : ui.hint}</span>}
      </div>
      <div ref={body} aria-hidden="true" className={s.body}>
        {tile ? (
          <>
            <Tile {...tile} on={playing} />
            {clip && <video ref={video} preload="none" muted loop playsInline className={s.clip} />}
            {dims && size && (
              <>
                <span className={s.dimW}>
                  <b>{size[0]}px</b>
                </span>
                <span className={s.dimH}>
                  <b>{size[1]}px</b>
                </span>
              </>
            )}
          </>
        ) : clip ? (
          <video ref={video} poster={clip.poster} preload="none" muted loop playsInline className={s.video} />
        ) : (
          visual && <canvas ref={canvas} className={s.canvas} />
        )}
      </div>
    </div>
  );
}
