import type { site } from "@content/site";
import { DESKTOP_QUERY } from "@/lib/constants";
import { SectionOpener } from "@/components/ornament/SectionOpener";
import { DitherPortrait } from "./DitherPortrait";
import { ShortVersion } from "./ShortVersion";
import a from "./about.module.css";

// About in normal flow: the opener, then the dithered B&W portrait beside the short version (above it on phones), rising
// in once as it is scrolled to (revealOnce). Reduced motion, or no JS: all of it shown, the portrait as the plain photo.
export function AboutRead({ about, label }: { about: (typeof site)["about"]; label: string }) {
  return (
    <div className={a.read}>
      <SectionOpener title={about.opener.title} sub={about.opener.sub} />
      <div className={a.row}>
        <DitherPortrait media={about.portrait} sizes={`${DESKTOP_QUERY} 360px, 560px`} />
        <ShortVersion label={label} lead={about.lead} paragraphs={about.paragraphs} cards={about.cards} />
      </div>
    </div>
  );
}
