import { readToken } from "@/lib/tokens";
import type { Visual } from "./DemoWindow";

// tokens.css has no pink or amber, so the diff and patch states define their own
const PINK = "#ff8fb1";
const AMBER = "#f5b94a";

// Illustrative snippets, not from the hackathon repo: one interest step in COBOL and its Java rewrite, line for line
const COBOL = [
  "01 WS-BAL  PIC S9(7)V99.",
  "01 WS-RATE PIC V9(5).",
  "01 WS-INT  PIC S9(7)V99.",
  "COMPUTE WS-INT ROUNDED =",
  "    WS-BAL * WS-RATE / 12.",
  "ADD WS-INT TO WS-BAL.",
  "DISPLAY WS-BAL.",
];
const JAVA = [
  "BigDecimal bal = r.bal;",
  "BigDecimal rate = r.rate;",
  "BigDecimal intr;",
  "intr = bal.multiply(rate)",
  "  .divide(N12, 2, HALF_UP);",
  "bal = bal.add(intr);",
  "return bal;",
];
const LEGACY = { title: "legacy", file: "INTEREST.CBL", lines: COBOL, nos: COBOL.map((_, i) => String(41 + i)) };
const REWRITE = { title: "rewrite", file: "Interest.java", lines: JAVA, nos: JAVA.map((_, i) => String(8 + i)) };
const PATCH = "HALF_UP";
const PATCH_LINE = 4;

// Nine cases a loop. The IDs aren't sequential so the stream wraps without a jump. CASES[DIFF] is off by a cent, then patched.
const CASES = ["#2234", "#1153", "#9072", "#4418", "#6630", "#3047", "#7781", "#5126", "#8395"];
const OUT = ["10482.17", "2284.50", "731.09", "15620.44", "4097.83", "1204.37", "8815.26", "362.71", "23940.05"];
const BAD = "1204.36";
const DIFF = 5;
const STEP = 0.8;
const DIFF_STEP = 1.6;
const FLIP = 0.8;
const START = CASES.map((_, k) => k * STEP + (k > DIFF ? DIFF_STEP - STEP : 0));
const LOOP = START[CASES.length - 1] + STEP;
const RESULT = ["✓ match", "✗ diff", "✓ patched"];

// The executing line per case: [line, seconds held], sliding to the next line in the last SLIDE seconds
type Seg = [line: number, dur: number];
const RUN: Seg[] = [[3, 0.2], [4, 0.2], [5, 0.2], [6, 0.2]];
const RUN_DIFF: Seg[] = [[3, 0.2], [4, 1.0], [5, 0.2], [6, 0.2]];
const SLIDE = 0.08;

const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

function lineAt(seq: Seg[], tau: number) {
  let at = 0;
  let i = 0;
  while (i < seq.length - 1 && tau >= at + seq[i][1]) at += seq[i++][1];
  const [line, dur] = seq[i];
  const next = seq[(i + 1) % seq.length][0];
  return line + (next - line) * ease((tau - at - dur + SLIDE) / SLIDE);
}

type Palette = Record<"bg" | "pane" | "line" | "ink" | "text" | "accent" | "mono" | "sans", string>;
let C: Palette | null = null;
let F = { w: -1, code: "", small: "", row: "", label: "" };

function pane(ctx: CanvasRenderingContext2D, c: Palette, u: number, x: number, pw: number, side: typeof LEGACY, pos: number, band: string, patch: string | null) {
  const { title, file, lines, nos } = side;
  const y = 2 * u;
  const hh = 3.8 * u;
  const lh = 3.45 * u;
  const top = y + hh + 0.9 * u;
  const cw = 1.5 * u;
  ctx.beginPath();
  ctx.roundRect(x, y, pw, hh + 1.8 * u + lines.length * lh, 1.2 * u);
  ctx.fillStyle = c.pane;
  ctx.fill();
  ctx.strokeStyle = c.line;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y + hh);
  ctx.lineTo(x + pw, y + hh);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.font = F.label;
  ctx.fillStyle = c.text;
  ctx.fillText(title, x + 1.6 * u, y + hh / 2);
  ctx.textAlign = "right";
  ctx.font = F.small;
  ctx.fillStyle = c.ink;
  ctx.fillText(file, x + pw - 1.6 * u, y + hh / 2);

  const by = top + pos * lh;
  ctx.fillStyle = band;
  ctx.globalAlpha = 0.14;
  ctx.fillRect(x + 1, by, pw - 2, lh);
  ctx.globalAlpha = 1;
  ctx.fillRect(x + 1, by, 0.45 * u, lh);

  const cur = Math.round(pos);
  for (let i = 0; i < lines.length; i++) {
    ctx.fillStyle = i === cur ? band : c.ink;
    ctx.globalAlpha = i === cur ? 1 : 0.5;
    ctx.fillText(nos[i], x + 3.9 * u, top + (i + 0.5) * lh);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
  ctx.font = F.code;
  const cx = x + 5.2 * u;
  for (let i = 0; i < lines.length; i++) {
    const s = lines[i];
    const ly = top + (i + 0.5) * lh;
    const k = patch && i === PATCH_LINE ? s.indexOf(PATCH) : -1;
    ctx.fillStyle = i === cur ? c.text : c.ink;
    if (k < 0) {
      ctx.fillText(s, cx, ly);
      continue;
    }
    ctx.fillText(s.slice(0, k), cx, ly);
    ctx.fillText(s.slice(k + PATCH.length), cx + (k + PATCH.length) * cw, ly);
    ctx.fillStyle = patch!;
    ctx.fillText(PATCH, cx + k * cw, ly);
  }
}

