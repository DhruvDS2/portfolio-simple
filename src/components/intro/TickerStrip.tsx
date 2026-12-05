"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { useReducedMotion, whenNearToggle } from "@/lib/motion";
import { readToken } from "@/lib/tokens";
import type { TickerLive } from "@/app/api/ticker/route";
import s from "./ticker.module.css";

export type Seg = { name?: string; value: string; up?: boolean; after?: string; pulse?: boolean };
type Copy = { city: string; zone: string; onRepeat: string; commits: string; thisYear: string; thisWeek: string; streak: string };

const DALLAS = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "2-digit" });

function Group({ items, hidden }: { items: Seg[]; hidden?: boolean }) {
  return (
    <ul className={s.group} aria-hidden={hidden || undefined}>
      {items.map((i, n) => (
        <li key={n} className={s.item}>
          {i.pulse && <span aria-hidden="true" className={s.pulse} />}
          {i.name && <span className={s.name}>{i.name}</span>}
          <span className={`${s.value} ${i.pulse ? s.clock : ""}`}>{i.value}</span>
          {i.up && (
            <span aria-hidden="true" className={s.up}>
              ▲
            </span>
          )}
          {i.after && <span className={s.value}>{i.after}</span>}
        </li>
      ))}
    </ul>
  );
}

// The live items come first: Dallas time (ticks each minute) and weather, the top artist, commits and streak. Each one
// shows once its value arrives and stays hidden if its source fails. With reduced motion the strip holds still and
// shows the first four items.
export function TickerStrip({ label, copy, items }: { label: string; copy: Copy; items: Seg[][] }) {
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [clock, setClock] = useState("");
  const [live, setLive] = useState<TickerLive>({});

  useEffect(() => {
    let id = 0;
    const tick = () => {
      setClock(DALLAS.format(new Date()));
      id = window.setTimeout(tick, 60000 - (Date.now() % 60000));
    };
    tick();
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/ticker", { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : {}))
      .then(setLive)
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  const { weather, artist, commits } = live;
  const now: Seg[] = [{ pulse: true, name: copy.city, value: clock && `${clock} ${copy.zone}` }];
  if (weather) now.push({ value: `${weather.tempF}°F ${weather.icon}` });
  const all: Seg[][] = [now];
  if (artist) all.push([{ name: copy.onRepeat, value: artist, up: true }]);
  if (commits)
    all.push([
      { name: copy.commits, value: `${commits.year} ${copy.thisYear}`, up: true, after: `${commits.week} ${copy.thisWeek}` },
      { name: copy.streak, value: `${commits.streak}d`, up: true },
    ]);
  all.push(...items);
  const shown = (reduced ? all.slice(0, 4) : all).flat();

  useEffect(() => {
    const el = track.current;
    const strip = root.current;
    if (reduced || !el || !strip) return;
    const hero = strip.parentElement ?? strip;
    const base = parseFloat(readToken("--ticker-speed")) || 40;
    const k = parseFloat(readToken("--ticker-lerp")) || 0.08;
    let x = 0;
    let speed = base;
    let target = base;
    let loop = 0;
    const step = (_t: number, deltaMs: number) => {
      const dt = Math.min(deltaMs, 100) / 1000;
      speed += (target - speed) * (1 - Math.pow(1 - k, dt * 60));
      loop = (el.firstElementChild as HTMLElement).offsetWidth;
      x -= speed * dt;
      if (loop > 0 && x <= -loop) x += loop;
      el.style.transform = `translate3d(${x}px,0,0)`;
    };
    let on = false;
    const stopNear = whenNearToggle(hero, (near) => {
      strip.dataset.near = String(near);
      if (near === on) return;
      on = near;
      if (near) gsap.ticker.add(step);
      else gsap.ticker.remove(step);
    });
    const enter = () => (target = 0);
    const leave = () => (target = base);
    strip.addEventListener("pointerenter", enter);
    strip.addEventListener("pointerleave", leave);
    return () => {
      stopNear();
      gsap.ticker.remove(step);
      strip.removeEventListener("pointerenter", enter);
      strip.removeEventListener("pointerleave", leave);
      el.style.transform = "";
    };
  }, [reduced]);

  return (
    <div ref={root} className={s.strip} data-reduced={reduced || undefined}>
      <div className={s.label}>
        <span aria-hidden="true" className={s.pulse} />
        <span className={s.labelText}>{label}</span>
      </div>
      <div className={s.viewport}>
        <div ref={track} className={s.track}>
          <Group items={shown} />
          {!reduced && <Group items={shown} hidden />}
        </div>
      </div>
    </div>
  );
}
