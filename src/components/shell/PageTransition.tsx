"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { gsap } from "gsap";
import { site } from "@content/site";
import { afterFrames, dur, ease, prefersReducedMotion, registerGsap } from "@/lib/motion";
import { scrollToSection } from "@/lib/nav";
import { isSectionId, type SectionId } from "@/lib/sections";
import { titleFor, useRegisterTransition, type Navigate } from "@/lib/transition";

const BELOW = "inset(100% 0% 0% 0%)";
const FULL = "inset(0% 0% 0% 0%)";
const ABOVE = "inset(0% 0% 100% 0%)";
const hiddenStyle = { clipPath: BELOW, visibility: "hidden" } as const;
// If the new route never reports in (failed fetch, redirect), uncover the page anyway. Not a motion value.
const ROUTE_TIMEOUT = 3000;

function sectionOf(href: string): SectionId | null {
  const hash = href.split("#")[1] ?? "";
  return isSectionId(hash) ? hash : null;
}

// The wipe is painted in the ground the visitor lands on: a section's ground for /#section, the intro's for /,
// the case-study ground for /projects/[slug].
function groundFor(path: string, section: SectionId | null): string {
  if (section) return `var(--bg-${section})`;
  if (path.startsWith("/projects/")) return "var(--page-bg-projects)";
  return "var(--bg-intro)";
}

// While the wipe covers the screen nothing underneath should scroll; afterwards, the input stream that started the move
// (trackpad momentum from the pull-back gesture) is swallowed until it pauses for --dur-base.
function swallowScroll(): () => void {
  let releasing = false;
  let last = performance.now();
  const gap = () => dur.base * 1000;
  const capture = { capture: true } as const;
  const stop = (e: Event) => {
    const now = performance.now();
    if (releasing && now - last > gap()) return off();
    last = now;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  const off = () => {
    window.removeEventListener("wheel", stop, capture);
    window.removeEventListener("touchmove", stop, capture);
  };
  window.addEventListener("wheel", stop, { capture: true, passive: false });
  window.addEventListener("touchmove", stop, { capture: true, passive: false });
  return () => {
    releasing = true;
    if (performance.now() - last > gap()) off();
  };
}

// Real route changes (to and from case studies) get a colour wipe in the destination's ground. A link to a section of
// the page you are on just scrolls there. ScrollProvider lands on the #section once the new route has laid out.
export function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const panel = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLParagraphElement>(null);
  const busy = useRef(false);
  const arrival = useRef<{ path: string; done: () => void } | null>(null);
  const fallback = useRef(0);

  // Runs `next` once `path` is the live route and the shell has landed the scroll (two frames later).
  const arriveAt = useCallback((path: string, next: () => void) => {
    let called = false;
    const done = () => {
      if (called) return;
      called = true;
      clearTimeout(fallback.current);
      arrival.current = null;
      afterFrames(2, next);
    };
    if (window.location.pathname === path) return done();
    arrival.current = { path, done };
    fallback.current = window.setTimeout(done, ROUTE_TIMEOUT);
  }, []);

  const leave = useCallback((then: () => void) => {
    const half = dur.panel / 2;
    gsap
      .timeline({
        onComplete: () => {
          gsap.set(panel.current, { visibility: "hidden", clipPath: BELOW });
          busy.current = false;
          then();
        },
      })
      .to(label.current, { yPercent: -100, opacity: 0, duration: half, ease: ease.inOut }, 0)
      .fromTo(panel.current, { clipPath: FULL }, { clipPath: ABOVE, duration: half, ease: ease.inOut }, 0);
  }, []);

  const wipe = useCallback(
    (href: string, path: string, title: string) => {
      const el = panel.current;
      if (!el || !label.current) return;
      busy.current = true;
      const release = path === "/" ? swallowScroll() : () => {};
      const section = sectionOf(href);
      label.current.textContent = title;
      el.style.background = groundFor(path, section);
      const half = dur.panel / 2;
      gsap.set(el, { visibility: "visible" });
      gsap
        .timeline({
          onComplete: () => {
            arriveAt(path, () => leave(release));
            router.push(href);
          },
        })
        .fromTo(el, { clipPath: BELOW }, { clipPath: FULL, duration: half, ease: ease.inOut }, 0)
        .fromTo(label.current, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: half, ease: ease.out }, 0);
    },
    [router, arriveAt, leave],
  );

  const handler = useCallback<Navigate>(
    (href, title) => {
      if (busy.current) return;
      const path = href.split(/[?#]/)[0] || "/";
      const section = sectionOf(href);
      if (path === window.location.pathname) {
        if (section) scrollToSection(section);
        else if (href !== path) router.push(href);
        return;
      }
      if (prefersReducedMotion() || !panel.current) {
        router.push(href);
        return;
      }
      registerGsap();
      router.prefetch(href);
      wipe(href, path, section ? site.ui.sections[section] : (title ?? titleFor(href)));
    },
    [router, wipe],
  );

  useRegisterTransition(handler);

  useEffect(() => {
    if (arrival.current && pathname === arrival.current.path) arrival.current.done();
  }, [pathname]);

  useEffect(() => () => clearTimeout(fallback.current), []);

  return (
    <div
      ref={panel}
      data-page-transition
      data-scheme="dark"
      aria-hidden="true"
      style={hiddenStyle}
      className="fixed inset-0 z-(--z-transition) flex items-center justify-center overflow-hidden bg-bg"
    >
      <p ref={label} className="font-mono text-small uppercase tracking-label text-text" />
    </div>
  );
}
