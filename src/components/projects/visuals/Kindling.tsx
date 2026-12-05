import { readToken } from "@/lib/tokens";
import type { Visual } from "./DemoWindow";

// Kindling's light (default :root) theme, copied from kindling/frontend/src/design/tokens.css; keys follow its token names.
const K = {
  bgPage: "#FAF8F5", bgRaised: "#FFFFFF", borderHairline: "#E4E0D9", borderStrong: "#CDC6BB",
  textPrimary: "#1C1B19", textSecondary: "#4F4B45", textTertiary: "#68635C",
  accent: "#E2572B", accentSubtle: "#FBEAE2",
  readyFg: "#80560F", readyBg: "#F5ECD8", riskFg: "#B42318", riskBg: "#FBE9E6", dataBreak: "#ECE7E0",
};
const LOW = [235, 230, 223]; // --bg-press (#EBE6DF) at PQL 0, ramping to --accent at PQL 100
const HIGH = [226, 87, 43];

// Kindling's --radius-2 (4px: pills, controls) and --radius-3 (6px: toasts), in u = w / 100.
const RADIUS_2 = 0.45;
const RADIUS_3 = 0.7;

const LOOP = 8.8;
const STEP = 1.1;
const [START, HOLD] = [0.3, 3.2];
const [COLS, ROWS] = [8, 6];
const TAU = Math.PI * 2;

type Kind = "ready" | "risk";
const EVENTS: [number, Kind][] = [
  [17, "ready"], [4, "risk"], [30, "ready"], [41, "ready"], [22, "risk"], [9, "ready"], [35, "ready"], [27, "risk"],
];
const EVENT_OF = Array.from({ length: COLS * ROWS }, (_, i) => EVENTS.findIndex(([tile]) => tile === i));
const ROUTE = {
  ready: { word: "Ready", route: "PQL → #sales", fg: K.readyFg, bg: K.readyBg },
  risk: { word: "At risk", route: "Health → #customer-success", fg: K.riskFg, bg: K.riskBg },
};

const hash = (n: number) => {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
const mod = (a: number, b: number) => ((a % b) + b) % b;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const pad = (i: number) => String(i).padStart(2, "0");

let ramp: string[] | undefined;
function heat(score: number) {
  ramp ??= Array.from({ length: 51 }, (_, i) => {
    const k = (i / 50) ** 1.8;
    return `rgb(${LOW.map((c, j) => Math.round(c + (HIGH[j] - c) * k)).join(",")})`;
  });
  return ramp[Math.round(clamp01(score / 100) * 50)];
}

type Fonts = { w: number; title: string; label: string; status: string; id: string };
let fonts: Fonts | undefined;
let family: { sans: string; mono: string } | undefined;
function fontsFor(w: number) {
  if (fonts?.w === w) return fonts;
  family ??= { sans: readToken("--font-sans") || "system-ui, sans-serif", mono: readToken("--font-mono") || "monospace" };
  const [u, { sans, mono }] = [w / 100, family];
  fonts = { w, title: `500 ${3 * u}px ${sans}`, label: `400 ${2.4 * u}px ${sans}`, status: `500 ${2.3 * u}px ${sans}`, id: `400 ${2.4 * u}px ${mono}` };
  return fonts;
}

// A tile's PQL drifts around its own base. An event tile crosses the ready line (60) at its alert and holds there, or,
// for a churn alert, sinks and carries the at-risk ring. Everything is a function of (tile, t mod LOOP).
function tileState(i: number, t: number) {
  const base = 10 + 38 * hash(i) + 6 * Math.sin(TAU * (t / LOOP + hash(i + 101))) + 3 * Math.sin(TAU * ((2 * t) / LOOP + hash(i + 202)));
  const e = EVENT_OF[i];
  if (e < 0) return { score: base, ring: 0, since: LOOP };
  const d = mod(t - START - e * STEP, LOOP);
  const fade = d < HOLD ? 0 : ease((d - HOLD) / 0.6);
  if (EVENTS[e][1] === "risk") {
    const r = d < HOLD ? ease(d / 0.25) : 1 - fade;
    return { score: Math.max(3, base - 24 * r), ring: r, since: d };
  }
  const peak = 72 + 18 * hash(i + 303);
  let score = base;
  if (d < HOLD) score = 60 + (peak - 60) * ease(d / 0.3);
  else if (d < HOLD + 0.6) score = peak + (base - peak) * fade;
  else if (d > LOOP - 0.9) score = base + (60 - base) * ((d - LOOP + 0.9) / 0.9) ** 2;
  return { score, ring: clamp01((score - 60) / 5), since: d };
}

const nrr = (p: number) =>
  0.5 + 0.24 * Math.sin(TAU * (2 * p + 0.1)) + 0.12 * Math.sin(TAU * (5 * p + 0.37)) + 0.06 * Math.sin(TAU * (9 * p + 0.71));

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left", max?: number) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(s, x, y, max);
}

