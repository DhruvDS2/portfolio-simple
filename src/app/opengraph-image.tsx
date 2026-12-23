import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@content/site";

// The link card X, LinkedIn and iMessage show for the site (mock B, 2026-12-22).
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${site.name}: ${site.intro.line.replaceAll("*", "")}`;

const file = (path: string) => readFileSync(join(process.cwd(), path));

// next/og draws on a fixed canvas with no CSS variables: colours are read out of design/tokens.css by name,
// and the card's type scale (px on the 1200 × 630 canvas) lives here.
const tokens = file("design/tokens.css").toString();
const token = (name: string) => {
  const match = tokens.match(new RegExp(`(?:^|\\s)${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match) throw new Error(`opengraph-image: no hex token ${name}`);
  return match[1];
};
const mix = (a: string, b: string, weight: number) => {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const mixed = [0, 1, 2].map((i) => Math.round(channel(a, i) * weight + channel(b, i) * (1 - weight)));
  return `#${mixed.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};
const ink = token("--ink");
const paper = token("--paper");
const navy = token("--navy");
const lineDark = token("--line-dark");
const inkMuted = mix(ink, paper, 0.66);
const type = { name: 104, line: 36, accent: 40, label: 20 };

const dataUrl = (path: string, mime: string) => `data:${mime};base64,${file(path).toString("base64")}`;
const host = new URL(site.siteUrl).host;
const sections = [site.ui.sections.projects, site.ui.sections.experience, site.ui.sections.life].join(" · ");

function Portrait() {
  // hero.jpg is 1600 × 2400; the circle shows the 1600 px square from y = 120 (hair to collar).
  const box = 184;
  const scale = box / 1600;
  return (
    <div style={{ display: "flex", position: "relative", width: box, height: box, borderRadius: box / 2, overflow: "hidden", flexShrink: 0 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={dataUrl("public/photos/hero.jpg", "image/jpeg")}
        alt=""
        width={1600 * scale}
        height={2400 * scale}
        style={{ position: "absolute", left: 0, top: -120 * scale }}
      />
    </div>
  );
}

// intro.line with its "*…*" words in the accent face, split into words so it wraps like running text.
function Line() {
  const words = site.intro.line.split("*").flatMap((part, i) =>
    i % 2 === 1
      ? [<span key="accent" style={{ fontFamily: "Cormorant Garamond", fontStyle: "italic", fontWeight: 500, fontSize: type.accent, color: navy }}>{part}</span>]
      : part.split(" ").filter(Boolean).map((word) => <span key={`${i}-${word}`}>{word}</span>),
  );
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "baseline",
        columnGap: type.line * 0.26,
        rowGap: type.line * 0.3,
        marginTop: 14,
        fontFamily: "Instrument Serif",
        fontSize: type.line,
        lineHeight: 1.2,
        color: inkMuted,
      }}
    >
      {words}
    </div>
  );
}

function Card() {
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: size.width, height: size.height, padding: "96px 80px 60px", backgroundColor: paper, color: ink }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        <Portrait />
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 48 }}>
          <div style={{ fontFamily: "Instrument Serif", fontSize: type.name, letterSpacing: "-0.01em", lineHeight: 1 }}>{site.name}</div>
          <Line />
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", height: 2, backgroundColor: lineDark }} />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 28,
            fontFamily: "JetBrains Mono",
            fontSize: type.label,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: inkMuted,
          }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={dataUrl("src/app/icon.png", "image/png")} alt="" width={40} height={40} />
            <span style={{ marginLeft: 16 }}>{sections}</span>
          </div>
          <span>{host}</span>
        </div>
      </div>
    </div>
  );
}

export default function OpengraphImage() {
  const font = (name: string, path: string, weight: 400 | 500, style: "normal" | "italic" = "normal") => ({
    name,
    data: file(`src/assets/og/${path}`),
    weight,
    style,
  });
  return new ImageResponse(<Card />, {
    ...size,
    fonts: [
      font("Instrument Serif", "InstrumentSerif-Regular.ttf", 400),
      font("Cormorant Garamond", "CormorantGaramond-MediumItalic.ttf", 500, "italic"),
      font("JetBrains Mono", "JetBrainsMono-Regular.ttf", 400),
    ],
  });
}
