import { readToken } from "@/lib/tokens";
import type { Visual } from "./DemoWindow";

// Faxtract's review UI, light theme (referral-intake/web/src/styles/globals.css, web/DESIGN.md).
const FX = {
  bg: "#ffffff", surface: "#f7f8fa", surface2: "#eef1f4", border: "#e3e7ec", fg: "#121820", muted: "#4b5563", faint: "#5c6675", idle: "#5b6574",
  focus: "#0b6e66", focusTint: "rgba(11,110,102,0.10)", focusBand: "rgba(11,110,102,0.08)", boxIdle: "rgba(138,148,163,0.45)",
  ok: "#15734a", bad: "#be2b2b", badBg: "#fcf1f1", badBorder: "#efc2c2", shadow: "rgba(18,24,32,0.05)",
};
// rounded-sm 4 / rounded-md 6, relative to Faxtract's 13px body text.
const RADIUS_SM = 4 / 13;
const RADIUS_MD = 6 / 13;

// The page: a US-letter fax from corpus/generate_faxes.py (template_b labels, Arial-like ink), 100 units wide.
const PAPER = "#fbfbf8";
const INK = "#16181b";
const PAGE_H = 129.4;
const TILT = -0.024;
const VALUE_X = 37;
const rowY = (r: number) => 24 + r * 7.4;

const ROWS = ["Name of Patient:", "DOB:", "Gender:", "Contact Number:", "Insurance Company:", "Subscriber ID:", "Procedure:"]
  .concat(["CPT Code:", "Diagnosis Code:", "Stat / Routine:", "Ordering MD:", "Provider NPI:", "Date:"]);
const FIELDS: { row: number; fax: string; chip?: string }[] = [
  { row: 0, fax: "Doe, Jane" }, { row: 1, fax: "01/01/1970", chip: "1970-01-01" }, { row: 6, fax: "CT chest with contrast" },
  { row: 9, fax: "STAT", chip: "stat" }, { row: 10, fax: "Ann Example, MD" },
];
const STAT = 3;

// app/models.py Referral: unread fields are null, urgency defaults to "routine".
const JSON_LINES: { text: string; field?: number; value?: string; pending?: string }[] = [
  { text: "{" },
  { text: '  "patient_last_name": ', field: 0, value: '"Doe",', pending: "null," },
  { text: '  "patient_first_name": ', field: 0, value: '"Jane",', pending: "null," },
  { text: '  "patient_dob": ', field: 1, value: '"1970-01-01",', pending: "null," },
  { text: '  "requested_study":' },
  { text: "    ", field: 2, value: '"CT chest with contrast",', pending: "null," },
  { text: '  "urgency": ', field: 3, value: '"stat",', pending: '"routine",' },
  { text: '  "referring_provider_name":' },
  { text: "    ", field: 4, value: '"Ann Example, MD"', pending: "null" },
  { text: "}" },
];
const TARGET = FIELDS.map((_, i) => JSON_LINES.findIndex((l) => l.field === i));

const HIT = [1.0, 1.95, 2.9, 3.85, 4.8];
const DONE = 5.75;
const FADE = 7.25;
const KEYS: [number, number][] = [[0.35, 18], ...HIT.map((s, i): [number, number] => [s, rowY(FIELDS[i].row)]), [5.6, 126]];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => 1 - (1 - v) ** 3;
const smooth = (v: number) => v * v * (3 - 2 * v);
const prng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function beamY(t: number) {
  for (let i = 1; i < KEYS.length; i++) {
    const [[t0, y0], [t1, y1]] = [KEYS[i - 1], KEYS[i]];
    if (t < t1) return y0 + (y1 - y0) * smooth(clamp((t - t0) / (t1 - t0)));
  }
  return KEYS[KEYS.length - 1][1];
}

function init(ctx: CanvasRenderingContext2D) {
  const rnd = prng(1970);
  const [specks, streaks, text] = [new Path2D(), new Path2D(), new Path2D()];
  for (let i = 0; i < 180; i++) specks.rect(rnd() * 100, rnd() * PAGE_H, 0.2 + rnd() * 0.4, 0.2 + rnd() * 0.4);
  for (let i = 0; i < 3; i++) streaks.rect(0, 14 + i * 38 + rnd() * 24, 100, 0.2 + rnd() * 0.4);
  [[8.6, 52], [119, 40], [122.5, 26]].forEach(([y, len]) => text.rect(5.3, y, len, 1.1));
  ROWS.forEach((_, r) => {
    text.rect(VALUE_X - 0.5, rowY(r) + 2.3, 58, 0.2);
    if (FIELDS.some((f) => f.row === r)) return;
    for (let x = VALUE_X, n = 1 + Math.floor(rnd() * 3); n > 0; n--) {
      const word = 5 + rnd() * 12;
      text.rect(x, rowY(r) - 0.9, word, 1.8);
      x += word + 1.6;
    }
  });
  const fax = readToken("--font-apple") || "sans-serif";
  ctx.font = `400 3px ${fax}`;
  return {
    sans: readToken("--font-sans") || "sans-serif",
    mono: readToken("--font-mono") || "monospace",
    faxFonts: [`700 3px ${fax}`, `600 2.3px ${fax}`, `400 3px ${fax}`],
    faxW: FIELDS.map((f) => ctx.measureText(f.fax).width),
    noise: [[text, "rgba(22,24,27,0.32)"], [specks, "rgba(22,24,27,0.5)"], [streaks, "rgba(22,24,27,0.09)"]] as [Path2D, string][],
  };
}

