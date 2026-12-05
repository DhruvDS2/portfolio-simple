"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CustomEase } from "gsap/CustomEase";
import { site } from "@content/site";
import { links, type AskAiLink } from "@/lib/askAi";
import { dur, revealOnce, scrollToTarget } from "@/lib/motion";
import { readToken, tokenSeconds } from "@/lib/tokens";
import f from "./footer.module.css";

function tokenEase() {
  const n = (readToken("--ft-ease").match(/-?[\d.]+/g) ?? []).map(Number);
  return n.length === 4 ? CustomEase.create("footerEase", `M0,0 C${n[0]},${n[1]} ${n[2]},${n[3]} 1,1`) : "none";
}

// The left block and the ask box slide in from their sides.
export function FooterMotion({ className, children }: { className: string; children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = inner.current;
    const footer = el?.parentElement;
    if (!el || !footer) return;
    return revealOnce(
      footer,
      (tl) => {
        const shift = parseFloat(readToken("--ft-shift"));
        const ease = tokenEase();
        const part = (name: string) => el.querySelector(`[data-reveal="${name}"]`);
        tl.fromTo(part("left"), { x: -shift, opacity: 0 }, { x: 0, opacity: 1, duration: dur.reveal, ease }, 0);
        tl.fromTo(part("right"), { x: shift, opacity: 0 }, { x: 0, opacity: 1, duration: dur.reveal, ease }, tokenSeconds("--ft-center-delay"));
      },
      { start: "top bottom", end: "bottom bottom" },
    );
  }, []);

  return (
    <div ref={inner} className={className}>
      {children}
    </div>
  );
}

// The existing deep links; a typed question is added to the end of their prompt.
export function AskAi() {
  const t = site.ui.footer;
  const [items, setItems] = useState<AskAiLink[]>([]);
  const [question, setQuestion] = useState("");
  useEffect(() => setItems(links(site.siteUrl)), []);
  const extra = question.trim() ? encodeURIComponent(` ${t.askThen} ${question.trim()}`) : "";

  return (
    <div className={f.ask}>
      <div className={f.box}>
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t.askPlaceholder}
          aria-label={t.askPlaceholder}
          className={f.input}
        />
        <div className={f.engines}>
          {items.map((l) => (
            <a key={l.name} href={l.href + extra} target="_blank" rel="noopener noreferrer" className={f.engine}>
              {l.name} <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </div>
      <p className={f.caption}>{t.askCaption}</p>
    </div>
  );
}

export function BackToTop({ className }: { className: string }) {
  return (
    <button type="button" onClick={() => scrollToTarget(0)} aria-label={site.ui.footer.backToTop} className={className}>
      <span aria-hidden="true">↑</span>
    </button>
  );
}
