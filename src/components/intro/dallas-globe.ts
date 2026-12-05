import { geoDistance, geoInterpolate, geoOrthographic } from "d3-geo";
import { gsap } from "gsap";
import { prefersReducedMotion } from "@/lib/motion";
import { readToken } from "@/lib/tokens";
import type { GlobePlace } from "./globe";

// The Dallas panel's dot globe (loaded on its first open): an orthographic sphere tilted -20° with a dot every 10° of
// latitude and longitude, faded by depth. Each open turns it in to Dallas, then it sways ±30°, while great-circle arcs
// draw city to city in the order Dhruv lived in them. Reduced motion: centred on Dallas, every arc at once, one frame.
const TILT = -20;
const SWAY = 30;
const SWAY_SECONDS = 9;
const SETTLE_SECONDS = 1.4;
const TURN_IN = 70; // degrees west of Dallas each open starts from
const HOP_SECONDS = 0.45;
const LIFT = 0.06; // arcs rise off the surface by up to 6% of the radius
const PULSE_SECONDS = 1.6;
const GRID = Array.from({ length: 17 * 36 }, (_, i): [number, number] => [(i % 36) * 10 - 180, Math.floor(i / 36) * 10 - 80]);
const VISIBLE = Math.PI / 2;

export function createDallasGlobe(canvas: HTMLCanvasElement, places: GlobePlace[]) {
  const ctx = canvas.getContext("2d")!;
  const color = { sphere: readToken("--dallas-sphere"), grid: readToken("--dallas-grid"), city: readToken("--accent-light"), home: readToken("--accent") };
  const home = places[places.length - 1];
  const hops = places.slice(1).map((p, i) => geoInterpolate([places[i].lng, places[i].lat], [p.lng, p.lat]));
  const projection = geoOrthographic().clipAngle(90);
  let size = 0;
  let clock = 0;

  const measure = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = canvas.getBoundingClientRect().width;
    canvas.width = canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    projection.translate([size / 2, size / 2]).scale(size / 2 - 1);
  };

  const draw = () => {
    const still = prefersReducedMotion();
    const settle = still ? 1 : 1 - Math.pow(1 - Math.min(clock / SETTLE_SECONDS, 1), 3);
    const sway = still ? 0 : SWAY * settle * Math.sin((clock / SWAY_SECONDS) * Math.PI * 2);
    const lambda = -home.lng + TURN_IN * (1 - settle) + sway;
    const centre: [number, number] = [-lambda, -TILT];
    const r = size / 2;
    projection.rotate([lambda, TILT]);
    ctx.clearRect(0, 0, size, size);
    ctx.beginPath();
    ctx.arc(r, r, r - 1, 0, Math.PI * 2);
    ctx.fillStyle = color.sphere;
    ctx.fill();

    const dot = size / 110;
    ctx.fillStyle = color.grid;
    for (const pt of GRID) {
      const d = geoDistance(pt, centre);
      if (d > VISIBLE) continue;
      const [x, y] = projection(pt)!;
      ctx.globalAlpha = 0.06 + 0.34 * Math.cos(d);
      ctx.fillRect(x - dot / 2, y - dot / 2, dot, dot);
    }
    ctx.globalAlpha = 1;

    const drawn = still ? hops.length : clock / HOP_SECONDS;
    ctx.strokeStyle = color.home;
    ctx.lineWidth = 1.1;
    hops.forEach((hop, i) => {
      const t = Math.min(Math.max(drawn - i, 0), 1);
      if (!t) return;
      ctx.beginPath();
      let pen = false;
      for (let k = 0; k <= 32; k++) {
        const s = (k / 32) * t;
        const pt = hop(s);
        if (geoDistance(pt, centre) > VISIBLE) {
          pen = false;
          continue;
        }
        const [x, y] = projection(pt)!;
        const lift = 1 + LIFT * Math.sin(Math.PI * s);
        if (pen) ctx.lineTo(r + (x - r) * lift, r + (y - r) * lift);
        else ctx.moveTo(r + (x - r) * lift, r + (y - r) * lift);
        pen = true;
      }
      ctx.stroke();
    });

    for (const p of places) {
      const pt: [number, number] = [p.lng, p.lat];
      if (geoDistance(pt, centre) > VISIBLE) continue;
      const [x, y] = projection(pt)!;
      const isHome = p === home;
      if (isHome) {
        const pulse = still ? 0.4 : (clock / PULSE_SECONDS) % 1;
        ctx.beginPath();
        ctx.arc(x, y, size / 40 + (size / 14) * pulse, 0, Math.PI * 2);
        ctx.globalAlpha = 0.55 * (1 - pulse);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.beginPath();
      ctx.arc(x, y, isHome ? size / 40 : size / 75, 0, Math.PI * 2);
      ctx.fillStyle = isHome ? color.home : color.city;
      ctx.fill();
    }
  };

  const tick = (_time: number, deltaMs: number) => {
    clock += Math.min(deltaMs, 100) / 1000;
    draw();
  };

  measure();
  draw();

  return {
    // Each open replays the turn-in and the arcs; the ticker (rAF) runs only from start() to stop().
    start() {
      gsap.ticker.remove(tick);
      clock = 0;
      if (prefersReducedMotion()) return draw();
      gsap.ticker.add(tick);
    },
    stop() {
      gsap.ticker.remove(tick);
    },
    resize() {
      measure();
      draw();
    },
  };
}

export type DallasGlobe = ReturnType<typeof createDallasGlobe>;
