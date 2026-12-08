import { site } from "@content/site";
import { AboutRead } from "./AboutRead";
import { AboutStage } from "./AboutStage";
import a from "./about.module.css";

// About on white: the opener, the portrait beside the short version, then the stage (the love line and "Take a look"),
// which the reader scrolls straight through into Projects.
export function AboutSection() {
  const { about, ui } = site;

  return (
    <section id="about" data-section="about" aria-label={ui.sections.about} className={a.section}>
      <AboutRead about={about} label={ui.about.shortVersion} />
      <AboutStage loveLine={about.loveLine} takeALook={ui.about.takeALook} />
    </section>
  );
}
