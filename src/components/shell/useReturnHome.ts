"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { dur, withScrollTrigger } from "@/lib/motion";
import { readToken, tokenSeconds } from "@/lib/tokens";
import { useTransitionNav } from "@/lib/transition";

export type ReturnHomeState = { progress: number; active: boolean };

const BACK_HREF = "/#projects";

const KEY_INTENT: Record<string, number> = { ArrowUp: 0.25, PageUp: 0.5, Home: 0.5 };

function editable(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

// At the top of a case study, upward intent (wheel, touch pull-down, ArrowUp/PageUp/Home) inside a sliding
// --return-window fills `progress`; --return-distance of it goes back to /#projects. Intent only counts once the page sits
// at 0: the input stream that carried the page up there is ignored until it pauses (see decisions).
export function useReturnHome(): ReturnHomeState {
  const pathname = usePathname();
  const navigate = useTransitionNav();
  const goHome = useCallback(() => navigate(BACK_HREF), [navigate]);
  const [progress, setProgress] = useState(0);
  const go = useRef(goHome);
  go.current = goHome;

  const enabled = pathname.startsWith("/projects/");

  useEffect(() => {
    if (!enabled) return;
    const windowMs = tokenSeconds("--return-window") * 1000;
    const distance = parseFloat(readToken("--return-distance")) || 1;
    const gapMs = dur.base * 1000;

    const samples: { t: number; v: number }[] = [];
    let lastInput = -Infinity;
    let armed = false;
    let fired = false;
    let ticking = false;
    let touchY: number | null = null;

    const atTop = () => {
      if (document.documentElement.dataset.preloader === "running") return false;
      return window.scrollY <= 0.5;
    };

    const sum = (now: number) => {
      while (samples.length && now - samples[0].t > windowMs) samples.shift();
      return samples.reduce((s, x) => s + x.v, 0);
    };

    const tick = () => {
      const p = Math.min(1, sum(performance.now()) / distance);
      setProgress(p);
      if (p > 0) return;
      gsap.ticker.remove(tick);
      ticking = false;
    };

    const reset = () => {
      samples.length = 0;
      armed = false;
    };

    // Every input (any direction) extends the current stream; a pause of --dur-base starts a fresh one.
    const input = (now: number) => {
      const fresh = now - lastInput > gapMs;
      lastInput = now;
      if (!atTop()) {
        armed = false;
        return false;
      }
      if (fresh) armed = true;
      return armed;
    };

    const add = (amount: number) => {
      if (fired || amount <= 0) return;
      const now = performance.now();
      samples.push({ t: now, v: amount });
      if (sum(now) >= distance) {
        fired = true;
        samples.length = 0;
        setProgress(1);
        go.current();
        return;
      }
      if (ticking) return;
      ticking = true;
      gsap.ticker.add(tick);
    };

    const onWheel = (e: WheelEvent) => {
      const counts = input(e.timeStamp);
      const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
      const dy = e.deltaY * scale;
      if (dy > 0 || e.ctrlKey) return reset();
      if (!counts || Math.abs(e.deltaX) > Math.abs(dy)) return;
      add(-dy);
    };

    const onTouchStart = (e: TouchEvent) => {
      lastInput = e.timeStamp;
      armed = e.touches.length === 1 && atTop();
      touchY = armed ? e.touches[0].clientY : null;
    };

    const onTouchMove = (e: TouchEvent) => {
      lastInput = e.timeStamp;
      if (touchY === null || !armed || e.touches.length !== 1) return;
      const y = e.touches[0].clientY;
      const dy = y - touchY;
      touchY = y;
      if (!atTop()) {
        armed = false;
        return;
      }
      if (dy < 0) return reset();
      add(dy);
    };

    const onTouchEnd = () => {
      touchY = null;
    };

    const onKey = (e: KeyboardEvent) => {
      const step = KEY_INTENT[e.key];
      if (!step || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || editable(e.target)) return;
      if (input(e.timeStamp)) add(step * distance);
    };

    const left = withScrollTrigger((ST) => {
      const t = ST.create({
        start: 0,
        end: "max",
        onUpdate: () => {
          if (atTop()) return;
          armed = false;
          samples.length = 0;
        },
      });
      return () => t.kill();
    });

    const opts = { passive: true } as const;
    window.addEventListener("wheel", onWheel, opts);
    window.addEventListener("touchstart", onTouchStart, opts);
    window.addEventListener("touchmove", onTouchMove, opts);
    window.addEventListener("touchend", onTouchEnd, opts);
    window.addEventListener("touchcancel", onTouchEnd, opts);
    window.addEventListener("keydown", onKey);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("keydown", onKey);
      left();
      setProgress(0);
    };
  }, [enabled, pathname]);

  return { progress: enabled ? progress : 0, active: enabled && progress > 0 };
}
