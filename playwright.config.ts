import { defineConfig } from "@playwright/test";

const env: Record<string, string> = {};
for (const [key, value] of Object.entries(process.env)) {
  if (key === "TFF_API_KEY" || typeof value !== "string") continue;
  env[key] = value;
}

export default defineConfig({
  testDir: "ux",
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "off",
  },
  webServer: {
    command: "npx next start --port 4173",
    url: "http://127.0.0.1:4173/pastor",
    reuseExistingServer: false,
    timeout: 120_000,
    env,
  },
});
