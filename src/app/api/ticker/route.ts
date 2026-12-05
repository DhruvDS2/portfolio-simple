import { NextResponse } from "next/server";
import { getTop } from "@/lib/spotify";

// The hero ticker's live values. Each source is independent: one that fails is left out, and only its item hides.
// Served from the static cache and refreshed in the background, so a slow source never holds the ticker up.
export const dynamic = "force-static";
export const revalidate = 3600;

export type TickerLive = {
  weather?: { tempF: number; icon: string };
  artist?: string;
  commits?: { year: number; week: number; streak: number };
};

const WEATHER = "https://api.open-meteo.com/v1/forecast?latitude=32.78&longitude=-96.80&current=temperature_2m,weather_code&temperature_unit=fahrenheit";
const CONTRIBUTIONS = "https://github.com/users/DhruvDS2/contributions";
const DAY = 86_400_000;

// WMO weather codes, by the upper end of each band.
const ICONS: [number, string][] = [[0, "☀"], [2, "⛅"], [3, "☁"], [48, "🌫"], [67, "☂"], [77, "❄"], [82, "☂"], [86, "❄"], [99, "⚡"]];

async function weather(): Promise<TickerLive["weather"]> {
  const res = await fetch(WEATHER, { next: { revalidate: 900 }, signal: AbortSignal.timeout(4000) });
  const { current } = await res.json();
  const icon = ICONS.find(([max]) => current.weather_code <= max)?.[1];
  return Number.isFinite(current.temperature_2m) && icon ? { tempF: Math.round(current.temperature_2m), icon: `${icon}︎` } : undefined;
}

// The artist behind most of the last month's top tracks (a tie goes to the higher-ranked track).
async function artist(): Promise<string | undefined> {
  const counts = new Map<string, number>();
  for (const t of (await getTop()) ?? []) {
    const name = t.artists.split(", ")[0];
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts].reduce<[string, number] | undefined>((best, cur) => (!best || cur[1] > best[1] ? cur : best), undefined)?.[0];
}

// The public calendar has a <td data-date id> per day and a <tool-tip for=id> reading "N contributions on …".
async function commits(): Promise<TickerLive["commits"]> {
  const res = await fetch(CONTRIBUTIONS, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(4000) });
  const html = await res.text();
  const counts = new Map<string, number>();
  for (const [, id, text] of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) counts.set(id, parseInt(text) || 0);
  const days = [...html.matchAll(/<td[^>]*\bdata-date="([\d-]+)"[^>]*\bid="([^"]+)"/g)]
    .map(([, date, id]) => ({ t: Date.parse(date), n: counts.get(id) ?? 0 }))
    .sort((a, b) => a.t - b.t);
  if (days.length < 7 || counts.size < days.length) return undefined;
  const today = days[days.length - 1].t;
  const year = new Date(today).getUTCFullYear();
  const sunday = today - new Date(today).getUTCDay() * DAY;
  let i = days.length - 1;
  if (days[i].n === 0) i--;
  let streak = 0;
  while (i >= 0 && days[i].n > 0) streak++, i--;
  return {
    year: days.filter((d) => new Date(d.t).getUTCFullYear() === year).reduce((sum, d) => sum + d.n, 0),
    week: days.filter((d) => d.t >= sunday).reduce((sum, d) => sum + d.n, 0),
    streak,
  };
}

export async function GET() {
  const [w, a, c] = await Promise.allSettled([weather(), artist(), commits()]);
  const value = <T,>(r: PromiseSettledResult<T>) => (r.status === "fulfilled" ? r.value : undefined);
  return NextResponse.json({ weather: value(w), artist: value(a), commits: value(c) } satisfies TickerLive);
}
