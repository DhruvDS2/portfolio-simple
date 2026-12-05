import { site } from "@content/site";
import { isFilled } from "@/lib/content";
import { TickerStrip, type Seg } from "./TickerStrip";

// Items 4–10 are counted here, on the server; the strip adds the live 1–3 in the browser. TODO values never ship.
export function Ticker() {
  const t = site.ticker;
  const { places } = site.about;
  const shipped = site.projects.filter((p) => p.status !== "building").length;
  const items: Seg[][] = [
    [{ name: t.shipped, value: `${shipped} ${t.projectsUnit}` }],
    [
      { name: t.cities, value: String(places.length) },
      { name: t.countries, value: String(new Set(places.map((p) => p.country)).size) },
    ],
  ];
  if (isFilled(t.evalsRun)) items.push([{ name: t.evals, value: t.evalsRun }]);
  items.push(...t.items.filter((i) => isFilled(i.value)).map((i) => [i]));
  const { label, city, zone, onRepeat, commits, thisYear, thisWeek, streak } = t;
  return <TickerStrip label={label} copy={{ city, zone, onRepeat, commits, thisYear, thisWeek, streak }} items={items} />;
}
