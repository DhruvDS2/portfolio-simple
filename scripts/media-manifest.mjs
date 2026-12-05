import { readdirSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const files = ["media", "projects"].flatMap((folder) => {
  const dir = join(process.cwd(), "public", folder);
  return existsSync(dir) ? readdirSync(dir).filter((f) => !f.startsWith(".") && f !== "README.md").map((f) => `/${folder}/${f}`) : [];
}).sort();
if (existsSync(join(process.cwd(), "public", "resume.pdf"))) files.push("/resume.pdf");
mkdirSync(join(process.cwd(), "src", "lib"), { recursive: true });
writeFileSync(join(process.cwd(), "src", "lib", "media-manifest.json"), JSON.stringify(files, null, 2) + "\n");
console.log(`media manifest: ${files.length} file(s)`);
