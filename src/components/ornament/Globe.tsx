"use client";

import { useCallback, useEffect, useRef } from "react";
import { gsap } from "gsap";
import { prefersReducedMotion } from "@/lib/motion";
import a from "./ornament.module.css";

const PAD = 60;
const SPEED = 0.3;
const STEP = 0.1;
const MERIDIANS = [0, 1, 2, 3];

const meridian = (R: number, t: number, i: number) => R * Math.abs(Math.cos(t * SPEED + (i * Math.PI) / 4));

// A line-art globe: outer and inner ellipse, an axis running PAD past each side, and four meridians that swing about the
// axis. The meridians' rx is written from one gsap.ticker callback that runs only while the globe is on screen, and only
// when a value has moved by STEP px.
export function Globe({ R, r, className = "" }: { R: number; r: number; className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const rims = useRef<(SVGEllipseElement | null)[]>([]);
  const shown = useRef(MERIDIANS.map((i) => meridian(R, 0, i)));

  const tick = useCallback(() => {
    const t = gsap.ticker.time;
    for (const i of MERIDIANS) {
      const rx = meridian(R, t, i);
      if (Math.abs(rx - shown.current[i]) < STEP) continue;
      shown.current[i] = rx;
      rims.current[i]?.setAttribute("rx", rx.toFixed(2));
    }
  }, [R]);

  useEffect(() => {
    const el = svg.current;
    if (!el || prefersReducedMotion()) return;
    const io = new IntersectionObserver(([entry]) => {
      gsap.ticker.remove(tick);
      if (entry.isIntersecting) gsap.ticker.add(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      gsap.ticker.remove(tick);
    };
  }, [tick]);

  return (
    <svg
      ref={svg}
      aria-hidden="true"
      className={`${a.art} ${className}`}
      width={2 * R + 2 * PAD}
      height={2 * r}
      viewBox={`${-PAD} 0 ${2 * R + 2 * PAD} ${2 * r}`}
    >
      <ellipse className={a.d} pathLength={1} cx={R} cy={r} rx={R} ry={r} />
      <ellipse className={a.d} pathLength={1} cx={R} cy={r} rx={R * 0.82} ry={r * 0.82} />
      <path className={a.d} pathLength={1} d={`M${-PAD} ${r}H${2 * R + PAD}`} />
      {MERIDIANS.map((i) => (
        <ellipse
          key={i}
          ref={(el) => void (rims.current[i] = el)}
          className={a.d}
          pathLength={1}
          cx={R}
          cy={r}
          rx={shown.current[i].toFixed(2)}
          ry={r}
        />
      ))}
    </svg>
  );
}
