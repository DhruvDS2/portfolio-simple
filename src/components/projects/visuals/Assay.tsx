import { readToken } from "@/lib/tokens";
import type { Visual } from "./DemoWindow";

// Assay's dashboard (assay/design/tokens.css): the frame, the cards, the trace and its chip.
const BG = "#0B0C0E", SURFACE = "#121418", BORDER = "#1E2127", TEXT_2 = "#9BA1A9", LABEL = "#868C94";
const PASS = "#7EEBB8", PASS_BG = "#10251B", PASS_EDGE = "#1F4A33";
// Assay has no pink: its bg sits at the --pass-bg / --fail-bg lightness, the way Assay derives --warn-bg.
const PINK = "#FF8FC8", PINK_BG = "#2A1622";
// The shop under test (assay/app/templates/base.html) is unstyled system-ui HTML; the banner is mutations.visual_noise.
const PAGE = "#FFFFFF", INK = "#111111", MUTED = "#555555", RULE = "#CCCCCC", ROW_RULE = "#EEEEEE", LINK = "#0000EE";
const BTN = "#EFEFEF", BTN_EDGE = "#767676", BANNER = "#FFD54F";

const LOOP = 8;
// The end state fades out from FADE, then t = 0's frame fades in from RESET, so the loop is seamless.
const FADE = 7.55;
const RESET = 7.8;
const CLICKS = [0.9, 2.25, 3.2, 5.95, 6.7];
const PATH: [number, string][] = [
  [0, "rest"], [0.3, "rest"], [0.85, "input"], [1.85, "input"], [2.2, "search"], [2.6, "search"], [3.1, "close"],
  [3.6, "close"], [4.75, "old"], [5.25, "old"], [5.75, "add"], [6.15, "add"], [6.62, "checkout"], [LOOP, "checkout"],
];
const BEFORE = [["Canvas tote", "$18.00"], ["Wool scarf", "$24.00"], ["Desk lamp", "$42.00"]];
const AFTER = [["Wool scarf", "$24.00"], ["Silk scarf", "$38.00"]];
const STEP = 0, EVENT = 1, OK = 2;
const TRACE: [number, number, string][] = [
  [0.3, STEP, "goto /products"], [1.0, STEP, 'type "scarf"'],
  [2.25, STEP, "click Search"], [2.55, EVENT, "popup opened"],
  [3.2, STEP, "click ✕"], [3.35, OK, "popup closed"],
  [4.2, STEP, "find Add · row 1"], [4.9, EVENT, "visual_noise"],
  [5.2, STEP, "re-locate Add"], [5.95, OK, "added to cart"],
  [6.7, STEP, "click Checkout"], [6.85, STEP, "order #0042 placed"],
];
const ARROW = [0, 0, 0, 4.2, 1.1, 3.2, 1.9, 5, 2.6, 4.7, 1.8, 2.9, 3.2, 2.9];
const BOLT = [0.2, -1, -0.55, 0.15, 0, 0.15, -0.2, 1, 0.55, -0.15, 0, -0.15];
const CHEVRON = [-0.3, -0.6, 0.3, 0, -0.3, 0.6];
const CHECK = [-0.75, 0, -0.2, 0.55, 0.75, -0.6];
const CROSS = [[-1, -1, 1, 1], [1, -1, -1, 1]];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

type Ctx = CanvasRenderingContext2D;
let fam: string[] | null = null, fontW = 0;
// [family: sans / mono / system, weight, size in w/100]
const SIZES = { label: [0, 500, 2.1], chip: [0, 600, 2.1], mono: [1, 400, 2.45], path: [1, 400, 2.1], shop: [2, 400, 2.4], bold: [2, 600, 2.4], h1: [2, 700, 3.2] };
const F: Record<keyof typeof SIZES, string> = { label: "", chip: "", mono: "", path: "", shop: "", bold: "", h1: "" };

function fonts(w: number) {
  fam ??= [readToken("--font-sans") || "sans-serif", readToken("--font-mono") || "monospace", readToken("--font-apple") || "system-ui"];
  if (fontW === w) return F;
  for (const [key, [face, weight, size]] of Object.entries(SIZES)) F[key as keyof typeof SIZES] = `${weight} ${((size * w) / 100).toFixed(2)}px ${fam[face]}`;
  fontW = w;
  return F;
}

function paint(ctx: Ctx, fill: string, edge: string, lw: number) {
  if (fill) ctx.fillStyle = fill;
  if (fill) ctx.fill();
  if (!edge) return;
  ctx.strokeStyle = edge;
  ctx.lineWidth = lw;
  ctx.stroke();
}

function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, edge = "", lw = 0) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  paint(ctx, fill, edge, lw);
}

// A polyline from flat [x, y, ...] points in units of s; closed when it is filled.
function shape(ctx: Ctx, pts: number[], x: number, y: number, s: number, fill: string, edge = "", lw = 0) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 2) ctx.lineTo(x + pts[i] * s, y + pts[i + 1] * s);
  if (fill) ctx.closePath();
  paint(ctx, fill, edge, lw);
}