function stream(ctx: CanvasRenderingContext2D, c: Palette, u: number, w: number, h: number, cur: number, tau: number) {
  const sy = 33.9 * u;
  const head = sy + 3.4 * u;
  const bottom = h - 1.5 * u;
  const rh = 4.2 * u;
  const [x0, xCase, xLeg, xRew, xRes] = [2 * u, 3.5 * u, 40 * u, 63 * u, 72 * u];

  ctx.font = F.label;
  ctx.fillStyle = c.ink;
  ctx.textAlign = "left";
  ctx.fillText("case", xCase, sy + 1.7 * u);
  ctx.fillText("result", xRes, sy + 1.7 * u);
  ctx.textAlign = "right";
  ctx.fillText("legacy out", xLeg, sy + 1.7 * u);
  ctx.fillText("rewrite out", xRew, sy + 1.7 * u);
  ctx.fillStyle = c.line;
  ctx.fillRect(x0, head, w - 2 * x0, 1);
  ctx.fillRect(46 * u, sy, 1, bottom - sy);
  ctx.fillRect(68 * u, sy, 1, bottom - sy);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, head + 0.5, w, bottom - head);
  ctx.clip();
  ctx.font = F.row;
  const e = ease(tau / 0.25);
  for (let a = 0; a < 7; a++) {
    const top = bottom - (a + e) * rh;
    const fade = Math.min(1, Math.max(0, (top + rh - head) / (2 * rh))) * (a === 0 ? e : 1);
    if (fade <= 0) continue;
    const k = (cur - a + CASES.length) % CASES.length;
    const state = k !== DIFF ? 0 : a === 0 && tau < FLIP ? 1 : 2;
    const tone = state === 1 ? PINK : state === 2 ? AMBER : c.accent;
    const live = a === 0 ? e : a === 1 ? 1 - e : 0;
    if (state || live) {
      ctx.globalAlpha = fade * (state ? 0.12 : 0.05 * live);
      ctx.fillStyle = state ? tone : c.text;
      ctx.fillRect(x0, top + 1, w - 2 * x0, rh - 2);
    }
    const y = top + rh / 2;
    ctx.globalAlpha = fade;
    ctx.textAlign = "right";
    ctx.fillStyle = c.text;
    ctx.fillText(OUT[k], xLeg, y);
    ctx.fillStyle = state ? tone : c.text;
    ctx.fillText(state === 1 ? BAD : OUT[k], xRew, y);
    ctx.textAlign = "left";
    ctx.fillStyle = c.text;
    ctx.fillText(CASES[k], xCase, y);
    ctx.fillStyle = tone;
    ctx.fillText(RESULT[state], xRes, y);
  }
  ctx.restore();
}

const visual: Visual = {
  loop: LOOP,
  stillT: START[DIFF] + 0.6,
  draw(ctx, t, w, h) {
    C ??= {
      bg: readToken("--demo-body-bg-dark"),
      pane: readToken("--demo-bar-bg-dark"),
      line: readToken("--demo-line-dark"),
      ink: readToken("--demo-bar-ink-dark"),
      text: readToken("--text-on-dark"),
      accent: readToken("--accent-on-dark"),
      mono: readToken("--font-mono"),
      sans: readToken("--font-sans"),
    };
    const u = w / 100;
    if (F.w !== w) {
      F = { w, code: `${2.5 * u}px ${C.mono}`, small: `${1.9 * u}px ${C.mono}`, row: `${2.4 * u}px ${C.mono}`, label: `600 ${2.1 * u}px ${C.sans}` };
    }

    let cur = 0;
    while (cur < CASES.length - 1 && t >= START[cur + 1]) cur++;
    const tau = t - START[cur];
    const diff = cur === DIFF;
    const pos = lineAt(diff ? RUN_DIFF : RUN, tau);
    const held = diff && tau >= 0.2 && tau < 1.2;
    const flag = held ? (tau < FLIP ? PINK : AMBER) : C.accent;
    const pw = (w - 5.6 * u) / 2;

    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.textBaseline = "middle";
    pane(ctx, C, u, 2 * u, pw, LEGACY, pos, C.accent, null);
    pane(ctx, C, u, 3.6 * u + pw, pw, REWRITE, pos, flag, held && tau >= FLIP ? AMBER : null);
    stream(ctx, C, u, w, h, cur, tau);
  },
};

export default visual;
