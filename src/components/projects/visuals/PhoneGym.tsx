import { readToken } from "@/lib/tokens";
import type { Visual } from "./DemoWindow";

type Ctx = CanvasRenderingContext2D;
type P = [number, number];

// PhoneGym's React phone (ui/) is still an empty stub, so colours and fonts are the portfolio tokens, read on first draw.
// The task, screens, action syntax and checker are PhoneGym's own: suites/smoke/send_late_text.yaml and the Messages graph.
const TOKENS = {
  bg: "--tone-3", bezel: "--tone-1", wall: "--tone-2", ink: "--tone-1", screen: "--surface", soft: "--bg-intro",
  accent: "--accent-base", lit: "--accent-light", muted: "--muted-base", white: "--text-on-dark",
  apple: "--font-apple", mono: "--font-mono", sans: "--font-sans",
};
const C = {} as Record<keyof typeof TOKENS, string>;
const PF = {} as Record<"clock" | "title" | "name" | "body" | "small" | "glyph", string>;
let F = { w: 0, goal: "", node: "", meta: "", act: "" };
let layer = 1;

const LOOP = 8, RESET = 7.35, TAU = Math.PI * 2;
const TASK = "messages.send_late_text", GOAL = "Text Sam that you're running 10 minutes late.", TEXT = "Running 10 min late";
const REST: P = [72, 150];
const THREADS = [["Sam Lee", "See you at 6?"], ["Priya", "Lunch tomorrow?"], ["Mom", "Call me when free"], ["Alex Kim", "Sent a photo"]];
// One env action per step. `at` is the tap point in screen units (the screen is 100 wide); a negative y counts up from the bottom.
const STEPS: { s: number; act: string; at: P | null; node: number }[] = [
  { s: 0.4, act: "open_app(messages)", at: [16, 33], node: 1 },
  { s: 1.4, act: 'tap("Sam Lee")', at: [40, 54], node: 2 },
  { s: 2.4, act: "tap(compose)", at: [40, -13.5], node: 3 },
  { s: 3.4, act: `type("${TEXT}")`, at: [45, -40], node: 3 },
  { s: 4.75, act: "tap(send)", at: [90, -85.5], node: 2 },
  { s: 5.8, act: "done()", at: null, node: 2 },
];
const NODES: [string, number, number][] = [
  ["Home", 0.12, 0.5], ["ConversationList", 0.5, 0.5], ["Thread", 0.88, 0.5], ["Composer", 0.88, 0.1],
  ["Calendar", 0.12, 0.1], ["Settings", 0.12, 0.9], ["NewMessage", 0.5, 0.1], ["Contacts", 0.5, 0.9],
];
// [from, to, bend, the step that walks it (0 = a distractor the agent never takes)]
const EDGES: [number, number, number, number][] = [
  [0, 4, 0, 0], [0, 5, 0, 0], [0, 7, 0, 0], [1, 6, 0, 0], [6, 3, 0, 0],
  [0, 1, 0, 1], [1, 2, 0, 2], [2, 3, 0.35, 3], [3, 2, 0.35, 5],
];
const FIRST = NODES.map((_, n) => STEPS.findIndex((st) => st.node === n));
const CURSOR = [[0, 0], [0, 14], [3.6, 10.8], [6.2, 16.4], [8.6, 15.3], [6, 9.8], [10.2, 9.8]];

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => clamp(x) * clamp(x) * (3 - 2 * clamp(x));
const mix = (a: P, b: P, k: number): P => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const tapAt = (i: number) => STEPS[i].s + 0.45;

// Every paint goes through these so a whole screen can fade by setting `layer`.
function paint(ctx: Ctx, color: string, alpha = 1) { ctx.globalAlpha = layer * alpha; ctx.fillStyle = color; ctx.fill(); }
function line(ctx: Ctx, color: string, width: number, alpha = 1) { ctx.globalAlpha = layer * alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); }
function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, color?: string, alpha = 1) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (color) paint(ctx, color, alpha);
}
function dot(ctx: Ctx, x: number, y: number, r: number, color: string, alpha = 1) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); paint(ctx, color, alpha); }
function text(ctx: Ctx, s: string, x: number, y: number, font: string, color: string, alpha = 1, align: CanvasTextAlign = "left", max = 0) {
  ctx.globalAlpha = layer * alpha; ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align;
  if (max) ctx.fillText(s, x, y, max); else ctx.fillText(s, x, y);
}

