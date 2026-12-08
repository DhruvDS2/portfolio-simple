"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { site } from "@content/site";
import { PRELOADER_SEEN_KEY } from "@/lib/constants";
import { EASE_MOVE, dur, ease, registerGsap, stagger } from "@/lib/motion";
import { tokenSeconds } from "@/lib/tokens";
import { seeded } from "@/lib/seed";

declare global {
  interface Window {
    __preloaderSafety?: number;
  }
}

// Runs while the HTML parses, before first paint: decides once per session whether the overlay shows (the first visit
// in a tab's session only; reloads, repeat visits and back-navigation go straight to the page). Reduced motion skips it,
// and so does arriving on a section (/#about, or a redirect from /about): the visitor asked for that section.
// If the animation script never starts (no JS bundle, slow device), the page is uncovered after 3s.
const decide = `(function(){
  var d = document.documentElement;
  try {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || location.hash.length > 1 || sessionStorage.getItem(${JSON.stringify(PRELOADER_SEEN_KEY)})) {
      sessionStorage.setItem(${JSON.stringify(PRELOADER_SEEN_KEY)}, "1");
      d.dataset.preloader = "done";
      return;
    }
    sessionStorage.setItem(${JSON.stringify(PRELOADER_SEEN_KEY)}, "1");
  } catch (e) {
    d.dataset.preloader = "done";
    return;
  }
  d.dataset.preloader = "running";
  window.__preloaderSafety = setTimeout(function () {
    if (d.dataset.preloader === "done") return;
    window.dispatchEvent(new Event("preloader:exit"));
    d.dataset.preloader = "done";
  }, 3000);
})();`;

// The layout never unmounts this, so the timeline is left to run; the flag absorbs Strict Mode's double effect.
let started = false;

export function Preloader() {
  useEffect(() => {
    const root = document.documentElement;
    if (started || root.dataset.preloader !== "running") return;
    started = true;

    const panel = document.querySelector<HTMLElement>("[data-preloader-panel]");
    const name = document.querySelector<HTMLElement>("[data-preloader-name]");
    const count = document.querySelector<HTMLElement>("[data-preloader-count]");
    if (!panel || !name || !count) {
      window.dispatchEvent(new Event("preloader:exit"));
      root.dataset.preloader = "done";
      return;
    }

    registerGsap();
    import("gsap/SplitText").then(({ SplitText }) => {
      if (root.dataset.preloader !== "running") return;
      clearTimeout(window.__preloaderSafety);
      gsap.registerPlugin(SplitText);
      const split = SplitText.create(name, { type: "words,chars" });
      const tilt = seeded("preloader");
      // expo.out letters are >99% at rest 70% into the tween. The count runs 0 → 100 over at least --dur-preloader-min
      // (3.5s) on expo.inOut; the exit starts once both the letters and the count are done.
      const lettersDone = stagger.letter * (split.chars.length - 1) + dur.reveal * 0.7;
      const countFor = tokenSeconds("--dur-preloader-min") || 3.5;
      const tally = { v: 0 };

      gsap.set(name, { opacity: 1 });
      gsap
        .timeline({
          onComplete: () => {
            root.dataset.preloader = "done";
            split.revert();
          },
        })
        .fromTo(
          split.chars,
          { yPercent: 60, rotate: () => tilt.range(-12, 12), opacity: 0 },
          { yPercent: 0, rotate: 0, opacity: 1, duration: dur.reveal, ease: ease.out, stagger: stagger.letter },
          0,
        )
        .to(tally, { v: 100, duration: countFor, ease: EASE_MOVE, onUpdate: () => void (count.textContent = String(Math.round(tally.v))) }, 0)
        .addLabel("exit", Math.max(countFor, lettersDone + dur.hold))
        .call(() => window.dispatchEvent(new Event("preloader:exit")), [], "exit")
        .to(name, { yPercent: -110, duration: dur.panel, ease: ease.inOut }, "exit")
        .to(count, { opacity: 0, duration: dur.tFast, ease: ease.inOut }, "exit")
        .fromTo(
          panel,
          { clipPath: "inset(0% 0% 0% 0%)" },
          { clipPath: "inset(0% 0% 100% 0%)", duration: dur.panel, ease: ease.inOut },
          "exit",
        );
    });
  }, []);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: decide }} />
      <div
        data-preloader-panel
        data-scheme="dark"
        aria-hidden="true"
        className="fixed inset-0 z-(--z-preloader) hidden items-center justify-center overflow-hidden bg-(--page-bg-intro) px-2 text-text [html[data-preloader=running]_&]:flex"
      >
        <p
          data-preloader-name
          className="text-center font-sans text-display leading-tight font-medium tracking-display uppercase opacity-0"
        >
          {site.name.toUpperCase()}
        </p>
        <span
          data-preloader-count
          className="absolute right-gutter bottom-gutter font-mono text-small tracking-label text-muted tabular-nums"
        >
          0
        </span>
      </div>
    </>
  );
}
