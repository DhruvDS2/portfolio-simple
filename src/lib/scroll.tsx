"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import {
  afterFrames,
  getSmoother,
  loadScrollSmoother,
  loadScrollTrigger,
  registerGsap,
  scrollToTarget,
  setSmoother,
  useReducedMotion,
} from "./motion";
import { readToken } from "./tokens";
import { deckAnchorId } from "./constants";

export type ScrollTarget = number | HTMLElement;
export type ScrollOptions = { immediate?: boolean; duration?: number; ease?: string };

// Kept for the callers that predate the smoother: every programmatic scroll is lib/motion's scrollToTarget.
export function scrollTo(target: ScrollTarget, opts: ScrollOptions = {}): Promise<boolean> {
  return scrollToTarget(target, opts);
}

// An open project panel holds the page still: the smoother pauses (nested scrollers like the panel still scroll), and
// without one the root stops scrolling. The root keeps its scrollbar gutter, so nothing shifts sideways.
export function lockScroll(on: boolean) {
  getSmoother()?.paused(on);
  document.documentElement.toggleAttribute("data-scroll-lock", on);
}

const LAND_INPUTS = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

// The deck step anchor of a /projects/<slug> path, if that card is on the page.
function deckAnchor(path: string): HTMLElement | null {
  return path.startsWith("/projects/") ? document.getElementById(deckAnchorId(path.split("/")[2] ?? "")) : null;
}

// Tab focus brings the focused element on screen (the smoother's default). Inside a pinned stage the element's own
// offset means nothing: focus in a deck card (or the GitHub pill) lands on its deck step, anywhere else in a pin on the
// pin's start.
function onFocusIn(_s: unknown, e: Event): boolean {
  const el = e.target instanceof Element ? e.target : null;
  const spacer = el?.closest(".pin-spacer");
  if (!el || !spacer) return true;
  const id = el.closest<HTMLElement>("[data-deck-step]")?.dataset.deckStep;
  const step = id ? document.getElementById(id) : null;
  if (step) {
    // a frame later, after any scroll the browser itself makes to reveal the focus
    afterFrames(1, () => Math.abs(step.getBoundingClientRect().top) > 1 && void scrollToTarget(step, { immediate: true }));
    return false;
  }
  const r = el.getBoundingClientRect();
  if (r.bottom > 0 && r.top < window.innerHeight) return false;
  void scrollToTarget(spacer as HTMLElement, { immediate: true });
  return false;
}

// The page's one ScrollSmoother (#smooth-wrapper / #smooth-content, smooth --smooth, speed effects on, scroll input
// normalized so wheel, touch and the address bar all drive one clock; nested scrollers keep their own) is created
// right after hydration and dropped under reduced motion, which scrolls natively. On a route change: land on the
// #section in the URL when there is one (e.g. /#projects from a case study), on the card's deck step for a
// /projects/<slug> load, otherwise at the top; two frames later, once the new page has laid out. Pins created after that (sections load
// their engines lazily) re-land it on each ScrollTrigger refresh until the reader's own input. "/" and
// "/projects/<slug>" are the same page (a card panel opening or closing pushes/pops that URL), so moving between them
// never scrolls.
export function ScrollProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const reduced = useReducedMotion();

  useEffect(() => {
    registerGsap();
    gsap.ticker.lagSmoothing(500, 33);
  }, []);

  // Nothing scrolls under the preloader: the page is locked while html[data-preloader="running"].
  useEffect(() => {
    const root = document.documentElement;
    let held = false;
    const sync = () => {
      const on = root.dataset.preloader === "running";
      if (on === held) return;
      held = on;
      lockScroll(on);
    };
    const watch = new MutationObserver(sync);
    watch.observe(root, { attributes: true, attributeFilter: ["data-preloader"] });
    sync();
    return () => {
      watch.disconnect();
      if (held) lockScroll(false);
    };
  }, []);

  useEffect(() => {
    if (reduced) return;
    let alive = true;
    loadScrollSmoother().then((ScrollSmoother) => {
      if (!alive) return;
      const smooth = parseFloat(readToken("--smooth")) || 1.1;
      const s = ScrollSmoother.create({
        wrapper: "#smooth-wrapper",
        content: "#smooth-content",
        smooth,
        effects: true,
        smoothTouch: 0.1,
        normalizeScroll: { allowNestedScroll: true, debounce: true },
        onFocusIn,
      });
      if (document.documentElement.hasAttribute("data-scroll-lock")) s.paused(true);
      setSmoother(s);
    });
    return () => {
      alive = false;
      const s = getSmoother();
      if (!s) return;
      setSmoother(null);
      s.kill();
    };
  }, [reduced]);

  const shown = useRef<string | null>(null);
  useEffect(() => {
    const homeLike = (p: string) => p === "/" || p.startsWith("/projects/");
    const before = shown.current;
    shown.current = pathname;
    if (before !== null && before !== pathname && homeLike(before) && homeLike(pathname)) return;

    const target = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      return deckAnchor(window.location.pathname) ?? (hash ? document.getElementById(hash) : null);
    };
    // Measuring a target can itself refresh ScrollTrigger (the smoother does in its first half second); the refresh
    // that causes must not land again.
    let landing = false;
    const land = () => {
      if (landing) return;
      landing = true;
      void scrollToTarget(target() ?? 0, { immediate: true });
      landing = false;
    };
    let refreshed: (() => void) | null = null;
    let stopST = () => {};
    const release = () => {
      for (const type of LAND_INPUTS) window.removeEventListener(type, release);
      stopST();
    };

    const cancel = afterFrames(2, () => {
      // New speed effects (e.g. back on "/" from a case study) join the smoother; ones whose element left go.
      const s = getSmoother();
      if (s) {
        for (const fx of s.effects()) if (!(fx.trigger as Element | undefined)?.isConnected) fx.kill();
        const known = new Set(s.effects().map((fx) => fx.trigger));
        const fresh = gsap.utils.toArray<Element>("[data-speed], [data-lag]").filter((el) => !known.has(el));
        if (fresh.length) s.effects(fresh);
      }
      land();
      if (!target()) return;
      for (const type of LAND_INPUTS) window.addEventListener(type, release, { passive: true });
      loadScrollTrigger().then((ST) => {
        refreshed = land;
        ST.addEventListener("refresh", refreshed);
        stopST = () => refreshed && ST.removeEventListener("refresh", refreshed);
        ST.refresh();
      });
    });
    return () => {
      cancel();
      release();
    };
  }, [pathname]);

  return children;
}
