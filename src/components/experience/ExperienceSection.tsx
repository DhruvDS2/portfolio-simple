import { site } from "@content/site";
import { Emph } from "@/components/ui/Emph";
import { Label } from "@/components/ui/Label";
import { RevealBlock } from "@/components/ui/Reveal";
import { Rows } from "./Rows";
import s from "./exp.module.css";

// KALEIDA ROWS: the section header, then one row per role, oldest → newest, on stone in normal flow.
export function ExperienceSection() {
  const { kicker, title } = site.ui.experience;
  return (
    <section id="experience" data-section="experience" aria-label={site.ui.sections.experience} className={s.section}>
      <RevealBlock as="header" className={s.header}>
        <Label as="p" className={s.kicker}>
          {kicker}
        </Label>
        <h2 className={s.title}>
          <Emph text={title} accent />
        </h2>
      </RevealBlock>
      <RevealBlock>
        <Rows entries={site.experience} />
      </RevealBlock>
    </section>
  );
}
