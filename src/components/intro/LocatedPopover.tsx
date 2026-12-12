"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { gsap } from "gsap";
import { MOBILE_QUERY } from "@/lib/constants";
import { dur, prefersReducedMotion, registerGsap, stagger } from "@/lib/motion";
import { readToken } from "@/lib/tokens";
import type { Globe } from "./globe";
import type { LocatedCopy, LocatedPlace } from "./Located";
import { closeLocated, LOCATED_POPOVER_ID, useLocated } from "./located-store";
import s from "./located.module.css";

// The popover's three rows of content come in at 0, 2 and 3⅓ × --stagger: the brief's 0 / 120 / 200 ms.
const ITEM_DELAYS = [0, 2, 10 / 3];

type Props = {
  copy: LocatedCopy;
  places: LocatedPlace[];
};

const HEADING_ID = `${LOCATED_POPOVER_ID}-heading`;

// The Located popover (lazy, loaded on intent or the first open): a non-modal dialog with the globe, the header and the
// ten cities. d3-geo and the atlas load on its first open. It lives on <body> (fixed, outside the smoother) and opens
// under whichever trigger was clicked, the hero pill or the nav chip. Desktop: revealed from that corner. Phone: a bottom
// sheet. Reduced motion: fades only. Esc, a pointer down or focus outside close it.
export default function LocatedPopover({ copy, places }: Props) {
  const located = useLocated();
  const { anchor } = located;
  const open = located.open && !anchor?.hasAttribute("data-located-panel"); // the hero pill opens the Dallas panel instead
  const pop = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const globe = useRef<Globe | null>(null);
  const reveal = useRef({ p: 0 });
  const countries = new Set(places.map((p) => p.country)).size;
  const [sheet] = useState(() => window.matchMedia(MOBILE_QUERY).matches);

  useEffect(() => {
    const el = pop.current;
    if (!el) return;
    registerGsap();
    const reduced = prefersReducedMotion();
    const radius = readToken("--pop-radius");
    const items = el.querySelectorAll<HTMLElement>("[data-pop-item]");
    const shift = parseFloat(readToken("--space-2")) || 0;
    const render = () => {
      const q = (1 - reveal.current.p) * 100;
      el.style.clipPath = reduced
        ? "none"
        : sheet
          ? `inset(${q}% 0% 0% 0% round ${radius} ${radius} 0 0)`
          : `inset(0% ${q}% ${q}% 0% round ${radius})`;
    };

    if (open) {
      if (!sheet && anchor) {
        const box = anchor.getBoundingClientRect();
        el.style.top = `${box.bottom + shift}px`;
        el.style.left = `${Math.max(shift, Math.min(box.left, window.innerWidth - el.offsetWidth - shift))}px`;
      }
      el.style.visibility = "visible";
      el.style.willChange = reduced ? "opacity" : "clip-path";
      gsap.to(reveal.current, { p: 1, duration: dur.tSmooth, overwrite: true, onUpdate: render, onComplete: () => void (el.style.willChange = "") });
      gsap.to(el, { opacity: 1, duration: reduced ? dur.tBase : dur.tFast, overwrite: true });
      items.forEach((item, i) =>
        gsap.to(item, { opacity: 1, y: 0, duration: dur.tBase, delay: reduced ? 0 : ITEM_DELAYS[i] * stagger.base, overwrite: true }),
      );
      el.focus({ preventScroll: true });
      if (globe.current) globe.current.start();
      else if (canvas.current) {
        const host = canvas.current;
        import("./globe").then(({ createGlobe }) => {
          if (globe.current || !host.isConnected) return;
          globe.current = createGlobe(host, places);
          host.dataset.ready = "";
          if (pop.current?.style.visibility === "visible") globe.current.start();
        });
      }
    } else {
      gsap.to(reveal.current, {
        p: 0,
        duration: dur.tBase,
        overwrite: true,
        onUpdate: render,
        onComplete: () => {
          el.style.visibility = "hidden";
          globe.current?.stop();
        },
      });
      gsap.to(el, { opacity: reduced ? 0 : 1, duration: reduced ? dur.tFast : dur.tBase, overwrite: true });
      gsap.to(items, { opacity: 0, y: reduced ? 0 : shift, duration: dur.tFast, overwrite: true });
    }
  }, [open, anchor, places, sheet]);

  // While open: Esc closes and returns focus to the button; a pointer down or focus outside closes it.
  useEffect(() => {
    if (!open) return;
    const inside = (n: EventTarget | null) => n instanceof Node && (!!pop.current?.contains(n) || !!anchor?.contains(n));
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      closeLocated(true);
    };
    const onDown = (e: PointerEvent) => {
      if (!inside(e.target)) closeLocated();
    };
    const onFocus = (e: FocusEvent) => {
      if (!inside(e.target)) closeLocated();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("focusin", onFocus);
    };
  }, [open, anchor]);

  useEffect(() => {
    const onResize = () => globe.current?.resize();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      globe.current?.destroy();
      globe.current = null;
    };
  }, []);

  const focusPlace = (code: string | null) => globe.current?.focus(code);

  const dialog = (
    <div
      ref={pop}
      id={LOCATED_POPOVER_ID}
      role="dialog"
      aria-labelledby={HEADING_ID}
      tabIndex={-1}
      inert={!open}
      data-scroll-contain
      style={{ visibility: "hidden", opacity: 0, clipPath: "inset(0% 100% 100% 0% round var(--pop-radius))" }}
      className={`${s.pop} flex flex-col gap-4 bg-pop-bg p-4 text-text outline-none [--text:var(--text-base)] [--muted:var(--muted-base)] [--text-muted:var(--muted-base)]`}
    >
      <div data-pop-item className={`${s.item} flex justify-center`}>
        <div className={`${s.globe} rounded-pill bg-globe-sphere`}>
          <canvas ref={canvas} aria-hidden="true" className="size-full cursor-grab touch-none active:cursor-grabbing" />
        </div>
      </div>
      <p id={HEADING_ID} data-pop-item className={`${s.item} font-mono text-label uppercase tracking-label text-muted`}>
        {copy.heading} · <span className="tabular">{places.length}</span> ·{" "}
        <span className="whitespace-nowrap">
          {countries} {copy.countries}
        </span>
      </p>
      <ol data-pop-item className={`${s.item} flex flex-col`} onPointerLeave={() => focusPlace(null)}>
        {places.map((p, i) => (
          <li key={p.code}>
            <button
              type="button"
              onPointerEnter={() => focusPlace(p.code)}
              onFocus={() => focusPlace(p.code)}
              onBlur={() => focusPlace(null)}
              onClick={() => focusPlace(p.code)}
              className="flex w-full cursor-pointer items-baseline gap-3 border-t border-line py-1 text-left text-small transition-colors duration-(--t-fast) ease-(--ease) hover:text-accent focus-visible:text-accent"
            >
              <span className="w-[3.5ch] font-mono text-label tracking-label text-muted">{p.code}</span>
              <span>
                {p.city}
                {i === places.length - 1 && <span className="text-muted"> · {copy.now}</span>}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
  return createPortal(dialog, document.body);
}
