import { Cormorant_Garamond, Geist, Hedvig_Letters_Serif, Imperial_Script, Instrument_Serif, Inter_Tight, JetBrains_Mono } from "next/font/google";

// FINAL v2 type, self-hosted by next/font with display: swap and metric-matched fallbacks (the swap never shifts layout).
// Display: Instrument Serif (regular + italic). Body: Hedvig Letters Serif. Buttons and pills: Inter Tight. Labels and nav: JetBrains Mono. Project cards and the
// panel use the Apple system stack (--font-apple in design/tokens.css), which needs no download; the card's kicker / stack line is Geist 500 (--font-card).
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
  adjustFontFallback: true,
});
// Script: Imperial Script, for the logo, the hero name, section titles, a few accent words and the footer "Say hi". Preloaded: the hero name is above the fold.
const imperial = Imperial_Script({ subsets: ["latin"], weight: "400", variable: "--font-imperial", display: "swap", adjustFontFallback: true });
// Accent: Cormorant Garamond italic 500 for the blue inline words inside sentences. Preloaded: the hero line uses it above the fold.
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: "500",
  style: "italic",
  variable: "--font-cormorant",
  display: "swap",
  adjustFontFallback: true,
});
// Body text: Hedvig Letters Serif (one weight, optical-size axis). Preloaded: the hero description is above the fold.
const hedvig = Hedvig_Letters_Serif({ subsets: ["latin"], axes: ["opsz"], variable: "--font-hedvig", display: "swap", adjustFontFallback: true });
const interTight = Inter_Tight({ subsets: ["latin"], variable: "--font-inter-tight", display: "swap", adjustFontFallback: true });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono", display: "swap", adjustFontFallback: true });
const geist = Geist({ subsets: ["latin"], weight: "500", variable: "--font-geist", display: "swap", adjustFontFallback: true });

export const fontVariables = `${instrument.variable} ${imperial.variable} ${cormorant.variable} ${hedvig.variable} ${interTight.variable} ${jetbrainsMono.variable} ${geist.variable}`;
