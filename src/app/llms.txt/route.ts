import { site } from "@content/site";
import { filled, hasMedia, isFilled } from "@/lib/content";

export const dynamic = "force-static";

// /llms.txt is built only from the fields the homepage renders, so the site and this file never drift apart.
const plain = (text: string) => text.replace(/\*([^*]+)\*/g, "$1").replace(/\[([^\]]+)\]/g, "$1");
const list = (parts: string[]) => parts.filter(isFilled).join(" · ");

export function GET() {
  const { ui } = site;
  const base = site.siteUrl.replace(/\/+$/, "");

  const header = [
    `# ${site.name}`,
    "",
    `> ${plain(site.intro.line)}`,
    "",
    list([site.location, site.email, base]),
    "",
    ...site.socials.filter((s) => isFilled(s.href)).map((s) => `- ${s.label}: ${s.href}`),
    ...(hasMedia(site.resumePath) ? [`- ${ui.resume}: ${base}${site.resumePath}`] : []),
  ];

  const about = [`## ${ui.sections.about}`, "", ...[site.about.lead, ...site.about.paragraphs].flatMap((t) => [plain(t), ""])];

  const projects = site.projects
    .filter((p) => !p.hidden)
    .flatMap((p) => {
      const status = p.status === "building" ? ui.projects.building.toLowerCase() : p.status;
      const stack = filled(p.stack);
      return [
        `### ${p.title} (${status})`,
        plain(isFilled(p.oneLiner) ? p.oneLiner : p.description),
        ...(stack.length ? [`${ui.projects.meta.stack}: ${stack.join(", ")}`] : []),
        ...p.results.filter((r) => isFilled(r.value) && isFilled(r.caption)).map((r) => `- ${r.value} ${r.caption}`),
        ...(isFilled(p.repo) ? [`${ui.projects.github}: ${p.repo}`] : []),
        ...(isFilled(p.devpost) ? [`${ui.projects.devpost}: ${p.devpost}`] : []),
        ...(isFilled(p.demoUrl) ? [`${ui.projects.liveDemo}: ${p.demoUrl}`] : []),
        "",
      ];
    });

  const experience = site.experience.map((e) => {
    const [org, ...more] = e.org.split(" · ");
    const stat = isFilled(e.stat.value) ? `${e.stat.value} ${e.stat.label}` : "";
    return `- ${e.name}: ${list([e.role, more.length ? `${org} (${more.join(", ")})` : org, e.dates, e.description.replace(/\.$/, ""), stat])}`;
  });

  const body = [...header, "", ...about, `## ${ui.sections.projects}`, "", ...projects, `## ${ui.sections.experience}`, "", ...experience].join("\n");
  return new Response(body.trimEnd() + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