function home(ctx: Ctx, H: number) {
  box(ctx, 0, 0, 100, H, 0, C.wall);
  text(ctx, "9:41", 9, 6.5, PF.clock, C.white);
  for (let i = 0; i < 4; i++) {
    const x = 7 + i * 23.5, cx = x + 9, glyph = [C.white, C.accent, C.muted, C.soft][i];
    box(ctx, x, 52, 18, 18, 4.5, C.white, 0.14);
    box(ctx, x, 24, 18, 18, 4.5, [C.accent, C.screen, C.soft, C.muted][i]);
    ctx.beginPath();
    if (i === 0) { ctx.ellipse(cx, 32.5, 6, 4.6, 0, 0, TAU); ctx.moveTo(cx - 4, 39); ctx.lineTo(cx - 2.5, 35); ctx.lineTo(cx, 36.5); paint(ctx, glyph); }
    if (i === 1) text(ctx, "3", cx, 33.5, PF.glyph, glyph, 1, "center");
    if (i === 2) { ctx.arc(cx, 31, 3.2, 0, TAU); ctx.moveTo(cx - 5.5, 40.5); ctx.arc(cx, 40.5, 5.5, Math.PI, 0); paint(ctx, glyph); }
    if (i === 3) { ctx.arc(cx, 33, 4.5, 0, TAU); line(ctx, glyph, 2); }
  }
}

function list(ctx: Ctx, H: number, hi: number) {
  box(ctx, 0, 0, 100, H, 0, C.screen);
  text(ctx, "9:41", 9, 6.5, PF.clock, C.ink);
  text(ctx, "Messages", 7, 30, PF.title, C.ink);
  THREADS.forEach(([name, last], i) => {
    const y = 42 + i * 24;
    if (!i && hi > 0) box(ctx, 0, y, 100, 23.7, 0, C.soft, hi);
    box(ctx, 26, y + 23.7, 74, 0.6, 0, C.soft);
    dot(ctx, 14, y + 12, 7.5, [C.accent, C.lit, C.muted, C.ink][i]);
    text(ctx, name[0], 14, y + 12, PF.name, C.white, 1, "center");
    text(ctx, name, 26, y + 8.5, PF.name, C.ink);
    text(ctx, last, 26, y + 16.5, PF.body, C.muted);
  });
}

function bubble(ctx: Ctx, s: string, y: number, mine: boolean, alpha = 1) {
  ctx.font = PF.body;
  const bw = ctx.measureText(s).width + 10, x = mine ? 94 - bw : 6;
  box(ctx, x, y, bw, 13, 6.5, mine ? C.accent : C.soft, alpha);
  text(ctx, s, x + 5, y + 6.8, PF.body, mine ? C.white : C.ink, alpha);
}

function thread(ctx: Ctx, t: number, H: number, kb: number, typed: number, sent: number) {
  const ky = H - 72 * kb, iy = ky - 20, field = sent ? "" : TEXT.slice(0, typed);
  box(ctx, 0, 0, 100, H, 0, C.screen);
  text(ctx, "9:41", 9, 6.5, PF.clock, C.ink); text(ctx, "‹", 5, 19, PF.title, C.accent);
  dot(ctx, 50, 19, 6.5, C.accent); text(ctx, "S", 50, 19, PF.name, C.white, 1, "center");
  text(ctx, "Sam Lee", 50, 31, PF.small, C.ink, 1, "center");
  box(ctx, 0, 37, 100, 0.6, 0, C.soft);
  bubble(ctx, THREADS[0][1], 45, false);
  if (sent) bubble(ctx, TEXT, 63 + (1 - sent) * 6, true, sent), text(ctx, "Delivered", 94, 82, PF.small, C.muted, sent, "right");
  box(ctx, 6, iy, 77, 13, 6.5, C.screen); line(ctx, C.soft, 0.8);
  text(ctx, field || "Message", 11, iy + 6.8, PF.body, field ? C.ink : C.muted);
  if (kb > 0.5 && !sent && Math.floor(t * 2) % 2 === 0) box(ctx, 10.4 + ctx.measureText(field).width, iy + 3, 0.8, 7, 0, C.accent);
  dot(ctx, 90, iy + 6.5, 6, C.accent); text(ctx, "↑", 90, iy + 6.8, PF.name, C.white, 1, "center");
  if (!kb) return;
  const hot = typed > 0 && typed < TEXT.length ? (typed * 7) % 26 : -1;
  box(ctx, 0, ky, 100, 72, 0, C.soft);
  [10, 9, 7].forEach((n, r) => {
    for (let i = 0; i < n; i++) box(ctx, (101.2 - n * 9.6) / 2 + i * 9.6, ky + 4 + r * 14.5, 8.4, 11, 1.8, [0, 10, 19][r] + i === hot ? C.lit : C.screen);
  });
  box(ctx, 25, ky + 47.5, 50, 11, 1.8, C.screen);
}

