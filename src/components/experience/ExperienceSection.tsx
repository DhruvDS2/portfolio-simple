import { site } from "@content/site";
import { Globe } from "@/components/ornament/Globe";
import { Emph } from "@/components/ui/Emph";
import { RevealBlock } from "@/components/ui/Reveal";
import { Rows } from "./Rows";
import s from "./exp.module.css";

// KALEIDA ROWS: the section header (as the Projects deck's), then one row per role, oldest → newest, on stone in normal flow.
export function ExperienceSection() {
  const { title, heading } = site.ui.experience;
  return (
    <section id="experience" data-section="experience" aria-label={site.ui.sections.experience} className={s.section}>
      <RevealBlock as="header" className={s.header}>
        <div className={s.script}>
          <Globe R={140} r={50} className={s.globe} />
          <h2 className={s.scriptText}>{title}</h2>
        </div>
        <p className={s.title}>
          <Emph text={heading} accent />
        </p>
      </RevealBlock>
      <RevealBlock>
        <Rows entries={site.experience} />
      </RevealBlock>
    </section>
  );
}