function drawGrid(ctx: CanvasRenderingContext2D, t: number, u: number, v: number, f: Fonts) {
  const [cw, ch] = [(55.5 * u) / COLS, (54 * v) / ROWS];
  const [tw, th] = [cw - 0.9 * u, ch - 0.9 * u];
  const at = (i: number) => [3 * u + (i % COLS) * cw, 19 * v + Math.floor(i / COLS) * ch];
  for (let i = 0; i < COLS * ROWS; i++) {
    const [x, y] = at(i);
    ctx.fillStyle = heat(tileState(i, t).score);
    box(ctx, x, y, tw, th, RADIUS_2 * u);
    ctx.fill();
  }
  ctx.lineWidth = 0.4 * u;
  for (const [i, kind] of EVENTS) {
    const { ring, since } = tileState(i, t);
    const [x, y] = at(i);
    ctx.strokeStyle = ROUTE[kind].fg;
    for (const [o, a] of [[0.45 * u + 1.8 * u * ease(since / 0.5), since < 0.5 ? 0.5 - since : 0], [0.45 * u, ring]]) {
      if (a <= 0) continue;
      ctx.globalAlpha = a;
      box(ctx, x - o, y - o, tw + 2 * o, th + 2 * o, RADIUS_2 * u + o);
      ctx.stroke();
    }
    if (ring > 0) text(ctx, pad(i), x + tw / 2, y + th / 2, f.id, K.textPrimary, "center");
  }
  ctx.globalAlpha = 1;
}

// One Slack post per STEP slides in at the top; a new "Ready" post keeps Kindling's crossed-the-line tint briefly.
function drawFeed(ctx: CanvasRenderingContext2D, t: number, u: number, v: number, f: Fonts) {
  const [x, w, top, bottom, h, step] = [63 * u, 34 * u, 19 * v, 74 * v, 8.4 * u, 9.6 * u];
  const n = Math.floor((t - START) / STEP);
  const age = t - START - n * STEP;
  const p = ease(age / 0.32);
  ctx.save();
  box(ctx, x - u, top, w + 2 * u, bottom - top, 0);
  ctx.clip();
  for (let j = 0; j < 5; j++) {
    const y = top + (j - 1 + p) * step;
    if (y >= bottom) break;
    const [i, kind] = EVENTS[mod(n - j, EVENTS.length)];
    const { word, route, fg, bg } = ROUTE[kind];
    const alpha = (j === 0 ? p : 1) * clamp01((bottom - y) / step);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = K.bgRaised;
    box(ctx, x, y, w, h, RADIUS_3 * u);
    ctx.fill();
    if (j === 0 && kind === "ready") {
      ctx.globalAlpha = alpha * (1 - age / STEP);
      ctx.fillStyle = K.accentSubtle;
      ctx.fill();
      ctx.globalAlpha = alpha;
    }
    ctx.strokeStyle = K.borderHairline;
    ctx.lineWidth = 0.16 * u;
    ctx.stroke();
    const [cy, s, dir] = [y + 2.9 * u, 0.7 * u, kind === "ready" ? -1 : 1];
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(x + 1.9 * u, cy + dir * s);
    ctx.lineTo(x + 1.9 * u + s, cy - dir * s * 0.8);
    ctx.lineTo(x + 1.9 * u - s, cy - dir * s * 0.8);
    ctx.fill();
    ctx.font = f.status;
    ctx.fillStyle = bg;
    box(ctx, x + 3.3 * u, cy - 1.7 * u, ctx.measureText(word).width + 2 * u, 3.4 * u, RADIUS_2 * u);
    ctx.fill();
    text(ctx, word, x + 4.3 * u, cy, f.status, fg);
    text(ctx, `school-${pad(i)}`, x + w - 1.4 * u, cy, f.id, K.textSecondary, "right");
    text(ctx, route, x + 1.4 * u, y + 6.1 * u, f.label, K.textTertiary, "left", w - 2.8 * u);
  }
  ctx.restore();
}

