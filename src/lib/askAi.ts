export type AskAiLink = { name: "ChatGPT" | "Claude" | "Perplexity" | "Grok"; href: string };

const engines = [
  { name: "ChatGPT", url: "https://chatgpt.com/?q=" },
  { name: "Claude", url: "https://claude.ai/new?q=" },
  { name: "Perplexity", url: "https://www.perplexity.ai/search?q=" },
  { name: "Grok", url: "https://grok.com/?q=" },
] as const;

export function links(prompt: string): AskAiLink[] {
  const q = encodeURIComponent(prompt);
  return engines.map(({ name, url }) => ({ name, href: url + q }));
}
