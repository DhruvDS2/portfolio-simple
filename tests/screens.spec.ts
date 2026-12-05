import { test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { site } from "../content/site";
import { PRELOADER_SEEN_KEY } from "../src/lib/constants";

// npm run screens  →  every route at 1440×900 and 390×844 into docs/gates/screens/<RUN>/
// Env: BASE_URL, RUN (folder name), REDUCED=1 (reduced motion), ROUTES=/about,/life (subset), PRELOADER=1 (keep preloader)
const run = process.env.RUN ?? new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
const reduced = process.env.REDUCED === "1";
const outDir = join("docs", "gates", "screens", run);
mkdirSync(outDir, { recursive: true });

const allRoutes = ["/", ...site.nav.map((n) => n.href), ...site.projects.map((p) => `/projects/${p.slug}`)];
const routes = process.env.ROUTES ? process.env.ROUTES.split(",") : allRoutes;
const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

const slug = (route: string) => (route === "/" ? "home" : route.slice(1).replace(/\//g, "-"));

for (const vp of viewports) {
  test.describe(vp.name, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, reducedMotion: reduced ? "reduce" : "no-preference" });
    for (const route of routes) {
      test(`${route} @ ${vp.name}`, async ({ page }) => {
        if (process.env.PRELOADER !== "1") {
          await page.addInitScript((key) => window.sessionStorage.setItem(key, "1"), PRELOADER_SEEN_KEY);
        }
        await page.goto(route, { waitUntil: "networkidle" });
        await page.waitForTimeout(2500);
        const name = `${slug(route)}-${vp.name}${reduced ? "-reduced" : ""}`;
        await page.screenshot({ path: join(outDir, `${name}.png`) });
        await page.screenshot({ path: join(outDir, `${name}-full.png`), fullPage: true });
      });
    }
  });
}
