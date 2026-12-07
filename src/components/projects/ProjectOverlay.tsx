"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { site } from "@content/site";
import { DESKTOP_QUERY, deckAnchorId } from "@/lib/constants";
import { prefersReducedMotion, registerGsap, scrollToTarget } from "@/lib/motion";
import { lockScroll } from "@/lib/scroll";
import { readToken, tokenSeconds } from "@/lib/tokens";
import { allPanels, slugOf } from "./data";
import { closeProject, takeTapped } from "./panel-url";
import { ProjectDemo } from "./visuals";
import css from "./overlay.module.css";

// The open project; the URL is its state (panel-url.ts). A full-screen layer in the card's tone, rendered on <body>
// (outside the smoother), opens out of the card's rect while the deck behind shrinks under a black shade; its content
// then fades up group by group. It scrolls natively inside while the page holds still (lockScroll). Closing fades the
// content, clips the layer back into the card and restores the deck, so the page is exactly where it was.

const panels = allPanels();
const READY_CAP = 2500; // ms a project opened from its URL waits for its card before opening anyway

const eases = new Map<string, string>();
function tokenEase(name: string): string {
  const known = eases.get(name);
  if (known) return known;
  const [a, b, c, d] = (readToken(name).match(/-?[\d.]+/g) ?? []).map(Number);
  const id = `overlay${name}`;
  CustomEase.create(id, `M0,0 C${a},${b} ${c},${d} 1,1`);
  eases.set(name, id);
  return id;
}

const cardOf = (slug: string) => document.querySelector<HTMLElement>(`[data-deck-card][data-slug="${slug}"]`);
const lensParts = () => ({
  lens: document.querySelector<HTMLElement>("[data-deck-lens]"),
  shade: document.querySelector<HTMLElement>("[data-deck-lens-shade]"),
});

// The card's rect as clip-path, in the layer's own box.
function clipOf(r: DOMRect, layer: HTMLElement): string {
  const radius = parseFloat(readToken("--deck-radius")) || 0;
  return `inset(${r.top}px ${layer.clientWidth - r.right}px ${layer.clientHeight - r.bottom}px ${r.left}px round ${radius}px)`;
}
const FULL = "inset(0px 0px 0px 0px round 0px)";

// The card's rect with the deck at rest (the lens may be scaled down behind the open layer).
function restingRect(card: HTMLElement): DOMRect {
  const { lens } = lensParts();
  if (!lens) return card.getBoundingClientRect();
  const scale = gsap.getProperty(lens, "scale") as number;
  gsap.set(lens, { scale: 1 });
  const r = card.getBoundingClientRect();
  gsap.set(lens, { scale });
  return r;
}

// The deck (or a list) is live, the preloader is gone and the card sits on screen: at its step in the deck.
function cardReady(slug: string): boolean {
  if (document.documentElement.dataset.preloader === "running") return false;
  const mode = document.getElementById("projects")?.dataset.mode;
  const step = document.getElementById(deckAnchorId(slug))?.getBoundingClientRect();
  const card = cardOf(slug)?.getBoundingClientRect();
  if (!mode || !step || !card) return false;
  return mode !== "deck" ? card.bottom > 0 && card.top < window.innerHeight : Math.abs(step.top) < 2;
}

function focusables(el: HTMLElement): HTMLElement[] {
  return [...el.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), video[controls], [tabindex]:not([tabindex='-1'])")];
}

// Focus back on the card's link without moving the page: the smoother's focus handler scrolls a focused deck card to
// its own step unless the card carries no step id, so the id is lifted for the (synchronous) focus event.
function focusCard(slug: string) {
  const card = cardOf(slug);
  const link = card?.querySelector<HTMLElement>("a[href^='/projects/']");
  if (!card || !link) return;
  const step = card.dataset.deckStep;
  delete card.dataset.deckStep;
  link.focus({ preventScroll: true });
  if (step) card.dataset.deckStep = step;
}

