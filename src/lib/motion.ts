import { useEffect, useSyncExternalStore } from "react";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { readToken, tokenSeconds } from "./tokens";

let registered = false;
export function registerGsap() {
  if (registered || typeof window === "undefined") return;
  gsap.registerPlugin(CustomEase);
  registered = true;
  // FINAL-LAYOUT-V2 #3: one easing (--ease) and --t-base are the GSAP defaults.
  gsap.defaults({ ease: tokenEase("--ease"), duration: tokenSeconds("--t-base") || 0.5 });
}

type ScrollTriggerClass = typeof import("gsap/ScrollTrigger").ScrollTrigger;
let scrollTrigger: Promise<ScrollTriggerClass> | null = null;

// ScrollTrigger is code-split: it loads after hydration, once, for whoever asks first.
export function loadScrollTrigger(): Promise<ScrollTriggerClass> {
  scrollTrigger ??= import("gsap/ScrollTrigger").then(({ ScrollTrigger }) => {
    registerGsap();
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    refreshOnRescale(ScrollTrigger);
    return ScrollTrigger;
  });
  return scrollTrigger;
}

// Desktop sizes are rem and html's font-size follows the viewport, so once a resize or a rotation has settled (0.15s)
// and changed it, every pin and snap re-measures. ScrollTrigger's own, later resize refresh is cancelled by this one.
function refreshOnRescale(st: ScrollTriggerClass) {
  const root = document.documentElement;
  let size = getComputedStyle(root).fontSize;
  let rotated = false;
  let timer = 0;
  const settle = () => {
    const now = getComputedStyle(root).fontSize;
    if (now === size && !rotated) return;
    size = now;
    rotated = false;
    st.refresh();
  };
  const schedule = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(settle, 150);
  };
  window.addEventListener("resize", schedule);
  window.addEventListener("orientationchange", () => {
    rotated = true;
    schedule();
  });
}

// Runs setup once ScrollTrigger is ready; the returned function cancels or cleans up. Return it from an effect.
export function withScrollTrigger(setup: (st: ScrollTriggerClass) => (() => void) | void): () => void {
  let cancelled = false;
  let cleanup: (() => void) | void;
  loadScrollTrigger().then((st) => {
    if (!cancelled) cleanup = setup(st);
  });
  return () => {
    cancelled = true;
    cleanup?.();
  };
}

// Durations in seconds, read live from design/tokens.css (reduced motion shortens them there).
export const dur = {
  get fast() { return tokenSeconds("--dur-fast"); },
  get base() { return tokenSeconds("--dur-base"); },
  get reveal() { return tokenSeconds("--dur-reveal"); },
  get panel() { return tokenSeconds("--dur-panel"); },
  get tFast() { return tokenSeconds("--t-fast"); },
  get tBase() { return tokenSeconds("--t-base"); },
  get tSmooth() { return tokenSeconds("--t-smooth"); },
  get tSlow() { return tokenSeconds("--t-slow"); },
  get tPop() { return tokenSeconds("--t-pop"); },
  get tFill() { return tokenSeconds("--t-fill"); },
  get fade() { return tokenSeconds("--dur-fade"); },
  get expand() { return tokenSeconds("--dur-expand"); },
  get scroll() { return tokenSeconds("--dur-scroll"); },
  get arc() { return tokenSeconds("--dur-arc"); },
  get hero() { return tokenSeconds("--dur-hero"); },
  get hold() { return tokenSeconds("--dur-hold"); },
  get scramble() { return tokenSeconds("--dur-scramble"); },
  get scrambleTick() { return tokenSeconds("--scramble-tick"); },
  get globe() { return tokenSeconds("--dur-globe"); },
  get copied() { return tokenSeconds("--dur-copied"); },
};

export const stagger = {
  get base() { return tokenSeconds("--stagger"); },
  get nav() { return tokenSeconds("--stagger-nav"); },
  get words() { return tokenSeconds("--stagger-words"); },
  get letter() { return tokenSeconds("--stagger-letter"); },
  get grid() { return tokenSeconds("--stagger-grid"); },
};

const eases = new Map<string, string>();
function tokenEase(name: string): string {
  if (typeof window === "undefined") return "none";
  const cached = eases.get(name);
  if (cached) return cached;
  const nums = (readToken(name).match(/-?[\d.]+/g) ?? []).map(Number);
  if (nums.length !== 4) return "none";
  registerGsap();
  const id = `token${name}`;
  CustomEase.create(id, `M0,0 C${nums[0]},${nums[1]} ${nums[2]},${nums[3]} 1,1`);
  eases.set(name, id);
  return id;
}

