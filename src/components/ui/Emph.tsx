import { Fragment } from "react";

// Renders "*word*" in content strings as Instrument Serif italic; with `accent` it is the accent face (Cormorant italic, in --accent).
export function Emph({ text, accent = false }: { text: string; accent?: boolean }) {
  const parts = text.split(/(\*[^*]+\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("*") && part.endsWith("*") ? (
          accent ? (
            <em key={i} style={{ fontSize: "var(--accent-em)" }} className="font-accent font-medium italic tracking-normal text-accent">
              {part.slice(1, -1)}
            </em>
          ) : (
            <em key={i} className="font-serif font-regular italic tracking-normal">
              {part.slice(1, -1)}
            </em>
          )
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}
