import type { ReactNode } from "react";

type Tone = "muted" | "text" | "faint";
const tones: Record<Tone, string> = { muted: "text-muted", text: "text-text", faint: "text-faint" };

export function Label({
  children,
  as: Tag = "span",
  tone = "muted",
  className = "",
}: {
  children: ReactNode;
  as?: "span" | "p" | "div" | "li" | "dt" | "dd" | "h2" | "h3";
  tone?: Tone;
  className?: string;
}) {
  return (
    <Tag className={`font-mono text-label uppercase tracking-label ${tones[tone]} ${className}`}>{children}</Tag>
  );
}
