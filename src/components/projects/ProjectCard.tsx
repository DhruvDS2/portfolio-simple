"use client";

import NextLink from "next/link";
import type { KeyboardEvent, MouseEvent } from "react";
import { site } from "@content/site";
import type { Card } from "./data";
import { openProject } from "./panel-url";
import { ProjectDemo } from "./visuals";
import css from "./card.module.css";

const ui = site.ui.projects;

const open = (e: MouseEvent<HTMLAnchorElement>, slug: string) => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  openProject(slug);
};

// Enter follows the link (onClick); Space opens it too, as on a button.
const onKey = (e: KeyboardEvent<HTMLAnchorElement>, slug: string) => {
  if (e.key !== " ") return;
  e.preventDefault();
  openProject(slug);
};

// A light card. Phone: the demo window on top, then the name, the sub line, the one-liner and the footer. Desktop: the
// kicker, name, sub line, one-liner and footer on the left, the window on the right. The name
// is the link that opens the project, stretched over the whole card; the GitHub / Devpost link sits above it. Hovering
// anywhere on the card plays its demo (data-demo-host). Each card stacks above the one before (z-index).
// For the deck and the open/close: [data-card-title] holds only the title text, [data-card-window] is the demo window's
// box, [data-card-shade] is the black shade the deck dims, and `className` is the deck's positioning.
export function ProjectCard({
  card,
  index,
  step,
  className,
  ref,
}: {
  card: Card;
  index: number;
  step: string;
  className: string;
  ref: (el: HTMLElement | null) => void;
}) {
  const sub = [card.subtitle, card.stackLine].filter(Boolean).join(" · ");
  const link = card.repo ? { href: card.repo, label: ui.github } : card.devpost ? { href: card.devpost, label: ui.devpost } : null;
  return (
    <li
      ref={ref}
      data-deck-card
      data-demo-host
      data-deck-step={step}
      data-slug={card.slug}
      data-cursor="view"
      className={`${css.card} ${className}`}
      style={{ zIndex: index + 1 }}
    >
      {card.kicker && <p className={css.kicker}>{card.kicker}</p>}
      <div aria-hidden="true" data-card-window className={css.window}>
        {card.visual ? <ProjectDemo name={card.visual} clip={card.clip} tile={card.tile} fill /> : <span className={css.poster}>{card.title}</span>}
      </div>
      <div className={css.head}>
        <h3 className={css.name}>
          <NextLink
            href={`/projects/${card.slug}`}
            draggable={false}
            onClick={(e) => open(e, card.slug)}
            onKeyDown={(e) => onKey(e, card.slug)}
            data-card-title
            className={css.open}
          >
            {card.title}
          </NextLink>
        </h3>
        {card.building && (
          <p className={css.building}>
            <i aria-hidden="true" className={css.live} />
            {ui.building}
          </p>
        )}
        {sub && <p className={css.sub}>{sub}</p>}
      </div>
      {card.oneLiner && <p className={css.hook}>{card.oneLiner}</p>}
      <p className={css.foot}>
        <span className={css.hint}>{ui.clickToOpen}</span>
        {link && (
          <a href={link.href} target="_blank" rel="noopener noreferrer" data-cursor="open" className={css.link}>
            {link.label} <span aria-hidden="true">↗</span>
          </a>
        )}
      </p>
      <span data-card-shade aria-hidden="true" className={css.shade} />
    </li>
  );
}
