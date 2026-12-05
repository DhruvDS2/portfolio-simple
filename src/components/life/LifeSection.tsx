import { Fragment } from "react";
import { site } from "@content/site";
import { SectionOpener } from "@/components/ornament/SectionOpener";
import { Label } from "@/components/ui/Label";
import { RevealBlock } from "@/components/ui/Reveal";
import { LifeRow } from "./LifeRow";
import { SayHiCue } from "./SayHiCue";
import { SpotifyBlock } from "./spotify/SpotifyBlock";
import s from "./life.module.css";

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

export function LifeSection() {
  const { title, sub, sayHiCue } = site.ui.life;

  return (
    <section id="life" data-section="life" aria-label={site.ui.sections.life} className="pb-6">
      <SectionOpener title={title} sub={sub} />

      <div className="mt-(--life-block-gap) flex flex-col gap-(--life-row-gap)">
        {site.life.rows.map((row, i) => (
          <div key={row.index}>
            <RevealBlock as="header" className="relative mb-6 px-(--container-pad)">
              <Label as="p" className={s.kicker}>
                {row.index} · {row.label}
              </Label>
              <h3 className={`mt-3 font-serif ${s.h3}`}>
                <AccentEmph text={row.heading} />
              </h3>
            </RevealBlock>
            <RevealBlock>
              <LifeRow photos={row.photos} speedToken={`--life-speed-${i + 1}`} />
            </RevealBlock>
          </div>
        ))}
      </div>

      <div className="mt-(--spotify-gap-top)">
        <SpotifyBlock heading={<AccentEmph text={site.spotify.heading} />} />
      </div>

      <div className="relative mt-8 flex justify-end px-(--container-pad)">
        <SayHiCue label={sayHiCue} />
      </div>
    </section>
  );
}