// GSAP ease names built from the --ease-* tokens.
export const ease = {
  get v2() { return tokenEase("--ease"); },
  get pop() { return tokenEase("--ease-pop"); },
  get out() { return tokenEase("--ease-out"); },
  get inOut() { return tokenEase("--ease-in-out"); },
  linear: "none",
};

const REDUCED = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia(REDUCED).matches;
}

function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReduced, prefersReducedMotion, () => false);
}

// Factors for values that follow input (cursor, drag, scroll-linked rotation, map hover) and the nav panel.
export const lerp = {
  get input() { return parseFloat(readToken("--lerp")) || 0.1; },
  get nav() { return parseFloat(readToken("--nav-lerp")) || 0.085; },
};

// FINAL-LAYOUT-V2 #3 magnetic buttons: the element is pulled toward the pointer (--magnet, 0.35×) and its label a little
// more (--magnet-label, 0.15× extra), both lerped every frame on the shared GSAP ticker; on leave they return over
// --t-smooth on --ease. Desktop fine pointer only; nothing under reduced motion or touch.
export function useMagnetic<T extends HTMLElement>(ref: { current: T | null }, labelRef?: { current: HTMLElement | null }) {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches || prefersReducedMotion()) return;
    registerGsap();
    const pull = parseFloat(readToken("--magnet")) || 0.35;
    const extra = parseFloat(readToken("--magnet-label")) || 0.15;
    const xTo = gsap.quickTo(el, "x", { duration: tokenSeconds("--t-smooth") || 0.7, ease: tokenEase("--ease") });
    const yTo = gsap.quickTo(el, "y", { duration: tokenSeconds("--t-smooth") || 0.7, ease: tokenEase("--ease") });
    const label = labelRef?.current ?? null;
    const lxTo = label ? gsap.quickTo(label, "x", { duration: tokenSeconds("--t-smooth") || 0.7, ease: tokenEase("--ease") }) : null;
    const lyTo = label ? gsap.quickTo(label, "y", { duration: tokenSeconds("--t-smooth") || 0.7, ease: tokenEase("--ease") }) : null;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      el.style.willChange = "transform";
      xTo(dx * pull);
      yTo(dy * pull);
      lxTo?.(dx * extra);
      lyTo?.(dy * extra);
    };
    const leave = () => {
      xTo(0);
      yTo(0);
      lxTo?.(0);
      lyTo?.(0);
      window.setTimeout(() => (el.style.willChange = ""), (tokenSeconds("--t-smooth") || 0.7) * 1000);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      gsap.killTweensOf(label ? [el, label] : el);
      gsap.set(label ? [el, label] : el, { clearProps: "transform" });
    };
  }, [ref, labelRef]);
}

// ── FINAL-RUN shared contract ─────────────────────────────────────────────────────────────────────────────────────────
// Lane A owns this file and fills these in; every other lane imports them and never edits them. Signatures are frozen.

// Moves (glides, deals, expands) and reveals (fades, word/letter reveals).
export const EASE_MOVE = "expo.inOut";
export const EASE_REVEAL = "power3.out";

type SmootherInstance = import("gsap/ScrollSmoother").ScrollSmoother;
let smoother: SmootherInstance | null = null;

// The page's one ScrollSmoother (null before it is created, under reduced motion, and on the server).
export function getSmoother(): SmootherInstance | null {
  return smoother;
}

// The shell only: registers (or clears) the smoother.
export function setSmoother(s: SmootherInstance | null) {
  smoother = s;
}

export type ScrollToTarget = string | Element | number;
export type ScrollToOptions = { duration?: number; ease?: string; immediate?: boolean; offset?: number };

// Where a target sits on the page, in scroll px: the smoother's own measure when it exists (pins and speed effects
// included), the layout otherwise. Clamped to the scrollable range.
function targetY(target: ScrollToTarget, offset = 0): number | null {
  const el = typeof target === "string" ? document.querySelector(target) : typeof target === "number" ? null : target;
  if (typeof target !== "number" && !el) return null;
  const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const y = typeof target === "number" ? target : smoother ? smoother.offset(el!, "top top") : el!.getBoundingClientRect().top + window.scrollY;
  return Math.max(0, Math.min(max, Math.round(y + offset)));
}

function scrollNow(): number {
  return smoother ? smoother.scrollTop() : window.scrollY;
}

