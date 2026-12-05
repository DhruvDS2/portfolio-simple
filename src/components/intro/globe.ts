import { geoDistance, geoGraticule10, geoOrthographic, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { feature } from "topojson-client";
import land110 from "world-atlas/land-110m.json";
import { gsap } from "gsap";
import { dur, lerp, prefersReducedMotion } from "@/lib/motion";
import { readToken } from "@/lib/tokens";

// V2 #5: the Located popover's canvas globe. This module (with d3-geo, topojson-client and the land-110m atlas) is
// imported on the popover's first open, never in the "/" first load.
export type GlobePlace = { code: string; lat: number; lng: number };

const land: GeoPermissibleObjects = feature(land110 as unknown as Parameters<typeof feature>[0], "land");
const graticule = geoGraticule10();
const sphere: GeoPermissibleObjects = { type: "Sphere" };

const DEG_PER_SEC = 9; // slow auto-rotate
const DRAG_DEG_PER_PX = 0.5;
const MAX_TILT = 60;
const HOME = "DFW";

const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

export function createGlobe(canvas: HTMLCanvasElement, places: GlobePlace[]) {
  const ctx = canvas.getContext("2d")!;
  const color = {
    sphere: readToken("--globe-sphere"),
    land: readToken("--globe-land"),
    graticule: readToken("--globe-graticule"),
    marker: readToken("--globe-marker"),
    home: readToken("--accent"),
  };
  const home = places.find((p) => p.code === HOME) ?? places[places.length - 1];
  const rot = { lambda: -home.lng, phi: -home.lat * 0.6 };
  const target = { lambda: rot.lambda, phi: rot.phi };
  let focused = false;
  let dragging: { x: number; y: number } | null = null;
  let running = false;
  let size = 0;
  let clock = 0;

  const projection = geoOrthographic().clipAngle(90).precision(0.5);
  const path = geoPath(projection, ctx);

  const measure = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = canvas.getBoundingClientRect().width;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    projection.translate([size / 2, size / 2]).scale(size / 2 - 1);
  };

  const draw = () => {
    projection.rotate([rot.lambda, rot.phi]);
    ctx.clearRect(0, 0, size, size);
    ctx.beginPath();
    path(sphere);
    ctx.fillStyle = color.sphere;
    ctx.fill();
    ctx.beginPath();
    path(graticule);
    ctx.strokeStyle = color.graticule;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    path(land);
    ctx.fillStyle = color.land;
    ctx.fill();

    const centre: [number, number] = [-rot.lambda, -rot.phi];
    const dot = size / 70;
    for (const p of places) {
      if (geoDistance([p.lng, p.lat], centre) > Math.PI / 2 - 0.05) continue;
      const xy = projection([p.lng, p.lat]);
      if (!xy) continue;
      const isHome = p === home;
      if (isHome) {
        const t = prefersReducedMotion() ? 0.5 : (clock / (dur.tSlow * 2)) % 1;
        ctx.beginPath();
        ctx.arc(xy[0], xy[1], dot * (1.4 + 3 * t), 0, Math.PI * 2);
        ctx.strokeStyle = color.home;
        ctx.globalAlpha = 1 - t;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.beginPath();
      ctx.arc(xy[0], xy[1], isHome ? dot * 1.4 : dot, 0, Math.PI * 2);
      ctx.fillStyle = isHome ? color.home : color.marker;
      ctx.fill();
    }
  };

  const factor = lerp.input;
  const tick = (_time: number, deltaMs: number) => {
    const dt = Math.min(deltaMs, 100) / 1000;
    clock += dt;
    const reduced = prefersReducedMotion();
    if (!dragging) {
      if (focused) {
        const f = reduced ? 1 : 1 - Math.pow(1 - factor, gsap.ticker.deltaRatio(60));
        rot.lambda += wrap(target.lambda - rot.lambda) * f;
        rot.phi += (target.phi - rot.phi) * f;
      } else if (!reduced) {
        rot.lambda = wrap(rot.lambda + DEG_PER_SEC * dt);
      }
    }
    draw();
  };

  const onDown = (e: PointerEvent) => {
    dragging = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (!dragging) return;
    rot.lambda = wrap(rot.lambda + (e.clientX - dragging.x) * DRAG_DEG_PER_PX);
    rot.phi = Math.max(-MAX_TILT, Math.min(MAX_TILT, rot.phi - (e.clientY - dragging.y) * DRAG_DEG_PER_PX));
    dragging = { x: e.clientX, y: e.clientY };
    if (!running) draw();
  };
  const onUp = () => {
    dragging = null;
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);

  measure();
  draw();

  return {
    start() {
      if (running) return;
      running = true;
      gsap.ticker.add(tick);
    },
    stop() {
      running = false;
      gsap.ticker.remove(tick);
    },
    // Spins to a place (lerped), or back to the auto-rotate from wherever it is (null).
    focus(code: string | null) {
      const p = code ? places.find((x) => x.code === code) : null;
      focused = !!p;
      if (p) {
        target.lambda = -p.lng;
        target.phi = Math.max(-MAX_TILT, Math.min(MAX_TILT, -p.lat));
      }
      if (!running) {
        if (p) Object.assign(rot, target);
        draw();
      }
    },
    resize() {
      measure();
      draw();
    },
    destroy() {
      gsap.ticker.remove(tick);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    },
  };
}

export type Globe = ReturnType<typeof createGlobe>;
