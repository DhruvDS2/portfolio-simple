import type { Project, VisualName } from "@content/site";
import { site } from "@content/site";
import { filled, hasMedia, isFilled } from "@/lib/content";
import type { TileText } from "./visuals/Tile";

// Only filled fields cross into components, so no TODO string is ever rendered or serialised.

// Projects marked `hidden` in content are kept as data but never shown or routed.
export const shown = site.projects.filter((p) => !p.hidden);

// A deck card: filled fields only.
export type Card = {
  slug: string;
  title: string;
  kicker?: string;
  subtitle?: string;
  oneLiner?: string;
  description?: string;
  stackLine?: string;
  stats?: { value: string; caption: string }[];
  visual: VisualName | null;
  clip?: { src: string; poster?: string }; // the demo clip once its .mp4 exists (the poster once that exists too)
  tile: TileText;
  building?: true;
  repo?: string;
  devpost?: string;
};

// The open overlay: the card plus the case-study fields.
export type Panel = Card & {
  alt: string;
  poster?: string; // the demo poster, else the project image, once the file exists
  demoUrl?: string;
  meta: { label: string; value: string }[]; // Role · Stack · When
  paragraphs: string[];
};

function posterOf(p: Project): string | undefined {
  if (p.preview && isFilled(p.preview.poster) && hasMedia(p.preview.poster)) return p.preview.poster;
  return hasMedia(p.media) ? p.media.src : undefined;
}

function toCard(p: Project): Card {
  const building = p.status === "building";
  const card: Card = { slug: p.slug, title: p.title, visual: p.visual, tile: { name: p.title, ...p.tile, building } };
  if (building) card.building = true;
  const stack = filled(p.tags);
  const stats = p.results.filter((r) => isFilled(r.value) && isFilled(r.caption));
  if (isFilled(p.kicker)) card.kicker = p.kicker;
  if (isFilled(p.subtitle)) card.subtitle = p.subtitle;
  if (isFilled(p.oneLiner)) card.oneLiner = p.oneLiner;
  if (isFilled(p.description)) card.description = p.description;
  if (stack.length) card.stackLine = stack.join(" · ");
  if (stats.length) card.stats = stats;
  if (isFilled(p.repo)) card.repo = p.repo;
  if (isFilled(p.devpost)) card.devpost = p.devpost;
  if (p.preview && hasMedia(p.preview.src)) card.clip = hasMedia(p.preview.poster) ? { ...p.preview } : { src: p.preview.src };
  return card;
}

// Every shown project, in content order: the deck stacks them in this order.
export function allCards(): Card[] {
  return shown.map(toCard);
}

function toPanel(p: Project): Panel {
  const ui = site.ui.projects;
  const stack = filled(p.stack);
  const meta: Panel["meta"] = [];
  if (isFilled(p.role)) meta.push({ label: ui.meta.role, value: p.role });
  if (stack.length) meta.push({ label: ui.meta.stack, value: stack.join(" · ") });
  if (isFilled(p.year)) meta.push({ label: ui.meta.year, value: p.year });
  const panel: Panel = {
    ...toCard(p),
    alt: isFilled(p.media.alt) ? p.media.alt : p.title,
    meta,
    paragraphs: filled([p.problem, p.built, p.howItWorks, p.next]),
  };
  const poster = posterOf(p);
  if (poster) panel.poster = poster;
  if (isFilled(p.demoUrl)) panel.demoUrl = p.demoUrl;
  return panel;
}

export function allPanels(): Panel[] {
  return shown.map(toPanel);
}

export const PROJECT_PATH = "/projects/";

// The slug of a /projects/<slug> path, or null.
export function slugOf(path: string): string | null {
  if (!path.startsWith(PROJECT_PATH)) return null;
  const slug = path.slice(PROJECT_PATH.length).split("/")[0];
  return shown.some((p) => p.slug === slug) ? slug : null;
}