function setScroll(y: number) {
  if (!smoother) return window.scrollTo({ top: y, behavior: "instant" });
  // A paused smoother (an open project panel) only records the value; let it render, then hold again.
  if (smoother.paused()) {
    smoother.paused(false);
    smoother.scrollTop(y);
    smoother.paused(true);
  } else smoother.scrollTop(y);
}

const glide = { y: 0, tween: null as gsap.core.Tween | null, end: (_landed: boolean) => {} };

// Moves the page to `y` over `seconds`, every frame written straight to the smoother (or the window), so the move is
// exactly `seconds` long whatever the smoothing. Nothing cuts it but another glide. Resolves true once it lands.
function glideTo(y: number, seconds: number, easing: string = EASE_MOVE): Promise<boolean> {
  glide.end(false);
  if (seconds <= 0.001 || Math.abs(y - scrollNow()) < 1) {
    setScroll(y);
    return Promise.resolve(true);
  }
  registerGsap();
  return new Promise((resolve) => {
    glide.y = scrollNow();
    const tween = gsap.to(glide, {
      y,
      duration: seconds,
      ease: easing,
      overwrite: true,
      onUpdate: () => setScroll(glide.y),
      onComplete: () => glide.end(true),
    });
    glide.tween = tween;
    glide.end = (landed) => {
      tween.kill();
      glide.tween = null;
      glide.end = () => {};
      resolve(landed);
    };
  });
}

// The reader's own input takes the page back from a nav glide.
const CUT_BY = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

// Every programmatic scroll (nav links, "Take a look", back-to-top, the stage snap) goes through here: a tween of the smoother's
// scrollTop (the window's without one) over `duration` (default --t-smooth) on `ease` (default EASE_MOVE); any wheel,
// touch, key or pointer press cuts it short. `immediate`, a zero duration or reduced motion jump. A string is a selector
// ("#projects"). Resolves true once it lands, false if it was cut short or the target is missing.
export function scrollToTarget(target: ScrollToTarget, opts: ScrollToOptions = {}): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  const y = targetY(target, opts.offset);
  if (y === null) return Promise.resolve(false);
  const seconds = opts.immediate || prefersReducedMotion() ? 0 : (opts.duration ?? dur.tSmooth);
  const landing = glideTo(y, seconds, opts.ease ?? EASE_MOVE);
  if (!glide.tween) return landing;
  const cut = () => glide.end(false);
  for (const type of CUT_BY) window.addEventListener(type, cut, { passive: true, once: true });
  return landing.then((landed) => {
    for (const type of CUT_BY) window.removeEventListener(type, cut);
    return landed;
  });
}

// Runs `fn` after `frames` ticks of the shared GSAP ticker (the page has laid out by then). Returns the cancel.
export function afterFrames(frames: number, fn: () => void): () => void {
  let left = frames;
  const tick = () => {
    if (--left > 0) return;
    gsap.ticker.remove(tick);
    fn();
  };
  gsap.ticker.add(tick);
  return () => gsap.ticker.remove(tick);
}

// "Each section's animations run only while it's near the screen": a ScrollTrigger over `el` (from a screen before it
// enters to a screen after it leaves) whose onToggle calls `onToggle(true | false)`. Start the section's ticker work on
// true, stop it on false. Returns the cleanup.
export function whenNearToggle(el: Element, onToggle: (near: boolean) => void): () => void {
  return withScrollTrigger((ST) => {
    const t = ST.create({
      trigger: el,
      start: "top bottom+=100%",
      end: "bottom top-=100%",
      refreshPriority: -1,
      onToggle: (self) => onToggle(self.isActive),
    });
    if (t.isActive) onToggle(true);
    return () => t.kill();
  });
}

