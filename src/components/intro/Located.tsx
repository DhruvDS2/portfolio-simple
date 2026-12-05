"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { DALLAS_PANEL_ID, DallasPanel } from "./DallasPanel";
import type { GlobePlace } from "./globe";
import { closeLocated, preloadLocated, setHeroGone, toggleLocated, useLocated } from "./located-store";
import s from "./located.module.css";

export type LocatedPlace = GlobePlace & { city: string; country: string };
export type LocatedCopy = {
  label: string;
  timeZone: string;
  heading: string;
  countries: string;
  now: string;
  open: string;
  kicker: string;
  place: string;
  cities: string;
  panelKicker: string;
  panelCity: string;
  panelTitle: string;
  zone: string;
};

const LocatedPopover = lazy(preloadLocated);

// The dark pill at the top left of the hero: "Located in / Dallas, Texas" and a sea blue circle with a globe line icon.
// It toggles the Dallas panel below it (the icon turns while it is open). Once the hero has left the viewport the pill
// fades and lifts, and the nav's Dallas chip takes over: the chip opens the popover of everywhere Dhruv has lived, whose
// code is fetched on that first open, so none of it is in the "/" first load.
export function Located({ copy, places }: { copy: LocatedCopy; places: LocatedPlace[] }) {
  const { open, gone, anchor } = useLocated();
  const [mounted, setMounted] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelOpen = open && !!anchor && anchor === button.current;
  if (open && !panelOpen && !mounted) setMounted(true);

  useEffect(() => {
    const hero = root.current?.closest("section");
    if (!hero) return;
    const io = new IntersectionObserver(([entry]) => setHeroGone(!entry.isIntersecting), { rootMargin: "-80px 0px 0px 0px" });
    io.observe(hero);
    return () => {
      io.disconnect();
      setHeroGone(false);
    };
  }, []);

  useEffect(() => closeLocated(), [gone]);

  return (
    <div ref={root} data-gone={gone || undefined} className={s.root}>
      <button
        ref={button}
        type="button"
        aria-expanded={panelOpen}
        aria-controls={DALLAS_PANEL_ID}
        data-located-panel
        onClick={() => toggleLocated(button.current!)}
        className={`${s.button} flex cursor-pointer items-center whitespace-nowrap bg-nav-bg text-nav-text`}
      >
        <span className={s.words}>
          <span className={s.kicker}>{copy.kicker}</span>
          <span className={s.place}>{copy.place}</span>
        </span>
        <span aria-hidden="true" className={s.orb}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className={s.icon}>
            <circle cx="12" cy="12" r="9" />
            <ellipse cx="12" cy="12" rx="4" ry="9" />
            <path d="M3 12h18" />
          </svg>
        </span>
        <span className="sr-only">{copy.open}</span>
      </button>

      <DallasPanel open={panelOpen} copy={copy} places={places} anchor={button} />

      {mounted && (
        <Suspense fallback={null}>
          <LocatedPopover copy={copy} places={places} />
        </Suspense>
      )}
    </div>
  );
}
