import { Fragment } from "react";
import s from "./words.module.css";

type Tone = "plain" | "key";
type Part = { text: string; tone: Tone };

// Splits copy into words, each made of runs of one tone: "*…*" is a keyword.
function splitWords(text: string): Part[][] {
  const words: Part[][] = [[]];
  let tone: Tone = "plain";
  for (const ch of text) {
    if (ch === "*") {
      tone = tone === "key" ? "plain" : "key";
    } else if (ch === " ") {
      words.push([]);
    } else {
      const word = words[words.length - 1];
      const last = word[word.length - 1];
      if (last && last.tone === tone) last.text += ch;
      else word.push({ text: ch, tone });
    }
  }
  return words;
}

// Copy with its "*…*" keywords in the accent face and colour: the lead, the interests line and the love line (plain
// words for SplitText).
export function MarkedWords({ text }: { text: string }) {
  return splitWords(text).map((parts, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      {parts.map((part, j) =>
        part.tone === "plain" ? (
          <Fragment key={j}>{part.text}</Fragment>
        ) : (
          <span key={j} className={s.key}>
            {part.text}
          </span>
        ),
      )}
    </Fragment>
  ));
}
