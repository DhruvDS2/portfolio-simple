"use client";

import { gsap } from "gsap";
import NextLink from "next/link";
import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { site } from "@content/site";
import { Emph } from "@/components/ui/Emph";
import { DECK_TRIGGER_ID, deckAnchorId } from "@/lib/constants";
import { isFilled } from "@/lib/content";
import { getSmoother, stageSnap, useReducedMotion, withScrollTrigger } from "@/lib/motion";
import { readToken } from "@/lib/tokens";
import { Globe } from "@/components/ornament/Globe";
import { allCards, type Card } from "./data";
import { openProject } from "./panel-url";
import { ProjectDemo } from "./visuals";
import css from "./deck.module.css";

const cards = allCards();
const N = cards.length;
const REST_MS = 400;
const STEPS = N + 2; // N cards, the GitHub hold, the sheet into Experience
const ui = site.ui.projects;
const github = site.socials.find((s) => s.label === "GitHub")?.href;
const STEP_IDS = [...cards.map((c) => c.slug), "github"].map(deckAnchorId); // steps 1…N + 1

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const num = (name: string) => parseFloat(readToken(name));

// #projects is a stacked deck: one pinned ScrollTrigger (id DECK_TRIGGER_ID, its start is step 0) whose progress runs
// over N + 2 steps. Card k rises over step k and then stacks back under the next ones; the GitHub pill fades in over
// step N + 1; over the last step the Experience panel slides up over the last card as a sheet and lands exactly where
// the pin lets go, where the Experience rows begin: clipped to an inset with round top corners that eases to square as
// it lands, while the last card scales, lifts and darkens under it and the Experience heading and rows fade up in turn. Over the screen before the pin (About fading out) the heading rises
// into place and card 1 starts rising. Everything is a function of the scroll position, so reverse plays it back
// exactly. Sizes are read in px once per refresh (a touch screen re-reads them only when its width changes, never for
// the address bar). Between gestures the page settles on a whole step (stageSnap). Once the reader is past it the deck
// collapses into an unpinned list (data-mode="list") of its own height until the section is below the screen again.
// Reduced motion and no JS: a list.
export function Projects() {
  const reduced = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const dots = useRef<HTMLDivElement>(null);
  const tap = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLElement | null)[]>([]);
  const anchors = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const rootEl = root.current;
    const stageEl = stage.current;
    const headEl = head.current;
    const dotsEl = dots.current;
    if (!rootEl || !stageEl || !headEl || !dotsEl) return;
    const els = items.current.filter((el): el is HTMLElement => !!el);
    const marks = anchors.current.filter((el): el is HTMLSpanElement => !!el);
    const place = () => {
      const top = rootEl.getBoundingClientRect().top;
      [...els, tap.current].forEach((el, i) => el && (marks[i].style.top = `${Math.round(el.getBoundingClientRect().top - top)}px`));
    };

    if (reduced) {
      rootEl.dataset.mode = "flow";
      return withScrollTrigger((ST) => {
        place();
        ST.addEventListener("refresh", place);
        return () => {
          ST.removeEventListener("refresh", place);
          delete rootEl.dataset.mode;
        };
      });
    }

    const sheet = document.querySelector<HTMLElement>('[data-panel="experience"]');
    const fades = sheet ? [...sheet.querySelectorAll<HTMLElement>("#experience > header > *, #experience > div > ol > li")] : [];
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const m = { W: 0, H: 0, Hl: 0, step: 0, D: 0, headTop: 0, headH: 0 };
    const k = { gap: 0, front: 0, ghBottom: 0, sy: 0, ss: 0, sd: 0, smax: 3, hs: 0, rise: 0, shift: 0, inset: 0, radius: 0, cardScale: 1, cardLift: 0, cardDim: 0, fadeY: 0, stagger: 0 };
    let clipEase = (t: number) => t;
    let cardEase = (t: number) => t;
    let mode: "deck" | "list" = "deck";
    let start = 0;
    let active = -1;
    let clipped = "-";
    let tapOn: boolean | null = null;
    const shades = els.map((el) => el.querySelector<HTMLElement>(`.${css.shade}`));
    const shown = els.map(() => ({ transform: "", dim: "" }));
    const fadeShown = fades.map(() => ({ transform: "-", opacity: "-" }));
    const last = { head: "", tap: "", sheet: "" };

    const measure = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (!m.H || w !== m.W || (h !== m.H && !touch)) {
        const probe = document.createElement("div");
        probe.style.cssText = "position:absolute;top:0;width:0;height:100lvh;visibility:hidden";
        rootEl.append(probe);
        const lvh = probe.offsetHeight;
        probe.remove();
        m.W = w;
        m.H = h;
        m.Hl = Math.max(h, lvh);
        m.step = Math.round((num("--deck-step") || 0.8) * h);
        m.D = m.step * STEPS;
        rootEl.style.setProperty("--deck-h", `${m.H}px`);
        rootEl.style.setProperty("--deck-hl", `${m.Hl}px`);
        if (mode === "deck") {
          rootEl.style.height = `${m.D}px`;
          marks.forEach((el, i) => (el.style.top = `${(i + 1) * m.step}px`));
        }
      }
      if (mode === "list") return;
      m.headTop = headEl.offsetTop;
      m.headH = headEl.offsetHeight;
      // A card ends clear of the GitHub pill below it (short phones).
      const front = m.headTop + m.headH * k.hs + k.gap + k.front;
      const below = (tap.current?.offsetHeight ?? 0) + k.ghBottom + k.gap;
      rootEl.style.setProperty("--deck-card-max", `${Math.floor(m.H - front - below)}px`);
    };

    const readTokens = () => {
      Object.assign(k, {
        gap: num("--deck-edge-gap"),
        front: num("--deck-front-y"),
        ghBottom: num("--gh-bottom"),
        sy: num("--deck-stack-y"),
        ss: num("--deck-stack-scale"),
        sd: num("--deck-stack-dim"),
        smax: num("--deck-stack-max") || 3,
        hs: num("--deck-head-scale"),
        rise: num("--deck-head-rise"),
        shift: num("--reveal-shift"),
        inset: num("--sheet-inset"),
        radius: num("--sheet-radius"),
        cardScale: num("--sheet-card-scale"),
        cardLift: num("--sheet-card-lift"),
        cardDim: num("--sheet-card-dim"),
        fadeY: num("--sheet-fade-y"),
        stagger: num("--sheet-fade-stagger"),
      });
      clipEase = gsap.parseEase(readToken("--sheet-clip-ease") || "power4.out");
      cardEase = gsap.parseEase(readToken("--sheet-card-ease") || "sine.inOut");
    };

    const write = (el: HTMLElement, key: keyof typeof last, prop: "transform" | "opacity", value: string) => {
      if (last[key] === value) return;
      last[key] = value;
      el.style[prop] = value;
    };

    // `p` is the scroll in deck steps from the pin's start: -1 screen before it, N + 2 at its end. Every card rises
    // over its own step, card 1 over that screen and step 1 together: on the screen, from its bottom edge, while the
    // stage itself is still scrolling up (`lag`), and never above its resting place under the heading.
    const render = (scroll: number) => {
      const pre = m.H / m.step;
      const p = Math.min(STEPS, Math.max(-pre, (scroll - start) / m.step));
      const rise = k.rise * (1 - easeInOutCubic(clamp01((p + pre) / pre)));
      const hs = 1 - (1 - k.hs) * easeInOutCubic(clamp01(p));
      write(headEl, "head", "transform", `translate3d(0,${rise.toFixed(2)}px,0) scale(${hs.toFixed(4)})`);
      const front = m.headTop + rise + m.headH * hs + k.gap + k.front;

      const pos = Math.min(p, N);
      // The last step, as the sheet's own travel from the screen's bottom edge to its top: every effect of the step runs on it.
      const travel = easeInOutCubic(clamp01(p - N - 1));
      const c = cardEase(travel);
      els.forEach((el, i) => {
        const d = pos - (i + 1);
        let y: number;
        let s = 1;
        let dim = 0;
        if (d > 0) {
          const dd = Math.min(d, k.smax);
          y = front - dd * k.sy;
          s = 1 - dd * k.ss;
          dim = dd * k.sd;
        } else {
          const arrive = i === 0 ? clamp01((p + pre) / (1 + pre)) : clamp01(d + 1);
          const lag = i === 0 ? Math.max(0, -p) * m.step : 0;
          y = Math.max(front, front + (m.H - front) * (1 - easeInOutCubic(arrive)) - lag);
        }
        if (i === N - 1 && c > 0) {
          y -= k.cardLift * c;
          s *= 1 - (1 - k.cardScale) * c;
          dim += k.cardDim * c;
        }
        const transform = `translate3d(0,${y.toFixed(2)}px,0) scale(${s.toFixed(4)})`;
        const was = shown[i];
        if (transform !== was.transform) el.style.transform = was.transform = transform;
        const shade = shades[i];
        const o = dim.toFixed(4);
        if (shade && o !== was.dim) shade.style.opacity = was.dim = o;
      });

      const now = Math.min(N, Math.max(1, Math.round(pos))) - 1;
      if (now !== active) {
        active = now;
        dotsEl.dataset.active = String(now);
      }

      if (tap.current) {
        const g = easeInOutCubic(clamp01(p - N));
        write(tap.current, "tap", "opacity", g.toFixed(4));
        tap.current.style.transform = `translate3d(0,${(k.shift * (1 - g)).toFixed(2)}px,0)`;
        if (tapOn !== g > 0.5) {
          tapOn = g > 0.5;
          tap.current.style.pointerEvents = tapOn ? "auto" : "none";
        }
      }

      if (!sheet) return;
      // The sheet's own place in the page is the pin's end (its top meets the viewport's top as the pin lets go);
      // the offset holds it below the screen until the last step, then eases it to that place.
      const natural = m.D - p * m.step;
      const want = travel > 0 ? (1 - travel) * m.Hl : Math.max(m.Hl, natural);
      const dy = want - natural;
      write(sheet, "sheet", "transform", Math.abs(dy) > 0.01 ? `translate3d(0,${dy.toFixed(2)}px,0)` : "");
      const q = 1 - clipEase(travel);
      const clip = q > 0.0001 ? `inset(0px ${(k.inset * q).toFixed(2)}px 0px round ${(k.radius * q).toFixed(2)}px ${(k.radius * q).toFixed(2)}px 0px 0px)` : "";
      if (clip !== clipped) sheet.style.clipPath = clipped = clip;

      const span = 1 - k.stagger * Math.max(0, fades.length - 1);
      fades.forEach((el, i) => {
        const f = cardEase(clamp01((travel - i * k.stagger) / span));
        const was = fadeShown[i];
        const transform = f < 1 ? `translate3d(0,${(k.fadeY * (1 - f)).toFixed(2)}px,0)` : "";
        const opacity = f < 1 ? f.toFixed(4) : "";
        if (transform !== was.transform) el.style.transform = was.transform = transform;
        if (opacity !== was.opacity) el.style.opacity = was.opacity = opacity;
      });
    };

    return withScrollTrigger((ST) => {
      // Measuring must see the sheet and the heading in their own places, not where the deck is holding them.
      // Mid-refresh the scroll reads a temporary value, so updates wait and the deck renders once it is measured.
      let refreshing = false;
      const reset = () => {
        refreshing = true;
        if (sheet) sheet.style.transform = last.sheet = "";
        headEl.style.transform = last.head = "";
        measure();
      };
      const refreshed = () => {
        refreshing = false;
        if (mode === "list") place();
        swap();
      };
      ST.addEventListener("refreshInit", reset);
      ST.addEventListener("refresh", refreshed);
      rootEl.dataset.mode = "deck";
      if (sheet) sheet.dataset.sheet = "on";
      readTokens();
      measure();
      const update = () => {
        if (refreshing || mode !== "deck") return;
        render(st.scroll());
        snap.moved();
      };
      // ScrollTrigger's own snap stalls ScrollSmoother here.
      const snap = stageSnap(() => (mode === "deck" ? Array.from({ length: STEPS + 1 }, (_, i) => start + i * m.step) : []));
      const st = ST.create({
        id: DECK_TRIGGER_ID,
        trigger: rootEl,
        start: "top top",
        end: () => `+=${m.D}`,
        pin: stageEl,
        pinSpacing: false,
        invalidateOnRefresh: true,
        onUpdate: update,
        onRefresh: (self) => {
          start = self.start;
          if (mode === "deck") render(self.scroll());
        },
        onToggle: (self) => {
          for (const el of els) el.style.willChange = self.isActive ? "transform" : "";
          for (const el of shades) if (el) el.style.willChange = self.isActive ? "opacity" : "";
        },
      });
      // The screen before the pin: same render, driven by the same scroll.
      const enter = ST.create({ trigger: rootEl, start: "top bottom", end: "top top", onUpdate: update });

      const clearDeck = () => {
        for (const el of [...els, ...shades, ...fades, headEl, ...(tap.current ? [tap.current] : [])]) {
          if (!el) continue;
          for (const prop of ["transform", "opacity", "pointer-events", "will-change"]) el.style.removeProperty(prop);
        }
        shown.forEach((s) => (s.transform = s.dim = ""));
        fadeShown.forEach((f) => (f.transform = f.opacity = "-"));
        Object.assign(last, { head: "", tap: "", sheet: "" });
        active = -1;
        clipped = "-";
        tapOn = null;
      };
      // Moves the resting page up by `delta` in one go: the native scroll and the smoothed position together.
      const shift = (delta: number) => {
        const smoother = getSmoother();
        const y = Math.max(0, (smoother ? smoother.scrollTop() : window.scrollY) - delta);
        window.scrollTo({ top: y, behavior: "instant" });
        smoother?.scrollTop(y);
      };
      // Past the deck the section collapses to a plain list. That happens only while the whole section, pinned stage
      // included, is above the screen: the page is shortened by what the section lost and scrolled up by the same
      // amount in the same tick. Back to the deck only while it is below the screen, where nothing visible moves.
      const toList = () => {
        const before = rootEl.offsetHeight;
        mode = "list";
        st.disable();
        clearDeck();
        rootEl.dataset.mode = "list";
        rootEl.style.height = "";
        if (sheet) {
          sheet.style.transform = sheet.style.clipPath = "";
          sheet.style.boxShadow = "none";
        }
        place();
        shift(before - rootEl.offsetHeight);
      };
      const toDeck = () => {
        mode = "deck";
        rootEl.dataset.mode = "deck";
        rootEl.style.height = `${m.D}px`;
        if (sheet) sheet.style.boxShadow = "";
        marks.forEach((el, i) => (el.style.top = `${(i + 1) * m.step}px`));
        measure();
        st.enable();
      };
      let away: ReturnType<typeof ST.create> | null = null;
      // The smoothed page trails the native scroll that ScrollTrigger reads: both must be past the section to swap.
      const wanted = () => (mode === "deck" ? away?.progress === 1 : away?.progress === 0);
      const seen = () => {
        const rect = rootEl.getBoundingClientRect();
        return mode === "deck" ? rect.bottom + m.Hl <= 0 : rect.top >= window.innerHeight;
      };
      // Never inside a ScrollTrigger update: a ticker listener waits until the swap is due. Collapsing the deck moves
      // the page, so it also waits until the page has rested (the native scroll still for REST_MS, the smoothed one
      // caught up with it: no wheel glide or momentum left to carry on from the old position); expanding it changes
      // nothing on screen and goes at once.
      let waiting = false;
      let restAt = Number.NaN;
      let restSince = 0;
      const stop = () => {
        gsap.ticker.remove(due);
        waiting = false;
      };
      function due() {
        if (refreshing) return;
        if (!wanted()) return stop();
        const y = window.scrollY;
        const now = performance.now();
        if (y !== restAt) {
          restAt = y;
          restSince = now;
        }
        const rested = now - restSince >= REST_MS && Math.abs((getSmoother()?.scrollTop() ?? y) - y) < 1.5;
        if (!seen() || (mode === "deck" && !rested)) return;
        stop();
        if (mode === "deck") toList();
        else toDeck();
        ST.refresh();
        ST.update();
      }
      function swap() {
        if (waiting || refreshing || !wanted()) return;
        waiting = true;
        restAt = Number.NaN;
        gsap.ticker.add(due);
      }
      away = ST.create({ trigger: rootEl, start: "top bottom", end: () => `bottom+=${m.Hl} top`, onUpdate: swap });

      start = st.start;
      render(st.scroll());
      ST.refresh();
      return () => {
        ST.removeEventListener("refreshInit", reset);
        ST.removeEventListener("refresh", refreshed);
        snap.kill();
        stop();
        away?.kill();
        enter.kill();
        st.kill();
        clearDeck();
        for (const el of marks) el.style.top = "";
        rootEl.style.removeProperty("--deck-h");
        rootEl.style.removeProperty("--deck-hl");
        rootEl.style.removeProperty("--deck-card-max");
        rootEl.style.height = "";
        delete rootEl.dataset.mode;
        if (sheet) {
          delete sheet.dataset.sheet;
          sheet.style.transform = sheet.style.clipPath = sheet.style.boxShadow = "";
        }
      };
    });
  }, [reduced]);

  return (
    <section
      ref={root}
      id="projects"
      data-section="projects"
      aria-labelledby="projects-title"
      className={css.root}
      style={{ "--deck-n": N } as CSSProperties}
    >
      {STEP_IDS.map((id, i) => (
        <span
          key={id}
          ref={(el) => {
            anchors.current[i] = el;
          }}
          id={id}
          aria-hidden="true"
          className={css.anchor}
        />
      ))}
      <div ref={stage} className={css.stage}>
        <div data-deck-lens className={css.lens}>
          <div className={css.inner}>
            <div ref={head} className={css.head}>
              <div className={css.script}>
                <Globe R={140} r={50} className={css.globe} />
                <h2 id="projects-title" className={css.scriptText}>
                  {ui.title}
                </h2>
              </div>
              <p className={css.title}>
                <Emph text={ui.heading} accent />
              </p>
            </div>
            <div ref={dots} aria-hidden="true" data-active="0" className={css.dots}>
              {cards.map((card) => (
                <span key={card.slug} className={css.dot} />
              ))}
            </div>
            <ol className={css.cards}>
              {cards.map((card, i) => (
                <DeckCard
                  key={card.slug}
                  card={card}
                  index={i}
                  ref={(el) => {
                    items.current[i] = el;
                  }}
                />
              ))}
            </ol>
            {github && isFilled(github) && (
              <div ref={tap} data-deck-step={STEP_IDS[N]} className={css.tap}>
                <a href={github} target="_blank" rel="noopener noreferrer" data-cursor="open" className={css.gh}>
                  <GithubLabel />
                  <span aria-hidden="true" className={css.ghFill}>
                    <span className={css.ghFillInner}>
                      <GithubLabel />
                    </span>
                  </span>
                </a>
              </div>
            )}
          </div>
          <span data-deck-lens-shade aria-hidden="true" className={css.deckShade} />
        </div>
      </div>
    </section>
  );
}

