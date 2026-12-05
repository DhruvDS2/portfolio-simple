import { defineConfig, devices } from "@playwright/test";

// No webServer: point BASE_URL at an already running dev or start server.
export default defineConfig({
  testDir: "tests",
  timeout: 120_000,
  workers: 1,
  reporter: "list",
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:3000" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
