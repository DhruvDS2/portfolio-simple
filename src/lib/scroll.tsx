"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { afterFrames, loadScrollTrigger, registerGsap, scrollToTarget, useReducedMotion } from "./motion";
import { deckAnchorId } from "./constants";

export type ScrollTarget = number | HTMLElement;
export type ScrollOptions = { immediate?: boolean; duration?: number; ease?: string };

// Kept for older callers: every programmatic scroll is lib/motion's scrollToTarget.
export function scrollTo(target: ScrollTarget, opts: ScrollOptions = {}): Promise<boolean> {
  return scrollToTarget(target, opts);
}

// An open project panel holds the page still: the root stops scrolling (nested scrollers like the panel still scroll).
// The root keeps its scrollbar gutter, so nothing shifts sideways.
export function lockScroll(on: boolean) {
  document.documentElement.toggleAttribute("data-scroll-lock", on);
}

const LAND_INPUTS = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

// The deck step anchor of a /projects/<slug> path, if that card is on the page.
function deckAnchor(path: string): HTMLElement | null {
  return path.startsWith("/projects/") ? document.getElementById(deckAnchorId(path.split("/")[2] ?? "")) : null;
}

// Tab focus brings the focused element on screen (the browser's default). Inside a pinned stage the element's own
// offset means nothing: focus in a deck card (or the GitHub pill) lands on its deck step, anywhere else in a pin on the
// pin's start. A frame later, after any scroll the browser itself makes to reveal the focus.
function onFocusIn(e: FocusEvent) {
  const el = e.target instanceof Element ? e.target : null;
  const spacer = el?.closest<HTMLElement>(".pin-spacer");
  if (!el || !spacer) return;
  const id = el.closest<HTMLElement>("[data-deck-step]")?.dataset.deckStep;
  const step = id ? document.getElementById(id) : null;
  afterFrames(1, () => {
    if (step) {
      if (Math.abs(step.getBoundingClientRect().top) > 1) void scrollToTarget(step, { immediate: true });
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= window.innerHeight) void scrollToTarget(spacer, { immediate: true });
  });
}

type ScrollTriggerClass = Awaited<ReturnType<typeof loadScrollTrigger>>;
const speeds = new Map<HTMLElement, () => void>();

// data-speed="0.92": the element moves at that share of the scroll and sits in its own place when centred in the
// viewport, as ScrollSmoother's speed effect did, now on the native scroll. Only transform, will-change while it runs.
function speedEffect(ST: ScrollTriggerClass, el: HTMLElement): () => void {
  const ratio = parseFloat(el.dataset.speed ?? "") || 1;
  const reach = () => ((window.innerHeight + el.offsetHeight) * (1 - ratio)) / (2 * ratio);
  const setY = gsap.quickSetter(el, "y", "px");
  const place = (self: { start: number; end: number; scroll: () => number }) => {
    const y = Math.min(self.end, Math.max(self.start, self.scroll()));
    setY((1 - ratio) * (y - (self.start + self.end) / 2));
  };
  const st = ST.create({
    trigger: el,
    start: () => `top bottom+=${reach()}`,
    end: () => `bottom top-=${reach()}`,
    refreshPriority: -999,
    onRefreshInit: () => setY(0),
    onRefresh: place,
    onUpdate: place,
    onToggle: (self) => void (el.style.willChange = self.isActive ? "transform" : ""),
  });
  place(st);
  return () => {
    st.kill();
    el.style.willChange = "";
    gsap.set(el, { clearProps: "transform" });
  };
}

// Speed effects follow the page: new [data-speed] elements (e.g. back on "/" from a case study) get one, ones whose
// element left lose theirs, and reduced motion has none.
function syncSpeeds(ST: ScrollTriggerClass, on: boolean) {
  for (const [el, kill] of speeds) {
    if (on && el.isConnected) continue;
    kill();
    speeds.delete(el);
  }
  if (!on) return;
  for (const el of gsap.utils.toArray<HTMLElement>("[data-speed]")) if (!speeds.has(el)) speeds.set(el, speedEffect(ST, el));
}

// The page scrolls natively; ScrollTrigger drives the pins and scrubs, and lib/motion's scrollToTarget the glides.
// On a route change: land on the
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
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, []);

  useEffect(() => {
    let alive = true;
    const cancel = afterFrames(2, () => loadScrollTrigger().then((ST) => alive && syncSpeeds(ST, !reduced)));
    return () => {
      alive = false;
      cancel();
    };
  }, [pathname, reduced]);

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
    // Measuring a target can itself refresh ScrollTrigger; the refresh that causes must not land again.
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
