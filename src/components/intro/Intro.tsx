"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { Emph } from "@/components/ui/Emph";
import { DESKTOP_QUERY } from "@/lib/constants";
import { dur, ease, prefersReducedMotion, registerGsap, stagger, withScrollTrigger } from "@/lib/motion";
import { readToken } from "@/lib/tokens";
import { isSectionId } from "@/lib/sections";
import { afterPreloader } from "./preloader";
import s from "./intro.module.css";

type Props = {
  name: string;
  line: string;
  meta: string;
  details: { label: string; value: string }[];
  portrait: ReactNode;
  children?: ReactNode;
};

// Landing on a section of the single scroll (/#about … /#hi, e.g. back from a case study) shows the hero already settled.
function returning(): boolean {
  return isSectionId(decodeURIComponent(window.location.hash.slice(1)));
}

// A 50/50 grid: the portrait on the right, the details on the left (stacked on phones: the details first, then the portrait). The
// Dallas pill (children) tops the left column. The name is painted in its final form from the first frame (it is the LCP);
// once the preloader has left, the rest rises in behind it.
export function Intro({ name, line, meta, details, portrait, children }: Props) {
  const root = useRef<HTMLElement>(null);
  const bg = useRef<HTMLDivElement>(null);
  const drift = useRef<HTMLDivElement>(null);
  const [first, ...rest] = name.split(" ");

  useLayoutEffect(() => {
    if (prefersReducedMotion() || returning()) root.current!.dataset.intro = "done";
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el || el.dataset.intro === "done") return;
    registerGsap();
    let tween: gsap.core.Tween | undefined;
    let bgTween: gsap.core.Tween | undefined;
    const cancel = afterPreloader(() => {
      bgTween = gsap.fromTo(bg.current, { opacity: 0 }, { opacity: 1, duration: dur.reveal, ease: ease.out });
      tween = gsap.fromTo(
        el.querySelectorAll("[data-reveal]"),
        { autoAlpha: 0, yPercent: 40 },
        {
          autoAlpha: 1,
          yPercent: 0,
          duration: dur.reveal,
          ease: ease.out,
          stagger: stagger.base,
          clearProps: "opacity,visibility,transform",
          onComplete: () => void (el.dataset.intro = "done"),
        },
      );
    }, dur.hero * 3);
    return () => {
      cancel();
      tween?.kill();
      bgTween?.kill();
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    return withScrollTrigger(() => {
      const tween = gsap.to(drift.current, {
        y: -parseFloat(readToken("--hero-bg-drift")),
        ease: "none",
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
          onToggle: (self) => void (drift.current!.style.willChange = self.isActive ? "transform" : ""),
        },
      });
      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    });
  }, []);

  return (
    <section ref={root} data-intro="pending" aria-labelledby="intro-name" className={s.root}>
      <div className={s.text}>
        <div ref={bg} aria-hidden="true" className={s.bg}>
          <div ref={drift} className={s.drift}>
            <div className={s.flip}>
              <Image src="/photos/hero-bg.jpg" alt="" fill priority sizes={`${DESKTOP_QUERY} 180vh, 72vh`} className={s.bgImage} />
            </div>
          </div>
        </div>
        <div data-reveal className={s.pill}>
          {children}
        </div>
        <div className={s.bottom}>
          <p data-reveal data-hero-kicker className={s.meta}>
            {meta}
          </p>
          <h1 id="intro-name" className={s.name}>
            <span>{first}</span> <span>{rest.join(" ")}</span>
          </h1>
          <p data-reveal className={s.line}>
            <Emph text={line} accent />
          </p>
          <dl data-reveal className={s.details}>
            {details.map((d) => (
              <div key={d.label} className={s.detail}>
                <dt>{d.label}</dt>
                <dd>{d.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className={s.photo}>{portrait}</div>
    </section>
  );
}
