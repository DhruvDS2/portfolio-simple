import { Fragment } from "react";
import { site, type Photo } from "@content/site";
import { SectionOpener } from "@/components/ornament/SectionOpener";
import { RevealBlock } from "@/components/ui/Reveal";
import { LifeRow } from "./LifeRow";
import { SayHiCue } from "./SayHiCue";
import { SpotifyBlock } from "./spotify/SpotifyBlock";

function AccentEmph({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*[^*]+\*)/g).filter(Boolean).map((part, i) =>
        part.startsWith("*") ? (
          <em key={i} className="font-accent text-(length:--accent-em) font-medium whitespace-nowrap text-accent">
            {part.slice(1, -1)}
          </em>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

// The content's rows taken in turn (people, cities, food, people, …), so any prefix is a mix of all three.
function interleave(rows: { photos: Photo[] }[]): Photo[] {
  const longest = Math.max(0, ...rows.map((r) => r.photos.length));
  return Array.from({ length: longest }, (_, i) => rows.flatMap((r) => (r.photos[i] ? [r.photos[i]] : []))).flat();
}

// Two drifting rows, stacked, on every screen: the photos taken in turn and dealt to the rows alternately, so both mix all
// three kinds; the opener's sub names them.
export function LifeSection() {
  const { title, sub, sayHiCue } = site.ui.life;
  const photos = interleave(site.life.rows);
  const rows = [photos.filter((_, i) => i % 2 === 0), photos.filter((_, i) => i % 2 === 1)];

  return (
    <section id="life" data-section="life" aria-label={site.ui.sections.life} className="pb-6">
      <SectionOpener title={title} sub={sub} />

      <RevealBlock className="mt-(--life-block-gap) flex flex-col gap-(--life-row-gap)">
        <LifeRow photos={rows[0]} speedToken="--life-speed" />
        <LifeRow photos={rows[1]} speedToken="--life-speed-2" />
      </RevealBlock>

      <div className="mt-(--spotify-gap-top)">
        <SpotifyBlock heading={<AccentEmph text={site.spotify.heading} />} />
      </div>

      <div className="relative mt-(--life-cue-gap) flex justify-end px-(--container-pad)">
        <SayHiCue label={sayHiCue} />
      </div>
    </section>
  );
}