let base: ReturnType<typeof init> | null = null;
let fonts: { u: number; label: string; meta: string; mono: string; monoMeta: string } | null = null;

function rect(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill?: string, edge?: string, lw = 0) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill ?? "transparent";
  ctx.fill();
  if (!edge) return;
  ctx.lineWidth = lw;
  ctx.strokeStyle = edge;
  ctx.stroke();
}

function label(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, color: string, alpha = 1, font?: string, align: CanvasTextAlign = "left") {
  if (font) ctx.font = font;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
}

const visual: Visual = {
  loop: 8,
  stillT: 4.1,
  draw(ctx, t, w, h) {
    const B = base ?? (base = init(ctx));
    const u = w / 100;
    const font = (weight: number, size: number, family: string) => `${weight} ${size * u}px ${family}`;
    const F = fonts?.u === u ? fonts : (fonts = { u, label: font(500, 2.1, B.sans), meta: font(400, 1.8, B.sans), mono: font(400, 2.2, B.mono), monoMeta: font(400, 1.8, B.mono) });
    const out = 1 - clamp((t - FADE) / 0.6);
    const [hair, rSm] = [0.2 * u, RADIUS_SM * 2.1 * u];
    ctx.textBaseline = "middle";
    rect(ctx, FX.surface2, 0, 0, 48 * u, h);
    rect(ctx, FX.bg, 48 * u, 0, w - 48 * u, h);
    rect(ctx, FX.border, 48 * u, 0, hair, h);

    const p = Math.min(0.4 * u, (0.84 * h) / PAGE_H);
    const [pcx, pcy, cos, sin] = [24 * u, h / 2, Math.cos(TILT), Math.sin(TILT)];
    const toCanvas = (x: number, y: number) => {
      const [lx, ly] = [(x - 50) * p, (y - PAGE_H / 2) * p];
      return [pcx + lx * cos - ly * sin, pcy + lx * sin + ly * cos];
    };
    ctx.save();
    ctx.transform(cos * p, sin * p, -sin * p, cos * p, pcx, pcy);
    ctx.translate(-50, -PAGE_H / 2);
    rect(ctx, FX.shadow, -0.5, 0.5, 101, PAGE_H + 0.5);
    rect(ctx, FX.shadow, -1.2, 1.5, 102.4, PAGE_H + 1.5);
    rect(ctx, PAPER, 0, 0, 100, PAGE_H);
    box(ctx, 3.5, 2.7, 93, 8.6, 0, undefined, INK, 0.3);
    label(ctx, "RADIOLOGY ORDER FORM", 5.3, 5.6, INK, 1, B.faxFonts[0]);
    ctx.font = B.faxFonts[1];
    ROWS.forEach((row, r) => ctx.fillText(row, 5.3, rowY(r)));
    ctx.font = B.faxFonts[2];
    FIELDS.forEach((f) => ctx.fillText(f.fax, VALUE_X, rowY(f.row)));
    for (const [path, color] of B.noise) {
      ctx.fillStyle = color;
      ctx.fill(path);
    }

    FIELDS.forEach((f, i) => {
      const [s, stat, y] = [t - HIT[i], i === STAT, rowY(f.row) - 2.5];
      if (s < -0.1) return;
      ctx.globalAlpha = clamp(s / 0.3) * out;
      box(ctx, VALUE_X - 0.9, y, B.faxW[i] + 1.8, 5, RADIUS_SM * 3, undefined, stat ? FX.badBorder : FX.boxIdle, 0.3);
      ctx.globalAlpha = clamp((s + 0.1) / 0.2) * (1 - clamp((s - 0.85) / 0.3));
      if (ctx.globalAlpha > 0) box(ctx, VALUE_X - 0.9, y, B.faxW[i] + 1.8, 5, RADIUS_SM * 3, stat ? FX.badBg : FX.focusTint, stat ? FX.bad : FX.focus, 0.5);
    });
    const by = beamY(t);
    ctx.globalAlpha = clamp((t - 0.15) / 0.2) * (1 - clamp((t - 5.6) / 0.2));
    rect(ctx, FX.focusBand, -1.5, by - 3.5, 103, 3.5);
    rect(ctx, FX.focus, -1.5, by - 0.3, 103, 0.6);
    ctx.globalAlpha = 1;
    ctx.restore();

    const [cx, cw, pad, lh, hh, fh] = [51 * u, 46 * u, 1.8 * u, 3.55 * u, 6 * u, 6.5 * u];
    const ch = hh + fh + 3.2 * u + JSON_LINES.length * lh;
    const cy = Math.max(u, (h - ch) / 2);
    const lineY = (i: number) => cy + hh + 1.6 * u + (i + 0.5) * lh;
    const valueX = (i: number) => cx + pad + JSON_LINES[i].text.length * 0.6 * 2.2 * u;
    box(ctx, cx, cy, cw, ch, RADIUS_MD * 2.1 * u, FX.surface, FX.border, hair);
    rect(ctx, FX.border, cx, cy + hh, cw, hair);
    rect(ctx, FX.border, cx, cy + ch - fh, cw, hair);
    label(ctx, "referral.json", cx + pad, cy + hh / 2, FX.muted, 1, F.label);
    label(ctx, "Synthetic data · no PHI", cx + cw - pad, cy + hh / 2, FX.faint, 1, F.meta, "right");

    ctx.font = F.mono;
    JSON_LINES.forEach((l, i) => {
      const [y, f, stat] = [lineY(i), l.field, l.field === STAT];
      if (f === undefined) return label(ctx, l.text, cx + pad, y, l.text.length === 1 ? FX.faint : FX.muted);
      const a = clamp((t - HIT[f] - 0.7 - (i - TARGET[f]) * 0.06) / 0.15) * out;
      ctx.globalAlpha = stat ? a : a * (1 - clamp((t - HIT[f] - 0.85) / 0.8));
      if (ctx.globalAlpha > 0) box(ctx, cx + pad / 2, y - lh / 2, cw - pad, lh, rSm, stat ? FX.badBg : FX.focusTint, stat ? FX.badBorder : undefined, hair);
      label(ctx, l.text, cx + pad, y, FX.muted);
      label(ctx, l.pending!, valueX(i), y, FX.faint, 1 - a);
      label(ctx, l.value!, valueX(i), y, stat ? FX.bad : FX.fg, a);
    });

    const [fx, fy] = [cx + pad, cy + ch - fh / 2];
    const done = clamp((t - DONE) / 0.2) * out;
    ctx.globalAlpha = (1 - done) * (0.725 + 0.275 * Math.cos(Math.PI * t));
    box(ctx, fx + 0.05 * u, fy - 0.45 * u, 0.9 * u, 0.9 * u, 0.45 * u, undefined, FX.idle, hair);
    label(ctx, "Processing", fx + 1.9 * u, fy, FX.muted, 1 - done, F.label);
    label(ctx, "✓", fx, fy, FX.ok, done);
    label(ctx, "Sent to RIS · AA", fx + 1.9 * u, fy, FX.fg, done);
    label(ctx, "HL7 ORM^O01", cx + cw - pad, fy, FX.faint, done, F.monoMeta, "right");

    FIELDS.forEach((f, i) => {
      const [s, stat, chip] = [t - HIT[i], i === STAT, f.chip ?? f.fax];
      if (s < 0 || s > 0.85) return;
      const k = ease(clamp((s - 0.08) / 0.62));
      const [sx, sy] = toCanvas(VALUE_X, rowY(f.row));
      const [ex, ey] = [valueX(TARGET[i]), lineY(TARGET[i])];
      const [mx, my] = [(sx + ex) / 2, Math.min(sy, ey) - 7 * u];
      const x = (1 - k) ** 2 * sx + 2 * (1 - k) * k * mx + k * k * ex;
      const y = (1 - k) ** 2 * sy + 2 * (1 - k) * k * my + k * k * ey;
      const alpha = clamp(s / 0.08) * (1 - clamp((s - 0.72) / 0.13));
      ctx.font = F.label;
      ctx.globalAlpha = alpha;
      box(ctx, x - 0.8 * u, y - 1.6 * u, ctx.measureText(chip).width + 1.6 * u, 3.2 * u, rSm, stat ? FX.badBg : FX.fg, stat ? FX.badBorder : undefined, hair);
      label(ctx, chip, x, y, stat ? FX.bad : FX.bg, alpha);
    });
    ctx.globalAlpha = 1;
  },
};

export default visual;
