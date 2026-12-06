import { Fragment } from "react";
import Image from "next/image";
import { site, type Photo } from "@content/site";
import { SectionOpener } from "@/components/ornament/SectionOpener";
import { RevealBlock } from "@/components/ui/Reveal";
import { LifeRow } from "./LifeRow";
import { SayHiCue } from "./SayHiCue";
import { SpotifyBlock } from "./spotify/SpotifyBlock";
import s from "./life.module.css";

const GRID_TILES = 4;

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

// CONDENSE: one drifting row on desktop, a 2×2 grid on phones; the opener's sub names the three kinds of photo.
export function LifeSection() {
  const { title, sub, sayHiCue } = site.ui.life;
  const photos = interleave(site.life.rows);

  return (
    <section id="life" data-section="life" aria-label={site.ui.sections.life} className="pb-6">
      <SectionOpener title={title} sub={sub} />

      <RevealBlock className={`mt-(--life-block-gap) ${s.desktopOnly}`}>
        <LifeRow photos={photos} speedToken="--life-speed" />
      </RevealBlock>

      <RevealBlock className={`mt-(--life-block-gap) px-(--container-pad) ${s.phoneOnly}`}>
        <ul className={s.grid}>
          {photos.slice(0, GRID_TILES).map((photo) => (
            <li key={photo.src} className={s.cell}>
              <Image
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                sizes="50vw"
                className={s.img}
                style={photo.position ? { objectPosition: photo.position } : undefined}
              />
              {photo.caption && <span className={s.caption}>{photo.caption}</span>}
            </li>
          ))}
        </ul>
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
