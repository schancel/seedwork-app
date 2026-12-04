import { chromium, expect, request as playwrightRequest, type APIRequestContext, type FullConfig, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

/** Signed-in steward cookies, written once by globalSetup through the real sign-in form. */
export const STEWARD_STATE = path.join(process.cwd(), "ux", ".auth", "steward.json");
export const DEMO_CHURCH = "hills";

export function demoPassphrase(): string {
  const value = process.env.SEEDWORK_DEMO_PASSPHRASE?.trim();
  if (!value) {
    throw new Error(
      "SEEDWORK_DEMO_PASSPHRASE is not set. Set it to the DEMO_STEWARD_PASSPHRASE the server was seeded with (see .dev.vars).",
    );
  }
  return value;
}

/** Fill the PastorFrame sign-in form on /pastor and wait for the steward nav. */
export async function signInThroughForm(page: Page): Promise<void> {
  const passphrase = demoPassphrase();
  await page.goto("/pastor");
  await expect(page.getByRole("heading", { name: "Steward sign in." })).toBeVisible();
  await page.getByLabel("Church code").fill(DEMO_CHURCH);
  await page.getByLabel("Passphrase").fill(passphrase);
  await page.getByRole("button", { name: "Sign in" }).click();
  const wrong = page.locator("form [role=alert]");
  await Promise.race([
    page.getByRole("link", { name: "Settings" }).waitFor({ timeout: 30_000 }),
    wrong.waitFor({ timeout: 30_000 }).then(async () => {
      throw new Error(`Steward sign-in failed: ${await wrong.textContent()}`);
    }),
  ]);
}

/** Give this page's context the steward session (cookies from globalSetup). */
export async function pastor(page: Page): Promise<void> {
  const state = JSON.parse(fs.readFileSync(STEWARD_STATE, "utf8")) as { cookies: Parameters<ReturnType<Page["context"]>["addCookies"]>[0] };
  await page.context().addCookies(state.cookies);
}

/** An API context signed in as the demo steward, for reset and steward-only seed ops. */
export async function stewardRequest(baseURL: string): Promise<APIRequestContext> {
  return playwrightRequest.newContext({ baseURL, storageState: STEWARD_STATE });
}

export default async function globalSetup(config: FullConfig): Promise<void> {
  demoPassphrase();
  const baseURL = config.projects[0]?.use.baseURL ?? "http://127.0.0.1:4173";
  fs.mkdirSync(path.dirname(STEWARD_STATE), { recursive: true });
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ baseURL });
    const page = await context.newPage();
    await signInThroughForm(page);
    await context.storageState({ path: STEWARD_STATE });
  } finally {
    await browser.close();
  }
}
