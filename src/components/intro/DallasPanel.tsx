"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Emph } from "@/components/ui/Emph";
import { DESKTOP_QUERY } from "@/lib/constants";
import type { TickerLive } from "@/app/api/ticker/route";
import type { DallasGlobe } from "./dallas-globe";
import type { LocatedCopy, LocatedPlace } from "./Located";
import { closeLocated } from "./located-store";
import s from "./located.module.css";

export const DALLAS_PANEL_ID = "dallas-panel";
const TITLE_ID = `${DALLAS_PANEL_ID}-title`;
const DALLAS = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "2-digit" });
const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

// Wipes open from its top-left corner under the hero pill. On desktop it sits in the empty part of the text column and
// is capped at the room above the hero kicker, so it never reaches the name; on phones it overlays the page below the
// pill. The time ticks each minute while open; the weather comes from /api/ticker and is left out if that fails.
export function DallasPanel({ open, copy, places, anchor }: { open: boolean; copy: LocatedCopy; places: LocatedPlace[]; anchor: RefObject<HTMLButtonElement | null> }) {
  const panel = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const globe = useRef<DallasGlobe | null>(null);
  const isOpen = useRef(open);
  const asked = useRef(false);
  const [clock, setClock] = useState("");
  const [weather, setWeather] = useState<TickerLive["weather"]>();
  const home = places[places.length - 1];
  isOpen.current = open;

  useEffect(() => {
    if (!open) return;
    let id = 0;
    const tick = () => {
      setClock(DALLAS.format(new Date()));
      id = window.setTimeout(tick, 60000 - (Date.now() % 60000));
    };
    tick();
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    const el = panel.current!;
    if (!open) return globe.current?.stop();
    const kicker = el.closest("section")?.querySelector("[data-hero-kicker]");
    if (kicker && matchMedia(DESKTOP_QUERY).matches) {
      const gap = parseFloat(getComputedStyle(el).getPropertyValue("--dallas-gap")) * parseFloat(getComputedStyle(document.documentElement).fontSize);
      el.style.setProperty("--dallas-room", `${kicker.getBoundingClientRect().top - el.getBoundingClientRect().top - gap}px`);
    } else el.style.removeProperty("--dallas-room");
    if (!asked.current) {
      asked.current = true;
      fetch("/api/ticker")
        .then((r) => (r.ok ? r.json() : {}))
        .then((live: TickerLive) => setWeather(live.weather))
        .catch(() => {});
    }
    if (globe.current) globe.current.start();
    else
      import("./dallas-globe").then(({ createDallasGlobe }) => {
        if (globe.current || !canvas.current) return;
        globe.current = createDallasGlobe(canvas.current, places);
        if (isOpen.current) globe.current.start();
      });
  }, [open, places]);

  useEffect(() => {
    if (!open) return;
    const inside = (n: EventTarget | null) => n instanceof Node && (!!panel.current?.contains(n) || !!anchor.current?.contains(n));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeLocated(true);
    const onDown = (e: PointerEvent) => !inside(e.target) && closeLocated();
    const onResize = () => globe.current?.resize();
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open, anchor]);

  useEffect(() => () => globe.current?.stop(), []);

  return (
    <div ref={panel} id={DALLAS_PANEL_ID} role="region" aria-labelledby={TITLE_ID} inert={!open} data-open={open || undefined} className={s.panel}>
      <div className={s.panelText}>
        <p className={s.panelKicker}>
          {copy.panelKicker} · {ordinal(places.length)} {copy.panelCity}
        </p>
        <p id={TITLE_ID} className={s.panelTitle}>
          <Emph text={copy.panelTitle} accent />
        </p>
        <p className={s.panelNow}>
          {clock && `${clock} ${copy.zone}`}
          {clock && weather && ` · ${weather.tempF}°F ${weather.icon}`}
        </p>
        <p className={s.panelPath}>
          {places.slice(0, -1).map((p) => `${p.city} → `)}
          <b>{home.city}</b>
        </p>
      </div>
      <canvas ref={canvas} aria-hidden="true" className={s.panelGlobe} />
    </div>
  );
}
