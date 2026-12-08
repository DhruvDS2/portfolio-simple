"use client";

import { useCallback, useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { site } from "@content/site";
import { filledLinks, hasMedia } from "@/lib/content";
import { dur, ease, lerp, prefersReducedMotion, registerGsap, scrollToTarget, stagger, useMagnetic, useReducedMotion, withScrollTrigger } from "@/lib/motion";
import { closeNav, toggleNav, useNav } from "@/lib/nav";
import { sections, type SectionId } from "@/lib/sections";
import { readToken } from "@/lib/tokens";
import { useTransitionNav } from "@/lib/transition";
import { afterPreloader } from "@/components/intro/preloader";
import { LocatedChip } from "./LocatedChip";
import { MagneticLink } from "./MagneticLink";
import { pillBox } from "./pill";
import { useActiveSection } from "./useActiveSection";
import n from "./nav.module.css";

const PANEL_ID = "site-nav";
const SOCIALS = ["GitHub", "LinkedIn", "X"];
const secondary = filledLinks([
  ...(hasMedia(site.resumePath) ? [{ label: site.ui.resume, href: site.resumePath }] : []),
  ...SOCIALS.flatMap((label) => site.socials.filter((s) => s.label === label)),
]);

const hidden = { opacity: 0, visibility: "hidden" } as const;
const offstage = { transform: "translate3d(100%,0,0)", visibility: "hidden" } as const;
const transparent = { opacity: 0 } as const;

const plainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

const nudge = "inline-block transition-[color,translate] duration-(--t-fast) ease-(--ease) group-hover:translate-x-1 group-hover:text-accent";

// The grounds the bar goes dark over: the navy hero (no section yet) and Say hi, and ink Experience.
const DARK_GROUNDS: Partial<Record<string, "navy" | "ink">> = { intro: "navy", experience: "ink", hi: "navy" };

// FINAL-RUN lane C: on desktop the glass pill carries the links and SAY HI, always visible. On phones "Dhruv" + the Menu
// button open the side panel. Pill labels, scrim and panel all follow one lerped value
// (--nav-lerp), so opening or closing mid-way turns around from wherever it is. Links stagger in and out on GSAP.
// The pill pops in once per page load (--ease-pop, the site's only bounce) and is magnetic with the accent fill.
// The bar takes the tone of the ground under its own middle, not the section at the viewport centre that the links mark.
export function Nav() {
  const { open } = useNav();
  const pathname = usePathname();
  const home = pathname === "/";
  const active = useActiveSection();
  const navigate = useTransitionNav();
  const reduced = useReducedMotion();
  const bar = useRef<HTMLDivElement>(null);
  const barMiddle = useCallback(() => {
    const box = bar.current?.getBoundingClientRect();
    return box ? box.top + box.height / 2 : 0;
  }, []);
  const ground = useActiveSection(barMiddle) ?? "intro";
  const pill = useRef<HTMLButtonElement>(null);
  const pillLabel = useRef<HTMLSpanElement>(null);
  const menuLabel = useRef<HTMLSpanElement>(null);
  const closeLabel = useRef<HTMLSpanElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const drive = useRef<(target: number) => void>(() => {});
  const wasOpen = useRef(false);
  const timing = useRef({ slide: 0, enterDur: 0, exitDur: 0, stagger: 0, ease: "none" });
  useMagnetic(pill, pillLabel);

  // First load: the pill scales in over --t-pop on --ease-pop once the preloader uncovers the page.
  useEffect(() => {
    const el = pill.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      el.dataset.in = "";
      return;
    }
    registerGsap();
    return afterPreloader(() => {
      gsap.set(el, { scale: 0, willChange: "transform" });
      el.dataset.in = "";
      gsap.to(el, { scale: 1, duration: dur.tPop, ease: ease.pop, onComplete: () => void (el.style.willChange = "") });
    }, dur.hero * 3);
  }, []);

  // Fast scrolling swaps the glass blur for the solid fill (data-fast, flipped only when the state changes). The blur comes
  // back a beat after the last fast update, which also covers onUpdate going quiet once the page stops.
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    registerGsap();
    const fastAt = parseFloat(readToken("--topnav-fast")) || 1500;
    let isFast = false;
    const set = (fast: boolean) => {
      if (fast === isFast) return;
      isFast = fast;
      if (fast) el.dataset.fast = "";
      else delete el.dataset.fast;
    };
    const settle = gsap.delayedCall(0.25, () => set(false)).pause();
    const stop = withScrollTrigger((ST) => {
      const t = ST.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
          if (Math.abs(self.getVelocity()) <= fastAt) return;
          set(true);
          settle.restart(true);
        },
      });
      return () => t.kill();
    });
    return () => {
      stop();
      settle.kill();
      delete el.dataset.fast;
    };
  }, []);

  // Token reads go through getComputedStyle, which would force a style recalc inside the click; read them up front.
  useEffect(() => {
    registerGsap();
    timing.current = {
      slide: reduced ? 0 : parseFloat(readToken("--nav-slide")) || 0,
      enterDur: reduced ? dur.tSmooth : dur.tSlow,
      exitDur: dur.tBase,
      stagger: stagger.nav,
      ease: ease.v2,
    };
    if (!wasOpen.current) gsap.set(panel.current?.querySelectorAll("[data-nav-item]") ?? [], { y: timing.current.slide, opacity: 0 });
  }, [reduced]);

  useEffect(() => {
    const p = panel.current;
    const s = scrim.current;
    const m = menuLabel.current;
    const c = closeLabel.current;
    if (!p || !s || !m || !c) return;
    const state = { v: 0, target: 0, factor: lerp.nav, reduced: prefersReducedMotion(), running: false };

    const render = () => {
      const { v } = state;
      p.style.transform = state.reduced ? "none" : `translate3d(${(1 - v) * 100}%,0,0)`;
      p.style.opacity = state.reduced ? String(v) : "";
      s.style.opacity = String(v);
      m.style.opacity = String(clamp01(1 - 2 * v));
      c.style.opacity = String(clamp01(2 * v - 1));
    };
    const stop = () => {
      gsap.ticker.remove(tick);
      state.running = false;
      p.style.willChange = "";
      s.style.willChange = "";
      if (state.v === 0) p.style.visibility = s.style.visibility = "hidden";
    };
    const tick = () => {
      const f = 1 - Math.pow(1 - state.factor, gsap.ticker.deltaRatio(60));
      state.v += (state.target - state.v) * f;
      if (Math.abs(state.target - state.v) < 0.001) state.v = state.target;
      render();
      if (state.v === state.target) stop();
    };
    drive.current = (target) => {
      state.target = target;
      state.reduced = prefersReducedMotion();
      if (target > 0) p.style.visibility = s.style.visibility = "visible";
      if (state.running || state.v === target) return;
      state.running = true;
      p.style.willChange = state.reduced ? "opacity" : "transform";
      s.style.willChange = "opacity";
      gsap.ticker.add(tick);
    };
    return () => {
      gsap.ticker.remove(tick);
      drive.current = () => {};
    };
  }, []);

  useEffect(() => {
    const p = panel.current;
    if (!p) return;
    drive.current(open ? 1 : 0);
    const first = !wasOpen.current && !open;
    if (wasOpen.current && !open) pill.current?.focus({ preventScroll: true });
    wasOpen.current = open;
    if (first) return;

    const items = p.querySelectorAll("[data-nav-item]");
    const t = timing.current;
    if (open) {
      gsap.to(items, { y: 0, opacity: 1, duration: t.enterDur, ease: t.ease, stagger: t.stagger, delay: t.stagger * 2, overwrite: true });
    } else {
      gsap.to(items, {
        y: t.slide,
        opacity: 0,
        duration: t.exitDur,
        ease: t.ease,
        stagger: { each: t.stagger / 2, from: "end" },
        overwrite: true,
      });
    }
  }, [open]);

  // While open: Esc closes and Tab cycles through the pill and the panel.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return closeNav();
      if (e.key !== "Tab" || !pill.current || !panel.current) return;
      const ring = [pill.current, ...panel.current.querySelectorAll<HTMLElement>("a[href], button")];
      const i = ring.indexOf(document.activeElement as HTMLElement);
      const n = ring.length;
      e.preventDefault();
      ring[e.shiftKey ? (i <= 0 ? n - 1 : i - 1) : (i + 1) % n].focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    closeNav();
  }, [pathname]);

  const go = (e: MouseEvent<HTMLAnchorElement>, id: SectionId) => {
    if (!plainClick(e)) return;
    e.preventDefault();
    closeNav();
    if (!home) navigate(`/#${id}`);
    else scrollToTarget(`#${id}`);
  };

  const hi = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!plainClick(e)) return;
    e.preventDefault();
    closeNav();
    if (!home) navigate(`/#hi`);
    else scrollToTarget("#hi");
  };
  const brand = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!plainClick(e)) return;
    e.preventDefault();
    if (!home) navigate("/");
    else scrollToTarget(0);
  };

  return (
    <>
      <div ref={scrim} aria-hidden="true" onClick={closeNav} style={hidden} className="fixed inset-0 z-(--z-header) bg-scrim desktop:hidden" />
      <nav
        ref={panel}
        id={PANEL_ID}
        aria-label={site.ui.menu}
        inert={!open}
        data-scheme="dark"
        style={offstage}
        className="fixed inset-y-0 right-0 z-(--z-header) flex w-full flex-col overflow-y-auto overscroll-contain bg-nav-bg px-gutter pt-9 pb-6 text-nav-text desktop:hidden"
      >
        <ul className="flex flex-col gap-2">
          {sections.map((s) => (
            <li key={s.id} data-nav-item>
              <a
                href={s.href}
                onClick={(e) => go(e, s.id)}
                aria-current={active === s.id ? "location" : undefined}
                className="group inline-flex"
              >
                <span className={`${nudge} font-sans text-h2 leading-heading font-medium tracking-display ${active === s.id ? "text-accent" : ""}`}>
                  {s.label}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-auto pt-7">
          <hr data-nav-item className="mb-5 border-line" />
          <ul className="flex flex-col gap-2 font-mono text-label uppercase tracking-label">
            {secondary.map((l) => (
              <li key={l.href} data-nav-item>
                <MagneticLink href={l.href}>{l.label}</MagneticLink>
              </li>
            ))}
          </ul>
        </div>
      </nav>
      <div
        ref={bar}
        data-dark={DARK_GROUNDS[ground]}
        style={{ "--bar-ground": `var(--bg-${ground})` } as CSSProperties}
        className={n.bar}
      >
        <a href="/" onClick={brand} className={n.brand}>
          {site.ui.brand}
        </a>
        <ul className="hidden items-center gap-6 desktop:flex">
          {sections
            .filter((x) => x.id !== "hi")
            .map((x) => (
              <li key={x.id}>
                <a
                  href={x.href}
                  onClick={(e) => go(e, x.id)}
                  aria-current={active === x.id ? "location" : undefined}
                  className={`${n.link} font-mono text-label leading-body font-semibold uppercase`}
                >
                  {x.label}
                </a>
              </li>
            ))}
        </ul>
        {active && (
          <span key={active} aria-hidden="true" className={`${n.current} font-mono text-label leading-body font-semibold uppercase desktop:hidden`}>
            {site.ui.sections[active]}
          </span>
        )}
        <LocatedChip />
        <a href="/#hi" onClick={hi} className={`${n.hi} hidden font-mono text-label leading-body font-semibold uppercase desktop:inline-block`}>
          {site.ui.sections.hi}
        </a>
        <button
          ref={pill}
          type="button"
          aria-expanded={open}
          aria-controls={PANEL_ID}
          onClick={toggleNav}
          className={`${pillBox} ${n.pill} group/pill relative isolate cursor-pointer overflow-hidden bg-nav-bg text-nav-text focus-visible:outline-(--bar-accent) desktop:hidden`}
        >
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-pill border border-line" />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[-10%] top-0 -z-1 aspect-square translate-y-[76%] rounded-full bg-accent transition-transform duration-(--t-smooth) ease-(--ease) group-hover/pill:translate-y-[-20%] group-focus-visible/pill:translate-y-[-20%] motion-reduce:transition-none"
          />
          <span ref={pillLabel} aria-hidden="true" className="relative grid">
            <span ref={menuLabel} className="col-start-1 row-start-1 text-center">
              {site.ui.menu}
            </span>
            <span ref={closeLabel} style={transparent} className="col-start-1 row-start-1 text-center">
              {site.ui.close}
            </span>
          </span>
          <span className="sr-only">{open ? site.ui.close : site.ui.menu}</span>
        </button>
      </div>
    </>
  );
}
