import { defineConfig } from "@playwright/test";

const env: Record<string, string> = {};
for (const [key, value] of Object.entries(process.env)) {
  if (key === "TFF_API_KEY" || typeof value !== "string") continue;
  env[key] = value;
}

/** Preview port. SEEDWORK_PORT overrides it so two checkouts can test side by side. */
const port = process.env.SEEDWORK_PORT || "4173";
const origin = `http://127.0.0.1:${port}`;

/*
 * Runs against the Worker preview (D1, R2, Images, rate limits all local).
 * Before `npm run test:ux`:
 *   npx opennextjs-cloudflare build
 *   npx wrangler d1 migrations apply seedwork --local
 *   .dev.vars with SESSION_SECRET, KEY_ENC_SECRET and DEMO_STEWARD_PASSPHRASE
 *   export SEEDWORK_DEMO_PASSPHRASE=<the same DEMO_STEWARD_PASSPHRASE>
 * globalSetup signs in once through the /pastor form and saves the session.
 */
export default defineConfig({
  testDir: "ux",
  globalSetup: "./ux/steward.ts",
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: origin,
    trace: "off",
  },
  webServer: {
    command: `npx opennextjs-cloudflare preview --port ${port} --ip 127.0.0.1`,
    url: `${origin}/pastor`,
    reuseExistingServer: !!process.env.SEEDWORK_REUSE_SERVER,
    timeout: 120_000,
    env,
  },
});
