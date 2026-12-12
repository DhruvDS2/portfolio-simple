"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { loadScrollTrigger, loadSplitText, registerGsap, revealOnce, scrollToTarget, useReducedMotion, whenNearToggle } from "@/lib/motion";
import { readToken, tokenSeconds } from "@/lib/tokens";
import { MarkedWords } from "./words";
import a from "./about.module.css";

// The love line's scrub: its letters fly in over this share, then "Take a look" fades in over the rest.
const SHARE = { love: 2.6, take: 0.8 };
const CHAR_SPAN = 0.4; // of the love beat: one letter's own flight

const px = (name: string, fallback: number) => parseFloat(readToken(name)) || fallback;

// About part 2, all in flow and scrubbed by the reader's scroll: the love line (letter by letter) and "Take a look". Those
// reveals are forward-only
// (revealOnce); the tail then lifts and fades out over the screen before the Projects deck pins (#projects' top going from
// the bottom to the top of the viewport), both ways. "Take a look" glides to Projects on click. Reduced motion, or no JS:
// everything in flow, in colour.
export function AboutStage({
  loveLine,
  takeALook,
}: {
  loveLine: string;
  takeALook: string;
}) {
  const reduced = useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLParagraphElement>(null);
  const lift = useRef<HTMLDivElement>(null);
  const take = useRef<HTMLDivElement>(null);
  const arrow = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const stageEl = stage.current;
    const liftEl = lift.current;
    const takeEl = take.current;
    const section = stageEl?.closest("section");
    if (reduced || !stageEl || !liftEl || !takeEl || !section) return;
    registerGsap();
    let alive = true;
    let cleanup = () => {};

    Promise.all([loadScrollTrigger(), loadSplitText(), document.fonts.ready]).then(([, SplitText]) => {
      const projects = document.getElementById("projects");
      if (!alive || !projects) return;
      const split = line.current ? SplitText.create(line.current, { type: "words,chars" }) : null;
      if (split) gsap.set(split.words, { transformStyle: "preserve-3d" });
      const charX = px("--char-x", 120);
      const zMin = px("--char-z-min", 250);
      const zMax = px("--char-z-max", 450);
      const rot = px("--char-rot", 60);

      // "Take a look" is focusable and clickable only once it is (mostly) shown.
      let loved = 0;
      let lifted = 0;
      const live = () => {
        const on = loved > 0.95 && lifted < 0.5;
        if (takeEl.inert === on) takeEl.inert = !on;
      };

      const stopLove = revealOnce(
        line.current ?? liftEl,
        (tl) => {
          if (split) {
            const flight = SHARE.love * CHAR_SPAN;
            tl.fromTo(
              split.chars,
              {
                x: () => gsap.utils.random(-charX, charX),
                y: px("--char-y", 30),
                z: () => -gsap.utils.random(zMin, zMax),
                rotationX: () => gsap.utils.random(-rot, rot),
                opacity: 0,
              },
              {
                x: 0,
                y: 0,
                z: 0,
                rotationX: 0,
                opacity: 1,
                duration: flight,
                stagger: (SHARE.love - flight) / Math.max(1, split.chars.length - 1),
              },
              0,
            );
          }
          tl.fromTo(takeEl, { opacity: 0, y: px("--reveal-shift", 20) }, { opacity: 1, y: 0, duration: SHARE.take }, SHARE.love);
          tl.eventCallback("onUpdate", () => {
            loved = tl.progress();
            live();
          });
        },
        { start: "top 95%", end: "top 72%" },
      );

      const liftTween = gsap.fromTo(
        liftEl,
        { y: 0, opacity: 1 },
        {
          y: -px("--about-handoff-lift", 90),
          opacity: 0,
          ease: "none",
          scrollTrigger: {
            trigger: projects,
            start: "top bottom",
            end: "top top",
            scrub: true,
            invalidateOnRefresh: true,
            onToggle: (self) => void (liftEl.style.willChange = self.isActive ? "transform, opacity" : ""),
            onUpdate: (self) => {
              lifted = self.progress;
              live();
            },
          },
        },
      );
      const liftST = liftTween.scrollTrigger!;
      live();

      // The arrow bobs gently, only while About is near the screen.
      const bob = arrow.current
        ? gsap.to(arrow.current, {
            y: px("--bob-y", 5),
            duration: tokenSeconds("--bob-dur") || 0.9,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
            paused: true,
          })
        : null;
      const stopNear = whenNearToggle(section, (near) => (near ? bob?.play() : bob?.pause()));

      cleanup = () => {
        stopNear();
        bob?.kill();
        liftST.kill();
        liftTween.revert();
        stopLove();
        split?.revert();
        takeEl.inert = false;
        gsap.set([liftEl, arrow.current], { clearProps: "opacity,transform" });
      };
    });

    return () => {
      alive = false;
      cleanup();
    };
  }, [reduced]);

  return (
    <div ref={stage} className={a.stage}>
      <div ref={lift} className={a.tail}>
        <p ref={line} className={a.love}>
          <MarkedWords text={loveLine} />
        </p>
        <div ref={take} className={a.take}>
          <MagneticButton onClick={() => void scrollToTarget("#projects")}>
            <span ref={arrow} aria-hidden="true" className={a.arrow}>
              ↓
            </span>
            {takeALook}
          </MagneticButton>
        </div>
      </div>
    </div>
  );
}