function text(ctx: Ctx, s: string, x: number, y: number, color: string, font = "", align: CanvasTextAlign = "left") {
  if (font) ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
}

const visual: Visual = {
  loop: LOOP,
  stillT: 5.6,
  draw(ctx, t, w, h) {
    const u = w / 100, f = fonts(w);
    const T = t >= RESET ? 0 : t;
    const fade = t >= RESET ? (t - RESET) / (LOOP - RESET) : 1 - clamp((t - FADE) / (RESET - FADE));
    const pad = 2.4 * u, head = 6.5 * u, hy = pad + head / 2;
    const sw = 57 * u, sh = h - 2 * pad, tx = pad + sw + 2 * u, tw = w - pad - tx;
    const px = pad + 1.4 * u, py = pad + head, pw = sw - 2.8 * u, ph = sh - head - 1.4 * u;
    const button = (x: number, y: number, bw: number, bh: number, label: string) => {
      box(ctx, x, y, bw, bh, 0.5 * u, BTN, BTN_EDGE, 0.2 * u);
      text(ctx, label, x + bw / 2, y + bh / 2, INK, f.shop, "center");
    };

    ctx.textBaseline = "middle";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    box(ctx, 0, 0, w, h, 0, BG);
    box(ctx, pad, pad, sw, sh, 1.8 * u, SURFACE, BORDER, 0.25 * u);
    box(ctx, tx, pad, tw, sh, 1.8 * u, SURFACE, BORDER, 0.25 * u);
    box(ctx, tx, py, tw, 0.25 * u, 0, BORDER);
    text(ctx, "SANDBOX", px + 0.8 * u, hy, LABEL, f.label);
    text(ctx, "AGENT TRACE", tx + 2.2 * u, hy, LABEL);
    box(ctx, px, py, pw, ph, u, PAGE);

    ctx.globalAlpha = fade;
    text(ctx, T < 6.8 ? "/products" : "/orders/42", px + pw - 0.8 * u, hy, TEXT_2, f.path, "right");
    ctx.save();
    box(ctx, px, py, pw, ph, u, "");
    ctx.clip();
    const bh = 5 * u, off = bh * smooth(clamp((T - 4.85) / 0.3));
    const x0 = px + 2.4 * u, x1 = px + pw - 2.4 * u;
    const Y = (v: number) => py + off + v * u;
    box(ctx, px, py, pw, off, 0, BANNER);
    text(ctx, "MEGA SALE — up to 70% off!", px + pw / 2, py + off - bh / 2, INK, f.bold, "center");
    text(ctx, "Assay Shop", x0, Y(3.6), LINK, f.shop);
    text(ctx, `Cart (${T >= 5.95 ? 1 : 0})`, x0 + 15 * u, Y(3.6), LINK);
    text(ctx, "Orders", x0 + 27 * u, Y(3.6), LINK);
    box(ctx, x0, Y(6.6), x1 - x0, 0.2 * u, 0, RULE);
    text(ctx, "Products", x0, Y(10.4), INK, f.h1);

    const iw = 28 * u, ih = 4.6 * u, iy = Y(13.6), focused = T >= 0.9 && T < 2.25;
    box(ctx, x0, iy, iw, ih, 0.5 * u, PAGE, focused ? INK : BTN_EDGE, (focused ? 0.35 : 0.2) * u);
    const typed = "scarf".slice(0, Math.max(0, Math.floor((T - 1) / 0.14)));
    text(ctx, typed, x0 + 1.2 * u, iy + ih / 2, INK, f.shop);
    if (focused && Math.floor(T * 3) % 2 === 0) ctx.fillRect(x0 + 1.4 * u + ctx.measureText(typed).width, iy + 1.1 * u, 0.2 * u, ih - 2.2 * u);
    button(x0 + iw + 1.5 * u, iy, 9 * u, ih, "Search");

    const rows = T >= 2.3 ? AFTER : BEFORE;
    text(ctx, "Product", x0, Y(21.2), INK, f.bold);
    text(ctx, "Price", x0 + 24 * u, Y(21.2), INK);
    box(ctx, x0, Y(23.6), x1 - x0, 0.2 * u, 0, ROW_RULE);
    rows.forEach(([name, price], i) => {
      const cy = Y(26.2 + i * 5.2);
      text(ctx, name, x0, cy, LINK, f.shop);
      text(ctx, price, x0 + 24 * u, cy, INK);
      button(x1 - 7 * u, cy - 1.9 * u, 7 * u, 3.8 * u, "Add");
      box(ctx, x0, cy + 2.6 * u, x1 - x0, 0.2 * u, 0, ROW_RULE);
    });
    const ck = Y(27.8 + rows.length * 5.2);
    button(x0, ck - 2.3 * u, 11 * u, 4.6 * u, "Checkout");
    if (T >= 6.8) text(ctx, "Order #0042 placed", x0 + 13 * u, ck, INK);
    const addY = Y(26.2);
    if (T >= 5.15 && T < 5.95) {
      ctx.save();
      ctx.globalAlpha = fade * clamp((T - 5.15) / 0.15);
      ctx.setLineDash([0.9 * u, 0.6 * u]);
      ctx.lineDashOffset = -T * 4 * u;
      box(ctx, x1 - 7.7 * u, addY - 2.6 * u, 8.4 * u, 5.2 * u, 0.9 * u, "", PASS_EDGE, 0.3 * u);
      ctx.restore();
    }
    const m = T < 2.5 || T >= 3.4 ? 0 : T < 3.2 ? smooth(clamp((T - 2.5) / 0.18)) : 1 - clamp((T - 3.22) / 0.15);
    const mw = 34 * u, mh = 17 * u, mx = px + (pw - mw) / 2, my = py + (ph - mh) / 2;
    if (m > 0) {
      ctx.globalAlpha = fade * m * 0.35;
      box(ctx, px, py, pw, ph, 0, INK);
      ctx.globalAlpha = fade * m;
      box(ctx, mx, my, mw, mh, 0.8 * u, PAGE, RULE, 0.2 * u);
      text(ctx, "Get 10% off today", mx + 2.4 * u, my + 4 * u, INK, f.bold);
      text(ctx, "Join our newsletter.", mx + 2.4 * u, my + 7.8 * u, MUTED, f.shop);
      box(ctx, mx + 2.4 * u, my + 10.6 * u, 14 * u, 4.2 * u, 0.5 * u, INK);
      text(ctx, "Subscribe", mx + 9.4 * u, my + 12.7 * u, PAGE, "", "center");
      for (const c of CROSS) shape(ctx, c, mx + mw - 3 * u, my + 3 * u, 0.9 * u, "", INK, 0.3 * u);
    }

    const spots: Record<string, number[]> = {
      rest: [px + pw * 0.72, py + ph * 0.86], input: [x0 + 14 * u, iy + ih / 2], search: [x0 + iw + 6 * u, iy + ih / 2],
      close: [mx + mw - 3 * u, my + 3 * u], old: [x1 - 3.5 * u, py + 26.2 * u], add: [x1 - 3.5 * u, addY], checkout: [x0 + 5.5 * u, ck],
    };
    let i = 0;
    while (i < PATH.length - 2 && T >= PATH[i + 1][0]) i++;
    const a = spots[PATH[i][1]], b = spots[PATH[i + 1][1]];
    const k = smooth(clamp((T - PATH[i][0]) / (PATH[i + 1][0] - PATH[i][0])));
    const cx = a[0] + (b[0] - a[0]) * k, cy = a[1] + (b[1] - a[1]) * k;
    for (const c of CLICKS) {
      const r = (T - c) / 0.4, rad = (0.8 + 2.6 * r) * u;
      if (r < 0 || r >= 1) continue;
      ctx.globalAlpha = fade * 0.55 * (1 - r);
      box(ctx, cx - rad, cy - rad, 2 * rad, 2 * rad, rad, "", INK, 0.25 * u);
    }
    ctx.globalAlpha = fade;
    shape(ctx, ARROW, cx, cy, 0.85 * u, INK, PAGE, 0.22 * u);
    ctx.restore();

    const lx = tx + 2.2 * u, lh = 3.4 * u;
    let y = py + 3 * u;
    for (const [at, kind, s] of TRACE) {
      if (T < at) break;
      const e = clamp((T - at) / 0.2);
      const ly = y + (1 - e) * 0.8 * u;
      ctx.globalAlpha = fade * e;
      if (kind !== STEP) box(ctx, lx - 0.8 * u, ly - lh / 2 + 0.3 * u, tw - 2.8 * u, lh - 0.6 * u, 0.8 * u, kind === EVENT ? PINK_BG : PASS_BG);
      if (kind === EVENT) shape(ctx, BOLT, lx + 0.9 * u, ly, 1.1 * u, PINK);
      else shape(ctx, kind === OK ? CHECK : CHEVRON, lx + 0.9 * u, ly, u, "", kind === OK ? PASS : LABEL, 0.3 * u);
      text(ctx, s, lx + 2.8 * u, ly, kind === EVENT ? PINK : kind === OK ? PASS : TEXT_2, f.mono);
      y += lh;
    }
    if (T >= 7) {
      const label = "RECOVERED 2/2";
      const ch = 4 * u, cy = y + 0.6 * u;
      ctx.globalAlpha = fade * clamp((T - 7) / 0.25);
      ctx.font = f.chip;
      box(ctx, lx - 0.8 * u, cy - ch / 2, ctx.measureText(label).width + 5.2 * u, ch, ch / 2, PASS_BG);
      box(ctx, lx + 0.4 * u, cy - 0.6 * u, 1.2 * u, 1.2 * u, 0.6 * u, PASS);
      text(ctx, label, lx + 2.4 * u, cy, PASS);
    }
    ctx.globalAlpha = 1;
  },
};

export default visual;
