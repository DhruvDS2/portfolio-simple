"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { site } from "@content/site";
import { prefersReducedMotion } from "@/lib/motion";
import { readToken } from "@/lib/tokens";
import c from "./cursor.module.css";

const FINE = "(hover: hover) and (pointer: fine)";
const HIDE_NATIVE =
  "html[data-custom-cursor],html[data-custom-cursor] *{cursor:none!important}html[data-custom-cursor] :is(input,textarea,select,[contenteditable]){cursor:text!important}";
const SETTLE_FRAMES = 12;
const LABELS = { view: site.ui.cursor.view, open: site.ui.cursor.open, copy: site.ui.cursor.copy } as const;

// Desktop fine pointers only. A 6px dot follows exactly; a ring lags it on gsap.ticker (lerp --cursor-lerp) and grows to a
// filled disc reading View / Copy over [data-cursor]. The native cursor is hidden while this runs (text fields keep theirs).
// The ticker callback runs only while the ring is catching up or the page is scrolling under a still pointer.
export function Cursor() {
  const [fine, setFine] = useState(false);
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const disc = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const mq = window.matchMedia(FINE);
    const sync = () => setFine(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const d = dot.current;
    const r = ring.current;
    const di = disc.current;
    const f = fill.current;
    const l = label.current;
    if (!fine || !d || !r || !di || !f || !l) return;
    const lerp = prefersReducedMotion() ? 1 : parseFloat(readToken("--cursor-lerp")) || 0.2;
    const grow = (parseFloat(readToken("--cursor-hover")) || 72) / (parseFloat(readToken("--cursor-ring")) || 34);
    const s = { x: -100, y: -100, rx: -100, ry: -100, k: 0, target: 0, seen: false, kind: "" };
    let tick = 0;
    let idle = 0;
    let running = false;

    const kindAt = (x: number, y: number) => {
      const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-cursor]");
      const v = el?.dataset.cursor;
      return v === "view" || v === "open" || v === "copy" ? v : "";
    };
    const setKind = (kind: string) => {
      if (kind === s.kind) return;
      s.kind = kind;
      s.target = kind ? 1 : 0;
      if (kind) l.textContent = LABELS[kind as keyof typeof LABELS];
    };
    const start = () => {
      idle = 0;
      if (running) return;
      running = true;
      gsap.ticker.add(frame);
    };
    const stop = () => {
      running = false;
      gsap.ticker.remove(frame);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      s.x = e.clientX;
      s.y = e.clientY;
      if (!s.seen) {
        s.seen = true;
        s.rx = s.x;
        s.ry = s.y;
        d.style.opacity = r.style.opacity = "1";
      }
      setKind(kindAt(s.x, s.y));
      start();
    };
    const onLeave = () => {
      s.seen = false;
      d.style.opacity = r.style.opacity = "0";
      stop();
    };
    const onScroll = () => {
      if (s.seen) start();
    };
    const onVisibility = () => {
      if (document.hidden) stop();
      else if (s.seen) start();
    };
    const frame = () => {
      if (!s.seen) return stop();
      const a = 1 - Math.pow(1 - lerp, gsap.ticker.deltaRatio(60));
      s.rx += (s.x - s.rx) * a;
      s.ry += (s.y - s.ry) * a;
      s.k += (s.target - s.k) * (lerp === 1 ? 1 : a);
      d.style.transform = `translate3d(${s.x}px,${s.y}px,0)`;
      r.style.transform = `translate3d(${s.rx}px,${s.ry}px,0)`;
      di.style.transform = `scale(${1 + (grow - 1) * s.k})`;
      f.style.opacity = String(s.k);
      l.style.opacity = String(s.k);
      if (++tick % 6 === 0) setKind(kindAt(s.x, s.y));
      const settled = Math.abs(s.x - s.rx) < 0.1 && Math.abs(s.y - s.ry) < 0.1 && Math.abs(s.target - s.k) < 0.001;
      idle = settled ? idle + 1 : 0;
      if (idle > SETTLE_FRAMES) stop();
    };

    document.documentElement.dataset.customCursor = "";
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      delete document.documentElement.dataset.customCursor;
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      stop();
    };
  }, [fine]);

  if (!fine) return null;
  return (
    <div aria-hidden="true" className={c.layer}>
      <style>{HIDE_NATIVE}</style>
      <div ref={ring} className={c.ring}>
        <div ref={disc} className={c.disc}>
          <div ref={fill} className={c.fill} />
        </div>
        <span ref={label} className={c.label} />
      </div>
      <div ref={dot} className={c.dot} />
    </div>
  );
}
