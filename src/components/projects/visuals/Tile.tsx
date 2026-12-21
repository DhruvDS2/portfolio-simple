import type { CSSProperties, JSX } from "react";
import { site, type VisualName } from "@content/site";
import t from "./tile.module.css";

export type TileText = { name: string; color?: string; tagline?: string; caption?: string; detail?: string; building?: boolean };

const n = (i: number) => ({ "--n": i }) as CSSProperties;
const isLight = (hex: string) => {
  const c = parseInt(hex.slice(1), 16);
  return 0.299 * (c >> 16) + 0.587 * ((c >> 8) & 255) + 0.114 * (c & 255) > 150;
};

function Assay() {
  return (
    <div className={t.browser}>
      <i /><i /><i /><i />
      <span className={t.popup}>⚡ subscribe! ✕</span>
      <span className={t.recovered}>✓ recovered</span>
    </div>
  );
}

const HOT = new Set([2, 7, 13, 16, 21, 27, 30, 35, 40, 45]);
const RISK = new Set([5, 18, 33, 43]);
function Kindling() {
  return (
    <div className={t.dots}>
      {Array.from({ length: 48 }, (_, i) => (
        <i key={i} data-k={HOT.has(i) ? "hot" : RISK.has(i) ? "risk" : undefined} style={n(i)} />
      ))}
    </div>
  );
}

function Faxtract() {
  return (
    <div className={t.fax}>
      <div className={t.page}><i /><i /><i /><i /><i /><i /></div>
      <code className={t.json}>
        {'{"exam":"MRI",\n "priority":"'}<b>STAT</b>{'"}'}
      </code>
    </div>
  );
}

function PhoneGym() {
  return (
    <div className={t.gym}>
      <div className={t.phone}><i /></div>
      <ol className={t.nodes}>
        {["home", "settings", "wi-fi"].map((label, i) => (
          <li key={label} data-filled={i === 1 || undefined} style={n(i)}>{label}</li>
        ))}
      </ol>
    </div>
  );
}

const LINES = [["MOVE WS-AMT", "setAmount()"], ["COMPUTE WS-INT", "computeInterest()"], ["PERFORM 1400-FEES", "computeFees()"]];
function ShadowDiff() {
  return (
    <ol className={t.code}>
      {LINES.map(([cobol, modern], i) => (
        <li key={cobol} style={n(i)}>{cobol} → {modern} <b>✓</b></li>
      ))}
    </ol>
  );
}

const STEPS = ["Read email", "Bind & Issue", "Verified"];
function Endorse() {
  return (
    <ol className={t.ledger}>
      {STEPS.map((step, i) => (
        <li key={step} style={n(i)}>{step}</li>
      ))}
    </ol>
  );
}

const arts: Record<VisualName, () => JSX.Element> = { assay: Assay, kindling: Kindling, faxtract: Faxtract, phonegym: PhoneGym, shadowdiff: ShadowDiff, endorse: Endorse };

// The card window's body: a full-bleed colour with the four corner lines and the project's small illustration, which plays
// its one move while `on`. A project without its own tile is the default colour, text only.
export function Tile({ art, on, name, color, tagline, caption, detail, building }: TileText & { art: VisualName; on: boolean }) {
  const Art = color ? arts[art] : null;
  return (
    <div data-on={on || undefined} data-light={!color || isLight(color) || undefined} style={color ? ({ "--tile-bg": color } as CSSProperties) : undefined} className={t.tile}>
      <span className={t.name}>{name}</span>
      {building && (
        <span className={`${t.tagline} ${t.building}`}>
          <i className={t.live} />
          {site.ui.projects.building}
        </span>
      )}
      {tagline && <span className={building ? `${t.tagline} ${t.narrow}` : t.tagline}>{tagline}</span>}
      {caption && <span className={t.caption}>{caption}</span>}
      {detail && <span className={t.detail}>{detail}</span>}
      {Art && <div className={t.art}><Art /></div>}
    </div>
  );
}
