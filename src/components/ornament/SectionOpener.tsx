"use client";

import { useEffect, useRef } from "react";
import { EASE_REVEAL, revealOnce } from "@/lib/motion";
import { readToken } from "@/lib/tokens";
import { Globe } from "./Globe";
import { Ornament } from "./Ornament";
import { Rule } from "./Rule";
import a from "./ornament.module.css";
import o from "./opener.module.css";

// `sub` is two lines split on " / ". Scrolling the opener in draws its line art (the rule, globes and ornament) and
// rises the title and sub, once and forward-only.
export function SectionOpener({ title, sub, id }: { title: string; sub: string; id?: string }) {
  const [first, second] = sub.split(" / ");
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const shift = parseFloat(readToken("--reveal-shift")) || 20;
    const pick = (selector: string) => el.querySelectorAll(selector);
    return revealOnce(
      el,
      (tl) => {
        tl.fromTo(pick(`.${a.rule}`), { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 0.6 }, 0);
        tl.fromTo(pick(`.${o.globe} .${a.d}`), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.6 }, 0);
        tl.fromTo(pick(`.${o.title}`), { opacity: 0, y: shift }, { opacity: 1, y: 0, ease: EASE_REVEAL, duration: 0.5 }, 0.1);
        tl.fromTo(pick(`.${o.sub}`), { opacity: 0, y: shift }, { opacity: 1, y: 0, ease: EASE_REVEAL, duration: 0.4 }, 0.3);
        tl.fromTo(pick(`.${o.ornament} .${a.d}`), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.5 }, 0.5);
        tl.fromTo(pick("[data-wipe]"), { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 0.5 }, 0.5);
      },
      { start: "clamp(top 85%)", end: "clamp(top 35%)" },
    );
  }, []);

  return (
    <header ref={root} className={o.opener}>
      <Globe R={200} r={118} className={`${o.globe} ${o.left}`} />
      <Globe R={200} r={118} className={`${o.globe} ${o.right}`} />
      <Rule className={o.rule} />
      <h2 id={id} className={o.title}>
        {title}
      </h2>
      <p className={o.sub}>
        {first}
        {second && <br />}
        {second}
      </p>
      <Ornament className={o.ornament} />
    </header>
  );
}