// A scroll-driven reveal that only goes forward. `build` fills a paused timeline (default ease "none"); its progress follows
// the highest scroll progress `el` has reached between `start` and `end`, so scrolling back up never reverses it. Only when
// the whole section (the nearest [data-section], or `opts.section`) is back below the viewport does it rewind to 0, out of
// sight, so the next pass down replays. A jump past the element lands it fully shown. Reduced motion builds nothing: the
// element stays in its final state. Returns the cleanup, which reverts what `build` set.
export function revealOnce(
  el: Element,
  build: (tl: gsap.core.Timeline) => void,
  opts: { start?: string; end?: string; section?: Element | null } = {},
): () => void {
  if (prefersReducedMotion()) return () => {};
  return withScrollTrigger((ST) => {
    const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
    build(tl);
    let reached = 0;
    const follow = (progress: number) => {
      if (progress > reached) tl.progress((reached = progress));
    };
    const main = ST.create({
      trigger: el,
      start: opts.start ?? "clamp(top 90%)",
      end: opts.end ?? "clamp(top 65%)",
      refreshPriority: -1,
      onUpdate: (self) => follow(self.progress),
      onRefresh: (self) => follow(self.progress),
    });
    const rewind = ST.create({
      trigger: opts.section ?? el.closest("[data-section]") ?? el,
      start: "top bottom",
      refreshPriority: -1,
      onLeaveBack: () => tl.progress((reached = 0)),
    });
    follow(main.progress);
    return () => {
      main.kill();
      rewind.kill();
      tl.revert();
    };
  });
}

// The gentle snap inside a pinned stage (the Projects deck). `stops()` are the stage's resting
// places in scroll px, ascending. Once nothing has moved for --deck-snap-delay (no wheel or key, no pointer held, and
// the page itself, smoother catch-up included, still to half a pixel: the stage calls `moved` from its ScrollTrigger's
// onUpdate), a
// page resting between the first and last stop glides to the nearest one on sine.inOut over --deck-snap-min…max, longer
// the farther it has to go. Any input postpones a pending snap and cuts a running one (scrollToTarget). Not while a
// panel or the preloader holds the page.
export function stageSnap(stops: () => number[]): { moved: () => void; kill: () => void } {
  registerGsap();
  let held = false;
  const settle = () => {
    if (held || smoother?.paused() || document.documentElement.hasAttribute("data-scroll-lock")) return;
    const y = window.scrollY;
    const at = stops();
    if (at.length < 2 || y < at[0] - 1 || y > at[at.length - 1] + 1) return;
    let i = 1;
    while (i < at.length - 1 && at[i] < y) i++;
    const to = y - at[i - 1] < at[i] - y ? at[i - 1] : at[i];
    const from = scrollNow();
    if (Math.abs(to - from) < 1 && Math.abs(to - y) < 1) return;
    const min = tokenSeconds("--deck-snap-min") || 0.4;
    const max = tokenSeconds("--deck-snap-max") || 0.9;
    const duration = min + (max - min) * Math.min(1, (2 * Math.abs(to - from)) / (at[i] - at[i - 1] || 1));
    void scrollToTarget(to, { duration, ease: "sine.inOut" });
  };
  const wait = gsap.delayedCall(tokenSeconds("--deck-snap-delay") || 0.25, settle).pause();
  const input = () => void wait.restart(true);
  let last = Number.NaN;
  const moved = () => {
    const y = scrollNow();
    if (Math.abs(y - last) < 0.5) return;
    last = y;
    input();
  };
  const press = () => {
    held = true;
    input();
  };
  const release = () => {
    held = false;
    input();
  };
  const opts = { passive: true };
  window.addEventListener("wheel", input, opts);
  window.addEventListener("keydown", input, opts);
  window.addEventListener("pointerdown", press, opts);
  window.addEventListener("pointerup", release, opts);
  window.addEventListener("pointercancel", release, opts);
  const kill = () => {
    wait.kill();
    window.removeEventListener("wheel", input);
    window.removeEventListener("keydown", input);
    window.removeEventListener("pointerdown", press);
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", release);
  };
  return { moved, kill };
}

type SplitTextClass = typeof import("gsap/SplitText").SplitText;
let splitText: Promise<SplitTextClass> | null = null;

// Code-split plugins: loaded once, for whoever asks first.
export function loadSplitText(): Promise<SplitTextClass> {
  splitText ??= import("gsap/SplitText").then(({ SplitText }) => {
    registerGsap();
    gsap.registerPlugin(SplitText);
    return SplitText;
  });
  return splitText;
}

type SmootherClass = typeof import("gsap/ScrollSmoother").ScrollSmoother;
let smootherClass: Promise<SmootherClass> | null = null;

// ScrollSmoother rides on ScrollTrigger; both are fetched right after hydration (lib/scroll creates the smoother).
export function loadScrollSmoother(): Promise<SmootherClass> {
  smootherClass ??= Promise.all([loadScrollTrigger(), import("gsap/ScrollSmoother")]).then(([, { ScrollSmoother }]) => {
    gsap.registerPlugin(ScrollSmoother);
    return ScrollSmoother;
  });
  return smootherClass;
}