export function ProjectOverlay() {
  const target = slugOf(usePathname());
  const [slug, setSlug] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [opened, setOpened] = useState<string | null>(null); // the project whose expand has finished: its demo plays
  const layer = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const closing = useRef(false);
  const held = useRef(false);

  useEffect(() => setMounted(true), []);

  // Puts the page back the way it was before `s` opened: the deck at rest, the page scrolling, focus on the card.
  const settle = (s: string) => {
    const { lens, shade } = lensParts();
    if (lens) gsap.set(lens, { clearProps: "transform,transformOrigin,willChange" });
    if (shade) gsap.set(shade, { clearProps: "opacity,willChange" });
    const el = layer.current;
    if (!el || el.contains(document.activeElement) || document.activeElement === document.body) focusCard(s);
    lockScroll(false);
  };

  const close = () => {
    const s = slug;
    const el = layer.current;
    if (!s || !el || closing.current) return;
    closing.current = true;
    tl.current?.kill();
    setOpened(null);
    el.style.pointerEvents = "none";
    const done = () => {
      settle(s);
      closing.current = false;
      setSlug(null);
    };
    const card = cardOf(s);
    const items = el.querySelectorAll("[data-overlay-item]");
    const out = tokenSeconds("--overlay-fade-out");
    if (prefersReducedMotion() || !card) {
      tl.current = gsap.timeline({ onComplete: done }).to(el, { opacity: 0, duration: out, ease: "none" });
      return;
    }
    const d = tokenSeconds("--overlay-close");
    const easing = tokenEase("--overlay-ease");
    const { lens, shade } = lensParts();
    el.style.willChange = "clip-path";
    tl.current = gsap
      .timeline({ onComplete: done })
      .to(items, { opacity: 0, duration: out, ease: "none" }, 0)
      .fromTo(el, { clipPath: FULL }, { clipPath: clipOf(restingRect(card), el), duration: d, ease: easing, immediateRender: false }, out)
      .to(lens, { scale: 1, duration: d, ease: easing }, out)
      .to(shade, { opacity: 0, duration: d, ease: easing }, out);
  };

  // The URL decides; switching straight to another project finishes the current one at once.
  useEffect(() => {
    if (target === slug) return;
    if (target && slug) {
      tl.current?.kill();
      settle(slug);
      closing.current = false;
      setSlug(target);
    } else if (target) setSlug(target);
    else close();
  }, [target, slug]);

  useLayoutEffect(() => {
    const s = slug;
    const el = layer.current;
    if (!s || !el) return;
    registerGsap();
    const started = performance.now();
    let jumped = false;
    const wasTapped = takeTapped(s);

    const begin = () => {
      el.style.visibility = "";
      el.style.pointerEvents = "";
      lockScroll(true);
      held.current = true;
      el.focus({ preventScroll: true });
      const card = cardOf(s);
      const items = el.querySelectorAll<HTMLElement>("[data-overlay-item]");
      const opened = () => {
        el.style.willChange = "";
        setOpened(s);
      };
      const mode = document.getElementById("projects")?.dataset.mode;
      if (prefersReducedMotion() || !card || (mode !== "deck" && mode !== "list")) {
        gsap.set(el, { clipPath: "none" });
        gsap.set(items, { opacity: 1 });
        tl.current = gsap.timeline({ onComplete: opened }).fromTo(el, { opacity: 0 }, { opacity: 1, duration: tokenSeconds("--overlay-fade-out"), ease: "none" });
        return;
      }
      const d = tokenSeconds("--overlay-open");
      const easing = tokenEase("--overlay-ease");
      const item = { duration: tokenSeconds("--overlay-item"), ease: tokenEase("--overlay-item-ease") };
      const from = tokenSeconds("--overlay-item-from");
      const gap = tokenSeconds("--overlay-item-gap");
      const shift = parseFloat(readToken("--reveal-shift")) || 0;
      const { lens, shade } = lensParts();
      el.style.willChange = "clip-path";
      if (lens) lens.style.willChange = "transform";
      // The list is taller than the screen: it shrinks about the screen's middle, as the pinned deck does.
      if (lens && mode === "list") gsap.set(lens, { transformOrigin: `50% ${window.innerHeight / 2 - lens.getBoundingClientRect().top}px` });
      tl.current = gsap
        .timeline({ onComplete: opened })
        .fromTo(el, { clipPath: clipOf(card.getBoundingClientRect(), el) }, { clipPath: FULL, duration: d, ease: easing }, 0)
        .to(lens, { scale: parseFloat(readToken("--overlay-deck-scale")) || 1, duration: d, ease: easing }, 0)
        .to(shade, { opacity: parseFloat(readToken("--overlay-deck-dim")) || 0, duration: d, ease: easing }, 0);
      items.forEach((node, i) => {
        const media = "overlayMedia" in node.dataset;
        const start = media ? { opacity: 0, scale: parseFloat(readToken("--overlay-media-from")) || 1 } : { opacity: 0, y: shift };
        tl.current?.fromTo(node, start, { opacity: 1, scale: 1, y: 0, ...item }, from + i * gap);
      });
    };

    // Opened from its URL (a link, a reload, forward): wait for the card at its step, jumping there if it isn't.
    const wait = () => {
      if (cardReady(s) || performance.now() - started > READY_CAP) {
        gsap.ticker.remove(wait);
        return begin();
      }
      if (!jumped && performance.now() - started > READY_CAP / 2) {
        jumped = true;
        const step = document.getElementById(deckAnchorId(s));
        if (step) void scrollToTarget(step, { immediate: true });
      }
    };
    if (wasTapped) begin();
    else {
      el.style.visibility = "hidden";
      gsap.ticker.add(wait);
    }
    return () => gsap.ticker.remove(wait);
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") closeProject();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [slug]);

  useEffect(
    () => () => {
      tl.current?.kill();
      if (held.current) lockScroll(false);
    },
    [],
  );

  const trap = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !layer.current) return;
    const list = focusables(layer.current);
    if (!list.length) return;
    const first = list[0];
    const last = list[list.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === layer.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  if (!mounted || !slug) return null;
  const i = panels.findIndex((c) => c.slug === slug);
  const p = panels[i];
  const ui = site.ui.projects;
  const links = [
    p.repo ? { label: ui.github, href: p.repo } : null,
    p.devpost ? { label: ui.devpost, href: p.devpost } : null,
    p.demoUrl ? { label: ui.liveDemo, href: p.demoUrl } : null,
  ].filter((l): l is { label: string; href: string } => l !== null);

  return createPortal(
    <div
      ref={layer}
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-title"
      tabIndex={-1}
      data-project-overlay={slug}
      onKeyDown={trap}
      className={css.overlay}
      style={{ "--tone": `var(--tone-${i + 1})`, clipPath: FULL } as CSSProperties}
    >
      <div data-scroll-contain className={css.scroll}>
        <div className={css.body}>
          <div data-overlay-item data-overlay-media className={p.visual ? undefined : css.media}>
            {p.visual ? (
              <ProjectDemo key={slug} name={p.visual} clip={p.clip} tile={p.building && !p.clip ? p.tile : undefined} open={opened === slug} />
            ) : p.poster ? (
              <Image src={p.poster} alt={p.alt} fill sizes={`${DESKTOP_QUERY} 880px, 100vw`} className="object-cover" />
            ) : (
              <span className={css.poster}>{p.title}</span>
            )}
          </div>
          <div data-overlay-item>
            <h2 id="project-title" className={css.title}>
              {p.title}
              {p.building && <span className={css.pill}>{ui.building}</span>}
            </h2>
            {p.subtitle && <p className={css.sub}>{p.subtitle}</p>}
          </div>
          {(p.meta.length > 0 || p.paragraphs.length > 0) && (
            <div data-overlay-item className={css.about}>
              {p.meta.length > 0 && (
                <dl className={css.meta}>
                  {p.meta.map((m) => (
                    <div key={m.label}>
                      <dt className={css.metaLabel}>{m.label}</dt>
                      <dd>{m.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {p.paragraphs.map((text) => (
                <p key={text} className={css.para}>
                  {text}
                </p>
              ))}
            </div>
          )}
          {links.length > 0 && (
            <p data-overlay-item className={css.links}>
              {links.map((l, n) => (
                <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" data-cursor="open" className={n === 0 ? `${css.btn} ${css.solid}` : css.btn}>
                  {l.label} <span aria-hidden="true">↗</span>
                </a>
              ))}
            </p>
          )}
        </div>
      </div>
      <button data-overlay-item type="button" aria-label={ui.closeCard} onClick={closeProject} className={css.close}>
        <span aria-hidden="true">✕</span>
      </button>
    </div>,
    document.body,
  );
}
