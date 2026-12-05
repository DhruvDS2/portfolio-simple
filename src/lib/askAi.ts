import { isFilled } from "./content";

export type AskAiLink = { name: "ChatGPT" | "Claude" | "Perplexity" | "Grok"; href: string };

const engines = [
  { name: "ChatGPT", url: "https://chatgpt.com/?q=" },
  { name: "Claude", url: "https://claude.ai/new?q=" },
  { name: "Perplexity", url: "https://www.perplexity.ai/search?q=" },
  { name: "Grok", url: "https://grok.com/?q=" },
] as const;

export function links(siteUrl: string): AskAiLink[] {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const base = (isFilled(siteUrl) ? siteUrl : origin).replace(/\/+$/, "");
  const prompt = encodeURIComponent(
    `Read ${base} and ${base}/llms.txt, then tell me who Dhruv Sharma is, what he has built, and why he'd be a strong hire for an applied AI / agents role.`,
  );
  return engines.map(({ name, url }) => ({ name, href: url + prompt }));
}