function touch(ctx: Ctx, t: number, H: number) {
  const pt = (p: P | null): P => (p ? [p[0], p[1] < 0 ? H + p[1] : p[1]] : REST);
  let prev = REST, from = REST, to = REST, m = 0, press = 0;
  STEPS.forEach((st, i) => {
    const target = pt(st.at), e = (t - tapAt(i)) / 0.5;
    if (t >= st.s) [from, to, m] = [prev, target, ease((t - st.s) / 0.4)];
    prev = target;
    if (!st.at || e < 0 || e >= 1) return;
    press = Math.sin(Math.PI * clamp(e * 2.5));
    dot(ctx, target[0], target[1], 3 + 11 * e, C.lit, 0.5 * (1 - e)); line(ctx, C.accent, 1.2, 1 - e);
  });
  const [x, y] = mix(from, to, m), k = 1 - 0.18 * press;
  ctx.translate(x, y); ctx.scale(k, k); ctx.beginPath();
  CURSOR.forEach(([cx, cy]) => ctx.lineTo(cx, cy));
  ctx.closePath(); paint(ctx, C.ink); line(ctx, C.white, 1);
}

function phone(ctx: Ctx, t: number, w: number, h: number, a: number) {
  const ph = h * 0.9, pw = ph * 0.49, b = pw * 0.04, px = w * 0.2 - pw / 2, py = (h - ph) / 2;
  const s = (pw - 2 * b) / 100, H = (ph - 2 * b) / s, hi = (t - tapAt(1)) / 0.4;
  const p1 = ease((t - tapAt(0) - 0.05) / 0.4), p2 = ease((t - tapAt(1) - 0.05) / 0.35);
  const kb = ease((t - tapAt(2) - 0.05) / 0.3) * (1 - ease((t - tapAt(4) - 0.05) / 0.3));
  box(ctx, px, py, pw, ph, pw * 0.16, C.bezel); line(ctx, C.white, Math.max(1, pw * 0.006), 0.16);
  ctx.save();
  box(ctx, px + b, py + b, pw - 2 * b, ph - 2 * b, pw * 0.12);
  ctx.clip(); ctx.translate(px + b, py + b); ctx.scale(s, s);
  if (p1 < 1) home(ctx, H);
  if (p1 > 0 && p2 < 1 && a < 1) {
    const z = 0.2 + 0.8 * p1;
    ctx.save(); ctx.translate(16 * (1 - z) - 30 * p2, 33 * (1 - z)); ctx.scale(z, z);
    layer = p1; list(ctx, H, hi >= 0 ? 1 - clamp(hi) : 0); layer = 1;
    ctx.restore();
  }
  if (p2 > 0 && a < 1) {
    ctx.save(); ctx.translate(100 * (1 - p2), 0);
    thread(ctx, t, H, kb, Math.floor(clamp((t - tapAt(3) - 0.1) / 0.8) * TEXT.length), ease((t - tapAt(4) - 0.15) / 0.3));
    ctx.restore();
  }
  if (a > 0) { layer = a; home(ctx, H); layer = 1; }
  box(ctx, 38, 3, 24, 7, 3.5, C.bezel);
  touch(ctx, t, H);
  ctx.restore();
}

