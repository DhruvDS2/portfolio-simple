import { site } from "@content/site";
import { Intro } from "@/components/intro/Intro";
import { HeroPortrait } from "@/components/intro/HeroPortrait";
import { Located } from "@/components/intro/Located";
import { PageTheme } from "@/components/ui/PageTheme";
import { AboutSection } from "@/components/about/AboutSection";
import { ProjectOverlay } from "@/components/projects/ProjectOverlay";
import { ExperienceSection } from "@/components/experience/ExperienceSection";
import { LifeSection } from "@/components/life/LifeSection";
import { Projects } from "@/components/projects/Projects";
import { Footer } from "@/components/footer/Footer";
import { SectionPanel } from "@/components/shell/SectionPanel";

// "/" is one long scroll on mist, Intro → About → Projects → Experience → Life, and the footer (#hi) ends it. Each
// section after the intro sits in a SectionPanel (its ground, a 1px line on top); Projects is the pinned deck, and
// Experience's panel is the sheet that slides up over it. The location pill sits at the top left of the hero.
export default function Page() {
  // Only the fields the popover uses (no TODO text in the payload).
  const places = site.about.places.map(({ code, city, country, lat, lng }) => ({ code, city, country, lat, lng }));

  return (
    <>
      <PageTheme name="intro" />
      <div data-section="intro" className="relative">
        <Intro name={site.name} line={site.intro.line} meta={site.intro.meta} details={site.intro.details} portrait={<HeroPortrait />}>
          <Located copy={site.ui.located} places={places} />
        </Intro>
      </div>
      <SectionPanel to="about">
        <AboutSection />
      </SectionPanel>
      <Projects />
      <ProjectOverlay />
      <SectionPanel to="experience" sheet>
        <ExperienceSection />
      </SectionPanel>
      <SectionPanel to="life">
        <LifeSection />
      </SectionPanel>
      <Footer />
    </>
  );
}
