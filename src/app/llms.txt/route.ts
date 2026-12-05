import { site } from "@content/site";
import { hasMedia, isFilled } from "@/lib/content";

export const dynamic = "force-static";

function section(heading: string, lines: string[]): string[] {
  const kept = lines.filter(isFilled);
  return kept.length ? [`## ${heading}`, ...kept, ""] : [];
}

export function GET() {
  const base = isFilled(site.siteUrl) ? site.siteUrl.replace(/\/+$/, "") : "";
  const social = (label: string) => {
    const link = site.socials.find((s) => s.label === label);
    return link && isFilled(link.href) ? `${label}: ${link.href}` : "";
  };
  const projects = site.llms.projects.flatMap((slug) => {
    const p = site.projects.find((x) => x.slug === slug);
    if (!p || !isFilled(p.oneLiner)) return [];
    return [`- ${p.title}: ${p.oneLiner}${isFilled(p.repo) ? ` ${p.repo}` : ""}`];
  });
  const resume = hasMedia(site.resumePath) ? `Résumé: ${base}${site.resumePath}` : "";

  const body = [
    `# ${site.name}`,
    "",
    ...section("Summary", [site.llms.summary]),
    ...section("Looking for", [site.lookingFor]),
    ...section("Experience", site.llms.experience.filter(isFilled).map((l) => `- ${l}`)),
    ...section("Projects", projects),
    ...section("Links", [
      base && `Site: ${base}`,
      `Email: ${site.email}`,
      social("LinkedIn"),
      social("GitHub"),
      social("Devpost"),
      social("X"),
      resume,
    ].filter((l): l is string => !!l)),
  ].join("\n");

  return new Response(body.trimEnd() + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