function graph(ctx: Ctx, t: number, w: number, h: number, a: number) {
  const u = w / 100, v = h / 100, x0 = 42 * u, pw = 53 * u, gy = 24 * v, gh = 46 * v;
  const pos = (i: number): P => [x0 + NODES[i][1] * pw, gy + NODES[i][2] * gh];
  if (F.w !== w) F = { w, goal: `400 ${2.3 * u}px ${C.sans}`, node: `500 ${2.3 * u}px ${C.sans}`, meta: `400 ${2.1 * u}px ${C.mono}`, act: `500 ${3 * u}px ${C.mono}` };
  text(ctx, TASK, x0, 8 * v, F.meta, C.white, 0.55, "left", pw);
  text(ctx, GOAL, x0, 14.5 * v, F.goal, C.white, 1, "left", pw);
  ctx.lineCap = "round";
  for (const [from, to, bend, step] of EDGES) {
    const P0 = pos(from), P2 = pos(to);
    const P1: P = [(P0[0] + P2[0]) / 2 - (P2[1] - P0[1]) * bend, (P0[1] + P2[1]) / 2 + (P2[0] - P0[0]) * bend];
    const e = step ? ease((t - tapAt(step - 1) - 0.05) / 0.35) * (1 - a) : 0, Q1 = mix(P0, P1, e), E = mix(Q1, mix(P1, P2, e), e);
    ctx.beginPath(); ctx.moveTo(...P0); ctx.quadraticCurveTo(...P1, ...P2); line(ctx, C.white, 0.22 * u, 0.16);
    if (!e) continue;
    ctx.beginPath(); ctx.moveTo(...P0); ctx.quadraticCurveTo(...Q1, ...E); line(ctx, C.lit, 0.45 * u);
    if (e < 1) dot(ctx, E[0], E[1], 0.8 * u, C.lit);
  }
  const cur = STEPS.reduce((n, st, i) => (t >= tapAt(i) + 0.4 ? st.node : n), 0);
  NODES.forEach(([label], n) => {
    ctx.font = F.node;
    const [x, y] = pos(n), nw = ctx.measureText(label).width + 2.6 * u, nh = 4.4 * u, g = (0.6 + 0.5 * Math.sin(TAU * t)) * u;
    const lit = n === 0 ? 1 : FIRST[n] < 0 ? 0 : ease((t - tapAt(FIRST[n]) - 0.3) / 0.15) * (1 - a);
    const ring = n === 0 ? (cur ? a : 1) : n === cur ? 1 - a : 0;
    box(ctx, x - nw / 2, y - nh / 2, nw, nh, nh / 2, C.bg); line(ctx, C.white, Math.max(1, 0.15 * u), 0.22); paint(ctx, C.lit, lit);
    text(ctx, label, x, y, F.node, C.white, 0.5 * (1 - lit), "center"); text(ctx, label, x, y, F.node, C.ink, lit, "center");
    if (ring) box(ctx, x - nw / 2 - g, y - nh / 2 - g, nw + 2 * g, nh + 2 * g, nh / 2 + g), line(ctx, C.lit, 0.25 * u, 0.7 * ring);
  });
  const k = t >= RESET ? 0 : STEPS.filter((st) => t >= st.s).length;
  const since = k ? t - STEPS[k - 1].s : t >= RESET ? t - RESET : t + LOOP - RESET;
  text(ctx, k ? STEPS[k - 1].act : "reset(seed=42)", x0, 81 * v, F.act, C.lit, ease(since / 0.2), "left", pw);
  text(ctx, `step ${k}/6`, x0, 90 * v, F.meta, C.white, 0.6);
  for (let i = 0; i < 6; i++) {
    box(ctx, x0 + (11 + i * 2.6) * u, 90 * v - 0.35 * u, 2 * u, 0.7 * u, 0, C.white, 0.2);
    paint(ctx, C.lit, i < k ? 1 : t >= RESET ? 1 - a : 0);
  }
  text(ctx, "✓ message_sent", x0 + pw, 90 * v, F.meta, C.lit, ease((t - STEPS[5].s - 0.3) / 0.3) * (1 - a), "right");
}

const visual: Visual = {
  loop: LOOP,
  stillT: 4.45,
  draw(ctx, t, w, h) {
    if (!C.bg) {
      for (const key of Object.keys(TOKENS) as (keyof typeof TOKENS)[]) C[key] = readToken(TOKENS[key]);
      const font = (spec: string) => `${spec} ${C.apple}`;
      Object.assign(PF, { clock: font("600 6.5px"), title: font("700 12px"), name: font("600 7.5px"), body: font("400 7px"), small: font("400 6.5px"), glyph: font("700 9px") });
    }
    const a = ease((t - RESET) / 0.55);
    ctx.textBaseline = "middle";
    box(ctx, 0, 0, w, h, 0, C.bg);
    phone(ctx, t, w, h, a);
    graph(ctx, t, w, h, a);
  },
};

export default visual;
