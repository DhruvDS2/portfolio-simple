"use client";

import { createElement, useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { EASE_REVEAL, revealOnce } from "@/lib/motion";
import { readToken } from "@/lib/tokens";

type Tag = "header" | "div" | "p" | "li";

// A block fading in while rising --reveal-shift (20px), driven by scroll and forward-only (see revealOnce). Without JS
// (or under reduced motion) the content is simply shown.
export function RevealBlock({ as = "div", className, children }: { as?: Tag; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const shift = parseFloat(readToken("--reveal-shift")) || 20;
    return revealOnce(el, (tl) => {
      tl.fromTo(el, { opacity: 0, y: shift }, { opacity: 1, y: 0, ease: EASE_REVEAL });
      tl.eventCallback("onComplete", () => void gsap.set(el, { clearProps: "transform" }));
    });
  }, []);

  return createElement(as, { ref, className }, children);
}
