"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { site } from "@content/site";
import { loadScrollTrigger } from "@/lib/motion";
import { tokenSeconds } from "@/lib/tokens";
import type { SpotifyData, SpotifyTrack } from "@/lib/spotify";
import s from "./spotify.module.css";

const REFRESH_MS = 60_000;
const ROWS = 5;

type Tab = "recent" | "top";
type State = { status: "loading" } | { status: "nap" } | { status: "ok"; data: SpotifyData; at: number };
type Embed = { key: string; track: SpotifyTrack };

function ago(playedAt: string | undefined): string {
  if (!playedAt) return "";
  const minutes = Math.max(1, Math.round((Date.now() - new Date(playedAt).getTime()) / 60_000));
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}

function Art({ track, size, className }: { track: SpotifyTrack; size: number; className: string }) {
  return (
    <span className={className}>
      {track.albumArt && <Image src={track.albumArt} alt="" width={size} height={size} />}
    </span>
  );
}

export function SpotifyCard() {
  const copy = site.spotify;
  const ref = useRef<HTMLDivElement>(null);
  const settleTimer = useRef<number>(0);
  const [state, setState] = useState<State>({ status: "loading" });
  const [tab, setTab] = useState<Tab>("recent");
  const [embed, setEmbed] = useState<Embed | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer = 0;
    let last = 0;
    const ctrl = new AbortController();
    const load = () => {
      last = Date.now();
      fetch("/api/spotify", { signal: ctrl.signal, cache: "no-store" })
        .then((res) => {
          if (!res.ok) throw new Error(String(res.status));
          return res.json() as Promise<SpotifyData>;
        })
        .then((data) => setState(data.offline ? { status: "nap" } : { status: "ok", data, at: Date.now() }))
        .catch((err) => {
          if (err?.name !== "AbortError") setState({ status: "nap" });
        });
    };
    const io = new IntersectionObserver(([entry]) => {
      window.clearInterval(timer);
      if (!entry.isIntersecting) return;
      if (Date.now() - last >= REFRESH_MS) load();
      timer = window.setInterval(load, REFRESH_MS);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearInterval(timer);
      ctrl.abort();
    };
  }, []);

  useEffect(() => () => window.clearTimeout(settleTimer.current), []);

  const toggle = (key: string, track: SpotifyTrack) => {
    const closing = expanded && embed?.key === key;
    if (!closing) setEmbed({ key, track });
    setExpanded(!closing);
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(() => {
      if (closing) setEmbed(null);
      void loadScrollTrigger().then((ST) => ST.refresh());
    }, tokenSeconds("--spotify-embed-dur") * 1000 + 50);
  };

  const data = state.status === "ok" ? state.data : null;
  const live = data?.nowPlaying?.isPlaying ? data.nowPlaying : null;
  const hero = live ?? data?.recent?.[0] ?? null;
  const list = data ? (tab === "recent" ? data.recent : data.top) : null;
  const rows = list?.slice(0, ROWS) ?? [];
  const nap = state.status === "nap" || (state.status === "ok" && !hero);

  return (
    <div ref={ref} className={s.widget}>
      <div className={s.card} aria-busy={state.status === "loading"}>
        {state.status === "loading" && <span className="sr-only">{copy.loading}</span>}
        {nap && <p className={s.nap}>{copy.nap}</p>}
        {state.status === "ok" && hero && (
          <>
            <button
              type="button"
              className={s.hero}
              aria-expanded={expanded && embed?.key === "hero"}
              aria-label={`${copy.play} ${hero.name}, ${hero.artists}`}
              onClick={() => toggle("hero", hero)}
            >
              <span className={s.head}>
                <span className={live ? s.live : s.last}>{live ? copy.nowPlaying : copy.lastPlayed}</span>
                {live && (
                  <span className={s.eq} aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                )}
              </span>
              <span className={s.now}>
                <Art track={hero} size={64} className={s.art} />
                <span className={s.meta}>
                  <span className={s.track}>{hero.name}</span>
                  <span className={s.artist}>{hero.artists}</span>
                </span>
              </span>
            </button>
            <div className={s.bar} data-on={live ? "" : undefined} aria-hidden="true">
              {live?.durationMs ? (
                <span
                  key={`${live.id}-${state.at}`}
                  style={
                    {
                      "--from": Math.min(1, (live.progressMs ?? 0) / live.durationMs),
                      "--left": `${Math.max(0, live.durationMs - (live.progressMs ?? 0))}ms`,
                    } as React.CSSProperties
                  }
                />
              ) : null}
            </div>
            <div className={s.tabs}>
              {(["recent", "top"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  className={s.tab}
                  aria-pressed={tab === t}
                  onClick={() => setTab(t)}
                >
                  {copy.tabs[t]}
                </button>
              ))}
            </div>
            <ul className={s.list}>
              {rows.length === 0 && <li className={s.empty}>{copy.empty}</li>}
              {rows.map((track, i) => {
                const key = `${tab}:${i}:${track.id}`;
                return (
                  <li key={key}>
                    <button
                      type="button"
                      className={s.row}
                      aria-expanded={expanded && embed?.key === key}
                      aria-label={`${copy.play} ${track.name}, ${track.artists}`}
                      onClick={() => toggle(key, track)}
                    >
                      <Art track={track} size={30} className={s.rowArt} />
                      <span className={s.meta}>
                        <span className={s.rowTrack}>{track.name}</span>
                        <span className={s.rowArtist}>{track.artists}</span>
                      </span>
                      <span className={s.when}>{tab === "recent" ? ago(track.playedAt) : `#${i + 1}`}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
      <div className={s.embed} data-open={expanded ? "" : undefined}>
        {embed && (
          <iframe
            key={embed.key}
            src={`https://open.spotify.com/embed/track/${embed.track.id}?theme=0`}
            allow="encrypted-media; autoplay; clipboard-write"
            loading="lazy"
            title={`${embed.track.name} by ${embed.track.artists}`}
          />
        )}
      </div>
    </div>
  );
}