// Projected NRR as a shape only (no numbers): it scrolls left one period per loop, with a school break shaded and an
// ember dot on the current week, as on Kindling's week ruler.
function drawNrr(ctx: CanvasRenderingContext2D, t: number, u: number, v: number, f: Fonts, line: number) {
  const [x, w, y, h, shift] = [22 * u, 75 * u, 81 * v, 13 * v, t / LOOP];
  text(ctx, "Projected NRR", 3 * u, y + h / 2, f.label, K.textTertiary);
  ctx.fillStyle = K.dataBreak;
  const b = mod(0.62 - shift, 1);
  for (const s of [b, b - 1]) {
    const [a, z] = [Math.max(s, 0), Math.min(s + 0.08, 1)];
    if (z > a) ctx.fillRect(x + a * w, y, (z - a) * w, h);
  }
  ctx.fillStyle = K.borderStrong;
  ctx.fillRect(x, y + h, w, line);
  const off = mod(shift * 16, 1);
  for (let k = Math.ceil(off); k <= 16; k++) ctx.fillRect(x + ((k - off) / 16) * w, y + h, line, 1.2 * u);
  ctx.beginPath();
  for (let k = 0; k <= 64; k++) ctx.lineTo(x + (k / 64) * w, y + h * (1 - nrr(k / 64 + shift)));
  ctx.strokeStyle = K.textSecondary;
  ctx.lineWidth = 0.35 * u;
  ctx.stroke();
  ctx.fillStyle = K.accent;
  ctx.beginPath();
  ctx.arc(x + w, y + h * (1 - nrr(1 + shift)), 0.9 * u, 0, TAU);
  ctx.fill();
}

const visual: Visual = {
  loop: LOOP,
  stillT: 4.2,
  draw(ctx, t, w, h) {
    const [u, v, f] = [w / 100, h / 100, fontsFor(w)];
    const line = 0.16 * u;
    ctx.fillStyle = K.bgPage;
    ctx.fillRect(0, 0, w, h);
    ctx.textBaseline = "middle";
    text(ctx, "Schools", 3 * u, 8 * v, f.title, K.textPrimary);
    const titleW = ctx.measureText("Schools").width;
    text(ctx, "PQL score · this week", 4.6 * u + titleW, 8 * v, f.label, K.textTertiary);
    text(ctx, "Alerts", 63 * u, 8 * v, f.label, K.textTertiary);
    ctx.fillStyle = K.borderHairline;
    ctx.fillRect(0, 15 * v, w, line);
    ctx.fillRect(60.5 * u, 15 * v, line, 61 * v);
    ctx.fillRect(0, 76 * v, w, line);
    drawGrid(ctx, t, u, v, f);
    drawFeed(ctx, t, u, v, f);
    drawNrr(ctx, t, u, v, f, line);
  },
};

export default visual;
