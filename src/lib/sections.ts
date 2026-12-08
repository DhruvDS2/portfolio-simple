import { site } from "@content/site";

// FINAL-LAYOUT single scroll: "/" is Intro → these five sections, in order. Each renders
// <section id={id} data-section={id}>. FIXES: each section after the intro rises as a shell SectionPanel whose ground
// blends in from the colour above (see src/components/shell); the About stage paints its own dark blend into Projects.
export const SECTION_IDS = ["about", "projects", "experience", "life", "hi"] as const;
export type SectionId = (typeof SECTION_IDS)[number];

export type Section = { id: SectionId; label: string; href: `/#${SectionId}` };

export const sections: Section[] = SECTION_IDS.map((id) => ({
  id,
  label: site.ui.sections[id],
  href: `/#${id}`,
}));

export function isSectionId(value: string): value is SectionId {
  return (SECTION_IDS as readonly string[]).includes(value);
}