const open = (e: MouseEvent<HTMLAnchorElement>, slug: string) => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  openProject(slug);
};

// Enter follows the link (onClick); Space opens it too, as on a button.
const onKey = (e: KeyboardEvent<HTMLAnchorElement>, slug: string) => {
  if (e.key !== " ") return;
  e.preventDefault();
  openProject(slug);
};

// A solid card. Its name is the link that opens the project, stretched over the whole card; the GitHub link sits above
// it. Hovering anywhere on the card plays its demo (data-demo-host). Each card stacks above the one before (z-index).
function DeckCard({ card, index, ref }: { card: Card; index: number; ref: (el: HTMLElement | null) => void }) {
  const style = { "--tone": `var(--tone-${index + 1}, var(--ink))`, zIndex: index + 1 } as CSSProperties;
  return (
    <li ref={ref} data-deck-card data-demo-host data-deck-step={STEP_IDS[index]} data-slug={card.slug} data-cursor="view" className={css.card} style={style}>
      <div className={css.text}>
        <p className={css.top}>
          <span>{card.kicker}</span>
          {card.stackLine && <span>{card.stackLine}</span>}
        </p>
        <h3 className={css.name}>
          <NextLink
            href={`/projects/${card.slug}`}
            draggable={false}
            onClick={(e) => open(e, card.slug)}
            onKeyDown={(e) => onKey(e, card.slug)}
            className={css.open}
          >
            {card.title}
          </NextLink>
        </h3>
        {card.building && (
          <p className={css.building}>
            <i aria-hidden="true" className={css.live} />
            {ui.building}
          </p>
        )}
        {card.subtitle && <p className={css.sub}>{card.subtitle}</p>}
        {card.oneLiner && <p className={css.hook}>{card.oneLiner}</p>}
        {card.description && <p className={css.desc}>{card.description}</p>}
        {card.stats && (
          <dl className={css.stats}>
            {card.stats.map((stat) => (
              <div key={stat.caption} className={css.stat}>
                <dt className={css.statLabel}>{stat.caption}</dt>
                <dd className={css.statValue}>{stat.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <div aria-hidden="true" className={css.preview}>
        <div className={css.frame}>{card.visual ? <ProjectDemo name={card.visual} clip={card.clip} tile={card.tile} /> : <span className={css.poster}>{card.title}</span>}</div>
      </div>
      <p className={css.foot}>
        <span className={css.hint}>{ui.clickToOpen}</span>
        {card.repo && (
          <a href={card.repo} target="_blank" rel="noopener noreferrer" data-cursor="open" className={css.git}>
            {ui.github} <span aria-hidden="true">↗</span>
          </a>
        )}
        {card.devpost && (
          <a href={card.devpost} target="_blank" rel="noopener noreferrer" data-cursor="open" className={css.git}>
            {ui.devpost} <span aria-hidden="true">↗</span>
          </a>
        )}
      </p>
      <span aria-hidden="true" className={css.shade} />
    </li>
  );
}

function GithubLabel() {
  return (
    <span className={css.ghLabel}>
      <svg viewBox="0 0 16 16" aria-hidden="true" className={css.ghIcon}>
        <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
      </svg>
      {ui.moreOnGithub}
      <span aria-hidden="true" className={css.ghArrow}>
        ↗
      </span>
    </span>
  );
}
