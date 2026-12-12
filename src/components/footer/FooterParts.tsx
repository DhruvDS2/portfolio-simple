"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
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

// The left block and the ask row slide in from their sides.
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

// One serif line: the italic lead-in, then the deep links with thin dividers between them.
export function AskAi() {
  const [items, setItems] = useState<AskAiLink[]>([]);
  useEffect(() => setItems(links(site.ui.footer.askPrompt)), []);

  return (
    <p className={f.ask}>
      <span className={f.lead}>{site.ui.footer.askCaption}</span>
      <span className={f.engines}>
        {items.map((l, i) => (
          <Fragment key={l.name}>
            {i > 0 && <span aria-hidden="true" className={f.divider} />}
            <a href={l.href} target="_blank" rel="noopener noreferrer" className={f.engine}>
              {l.name}
            </a>
          </Fragment>
        ))}
      </span>
    </p>
  );
}

export function BackToTop({ className, iconClassName }: { className: string; iconClassName: string }) {
  return (
    <button type="button" onClick={() => scrollToTarget(0)} aria-label={site.ui.footer.backToTop} className={className}>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className={iconClassName}>
        <path d="M12 19V5M6 11l6-6 6 6" />
      </svg>
    </button>
  );
}
