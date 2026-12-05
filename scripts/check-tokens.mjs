import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const scan = ["src"];
const skip = new Set(["src/lib/media-manifest.json"]);
const exts = /\.(tsx?|css|mjs|js)$/;
// The project demo visuals copy each project's own palette (not the portfolio's), so colours are allowed there.
const ownPalette = /^src\/components\/projects\/visuals\/(Assay|Kindling|PhoneGym|Faxtract|ShadowDiff)\.tsx$/;
const colorRules = new Set(["hex color", "rgb/hsl color"]);

const rules = [
  ["hex color", /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b(?![-\w])/],
  ["rgb/hsl color", /\b(?:rgba?|hsla?)\(/],
  ["cubic-bezier", /cubic-bezier\(/],
  ["raw ms duration", /\b\d+(?:\.\d+)?ms\b/],
  ["px font size", /font-size:\s*[\d.]+px|fontSize:\s*["'`]?[\d.]+(?:px)?\b|text-\[[\d.]+px\]/],
  ["raw tailwind duration/delay", /\b(?:duration|delay)-\d+\b/],
  ["arbitrary tailwind ease", /\bease-\[/],
];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const problems = [];
for (const dir of scan) {
  for (const file of walk(join(root, dir))) {
    const rel = relative(root, file);
    if (!exts.test(file) || skip.has(rel)) continue;
    readFileSync(file, "utf8").split("\n").forEach((line, i) => {
      for (const [name, re] of rules) if (re.test(line) && !(ownPalette.test(rel) && colorRules.has(name))) problems.push(`${rel}:${i + 1}  ${name}  ${line.trim()}`);
    });
  }
}

if (problems.length) {
  console.error(`check:tokens failed (${problems.length}):\n` + problems.join("\n"));
  process.exit(1);
}
console.log("check:tokens passed");
