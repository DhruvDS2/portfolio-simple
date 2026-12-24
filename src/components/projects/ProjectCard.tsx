"use client";

import NextLink from "next/link";
import type { CSSProperties, KeyboardEvent, MouseEvent } from "react";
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

// A solid card. Its name is the link that opens the project, stretched over the whole card; the GitHub link sits above
// it. Hovering anywhere on the card plays its demo (data-demo-host). Each card stacks above the one before (z-index).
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
  const style = { "--tone": `var(--tone-${index + 1}, var(--ink))`, zIndex: index + 1 } as CSSProperties;
  return (
    <li
      ref={ref}
      data-deck-card
      data-demo-host
      data-deck-step={step}
      data-slug={card.slug}
      data-cursor="view"
      className={`${css.card} ${className}`}
      style={style}
    >
      <div className={css.text}>
        <p className={css.top}>
          <span>{card.kicker}</span>
          {card.stackLine && <span>{card.stackLine}</span>}
        </p>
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
        {card.subtitle && <p className={css.sub}>{card.subtitle}</p>}
        {card.oneLiner && <p className={css.hook}>{card.oneLiner}</p>}
        {card.description && <p className={css.desc}>{card.description}</p>}
        {card.stats && (
          <dl className={css.stats}>
            {card.stats.map((stat) => (
              <div key={stat.caption} className={css.stat}>
                <dt className={css.statLabel}>{stat.caption}</dt>
                <dd className={css.statValue}>{stat.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <div aria-hidden="true" className={css.preview}>
        <div data-card-window className={css.frame}>
          {card.visual ? <ProjectDemo name={card.visual} clip={card.clip} tile={card.tile} /> : <span className={css.poster}>{card.title}</span>}
        </div>
      </div>
      <p className={css.foot}>
        <span className={css.hint}>{ui.clickToOpen}</span>
        {card.repo && (
          <a href={card.repo} target="_blank" rel="noopener noreferrer" data-cursor="open" className={css.git}>
            {ui.github} <span aria-hidden="true">↗</span>
          </a>
        )}
        {card.devpost && (
          <a href={card.devpost} target="_blank" rel="noopener noreferrer" data-cursor="open" className={css.git}>
            {ui.devpost} <span aria-hidden="true">↗</span>
          </a>
        )}
      </p>
      <span data-card-shade aria-hidden="true" className={css.shade} />
    </li>
  );
}
