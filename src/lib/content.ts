import type { Link, Media } from "@content/site";
import manifest from "./media-manifest.json";

const available = new Set<string>(manifest as string[]);

// A field is real only if it is non-empty and has no TODO. Anything else renders nothing.
export function isFilled(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim() !== "" && !value.includes("TODO");
}

export function filled(values: readonly string[]): string[] {
  return values.filter(isFilled);
}

export function filledLinks(links: readonly Link[]): Link[] {
  return links.filter((l) => isFilled(l.label) && isFilled(l.href));
}

// True once the file exists in public/media or public/projects (manifest regenerates on dev/build).
export function hasMedia(media: Media | string): boolean {
  return available.has(typeof media === "string" ? media : media.src);
}

export function isExternal(href: string): boolean {
  return /^(https?:|mailto:|tel:)/.test(href) || href.endsWith(".pdf");
}
