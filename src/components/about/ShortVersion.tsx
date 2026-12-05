"use client";

import { Fragment, useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { AboutCard } from "@content/site";
import { RevealBlock } from "@/components/ui/Reveal";
import { readToken, tokenSeconds } from "@/lib/tokens";
import { MarkedWords } from "./words";
import a from "./about.module.css";

const px = (name: string, fallback: number) => parseFloat(readToken(name)) || fallback;

// The short version: its label, the lead and two paragraphs. A "[name]" in a paragraph is a real link with one shared
// card: hover or focus opens it under the link (a first tap on touch, which then waits for the card's pill); it stays
// while the pointer moves onto it, and closes on leave, Esc or a tap outside. The card sits in the section's own
// coordinates (the section is its offset parent), so it scrolls with the page.
export function ShortVersion({
  label,
  lead,
  paragraphs,
  cards,
}: {
  label: string;
  lead: string;
  paragraphs: string[];
  cards: AboutCard[];
}) {
  const cardId = useId();
  const card = useRef<HTMLDivElement>(null);
  const links = useRef(new Map<number, HTMLAnchorElement>());
  const hideTimer = useRef(0);
  const touch = useRef(false);
  const armed = useRef(-1);
  const [open, setOpen] = useState(-1);
  const [shown, setShown] = useState(0);
  const [pos, setPos] = useState({ left: 0, top: 0 });

  const cancelHide = () => window.clearTimeout(hideTimer.current);

  const close = useCallback(() => {
    window.clearTimeout(hideTimer.current);
    armed.current = -1;
    setOpen(-1);
  }, []);

  const hide = () => {
    cancelHide();
    hideTimer.current = window.setTimeout(close, tokenSeconds("--about-card-hide") * 1000 || 180);
  };

  const show = (i: number) => {
    cancelHide();
    const link = links.current.get(i);
    const box = card.current;
    const parent = box?.offsetParent;
    if (!link || !box || !parent) return;
    const l = link.getBoundingClientRect();
    const p = parent.getBoundingClientRect();
    const margin = px("--about-card-margin", 12);
    const left = l.left + l.width / 2 - p.left - box.offsetWidth / 2;
    setPos({
      left: Math.max(margin, Math.min(left, p.width - box.offsetWidth - margin)),
      top: l.bottom - p.top + px("--about-card-gap", 10),
    });
    setShown(i);
    setOpen(i);
  };

  useEffect(() => {
    if (open < 0) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (card.current?.contains(document.activeElement)) links.current.get(open)?.focus();
      close();
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (card.current?.contains(t) || [...links.current.values()].some((l) => l.contains(t))) return;
      close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, close]);

  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  const leavesFocus = (next: EventTarget | null) =>
    !(next instanceof Node && (card.current?.contains(next) || [...links.current.values()].some((l) => l === next)));

  const pill = () => card.current?.querySelector("a");

  // Tab from an open link steps into its card's pill; Tab from the pill goes on to the next link, Shift+Tab back.
  const onLinkKey = (e: KeyboardEvent, i: number) => {
    touch.current = false;
    if (e.key === "Tab" && !e.shiftKey && open === i && pill()) {
      e.preventDefault();
      pill()!.focus();
    }
  };
  const onPillKey = (e: KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const back = links.current.get(open);
    const next = links.current.get(open + 1);
    if (e.shiftKey && back) {
      e.preventDefault();
      back.focus();
    } else if (!e.shiftKey && next) {
      e.preventDefault();
      next.focus();
    }
  };

  const linked = (text: string) =>
    text.split(/\[([^\]]+)\]/).map((part, j) => {
      if (j % 2 === 0) return <Fragment key={j}>{part}</Fragment>;
      const i = cards.findIndex((c) => c.name === part);
      if (i < 0) return <Fragment key={j}>{part}</Fragment>;
      return (
        <a
          key={j}
          ref={(el) => {
            if (el) links.current.set(i, el);
            else links.current.delete(i);
          }}
          href={cards[i].href}
          target="_blank"
          rel="noopener"
          className={a.link}
          aria-expanded={open === i}
          aria-controls={cardId}
          onPointerDown={(e) => (touch.current = e.pointerType === "touch")}
          onPointerEnter={(e) => e.pointerType !== "touch" && show(i)}
          onPointerLeave={(e) => e.pointerType !== "touch" && hide()}
          onFocus={() => show(i)}
          onBlur={(e) => leavesFocus(e.relatedTarget) && hide()}
          onKeyDown={(e) => onLinkKey(e, i)}
          onClick={(e) => {
            if (!touch.current || armed.current === i) return;
            e.preventDefault();
            show(i);
            armed.current = i;
          }}
        >
          {part}
        </a>
      );
    });

  const c = cards[shown];

  return (
    <div className={a.short}>
      <h3 className={a.label}>{label}</h3>
      <RevealBlock as="p" className={a.lead}>
        <MarkedWords text={lead} />
      </RevealBlock>
      {paragraphs.map((p) => (
        <RevealBlock key={p} as="p" className={a.body}>
          {linked(p)}
        </RevealBlock>
      ))}
      {c && (
        <div
          ref={card}
          id={cardId}
          role="dialog"
          aria-label={c.name}
          className={a.card}
          data-open={open >= 0 || undefined}
          style={{ left: pos.left, top: pos.top }}
          onPointerEnter={(e) => e.pointerType !== "touch" && cancelHide()}
          onPointerLeave={(e) => e.pointerType !== "touch" && hide()}
          onBlur={(e) => leavesFocus(e.relatedTarget) && hide()}
        >
          <div className={a.cardHead}>
            <span aria-hidden="true" className={a.tile} data-tone={c.tone}>
              {c.initials}
            </span>
            <span className={a.cardTitle}>
              <span className={a.cardName}>{c.name}</span>
              <span className={a.cardSub}>{c.subline}</span>
            </span>
          </div>
          <p className={a.cardDesc}>{c.description}</p>
          <div className={a.cardFoot}>
            <span className={a.cardDomain}>{c.domain}</span>
            <a href={c.href} target="_blank" rel="noopener" className={a.pill} onKeyDown={onPillKey}>
              {c.cta}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
