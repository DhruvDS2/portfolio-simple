import type { ReactNode } from "react";
import { site } from "@content/site";
import { Label } from "@/components/ui/Label";
import { RevealBlock } from "@/components/ui/Reveal";
import { SpotifyCard } from "./SpotifyCard";
import s from "./spotify.module.css";

export function SpotifyBlock({ heading }: { heading: ReactNode }) {
  const { label, sub } = site.spotify;

  return (
    <RevealBlock className={`px-(--container-pad) ${s.block}`}>
      <div className={s.intro}>
        <Label as="p" className={s.kicker}>
          {label}
        </Label>
        <h3 className={`mt-3 font-serif ${s.h}`}>{heading}</h3>
        <p className={s.sub}>{sub}</p>
      </div>
      <SpotifyCard />
    </RevealBlock>
  );
}
