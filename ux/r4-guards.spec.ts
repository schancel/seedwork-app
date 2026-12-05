import { expect, request as playwrightRequest, test, type APIRequestContext } from "@playwright/test";
import { pastor, signInThroughForm, stewardRequest } from "./steward";

/*
 * Round 4 guards that need the Worker: C, a demo session's writes stay in that session; D, a
 * refused write says why beside the control that sent it.
 */

const SEED = "hcc-2026-34-clean";
const NEW_TITLE = "Ask the ward office for the tap days";

let steward: APIRequestContext;

test.beforeAll(async ({ baseURL }) => {
  steward = await stewardRequest(baseURL!);
});

test.afterAll(async () => {
  await steward?.dispose();
});

test.beforeEach(async () => {
  const response = await steward.post("/api/church/hills", { data: { reset: true } });
  expect(response.ok(), `reset failed: ${response.status()}`).toBeTruthy();
});

test("C: a demo session's rename is seen by that session only, not by visitors or another session", async ({ browser, baseURL }) => {
  /* Session A: its own sign-in, so its own cookie and its own copy of the demo. */
  const contextA = await browser.newContext({ baseURL });
  const pageA = await contextA.newPage();
  await signInThroughForm(pageA);
  const rename = await pageA.request.post("/api/seed", { data: { churchId: "hills", op: "rename", seedId: SEED, text: NEW_TITLE } });
  expect(rename.ok(), `rename failed: ${rename.status()}`).toBeTruthy();

  await pageA.goto(`/pastor/seed/${SEED}`);
  await expect(pageA.getByText(NEW_TITLE).first()).toBeVisible();

  /* Session B (the suite's steward) and an anonymous visitor still see the demo as it was. */
  const asB = (await (await steward.get("/api/church/hills")).text()) as string;
  expect(asB).not.toContain(NEW_TITLE);
  const anonymous = await playwrightRequest.newContext({ baseURL });
  const asVisitor = await (await anonymous.get("/api/church/hills?view=neighbour")).text();
  expect(asVisitor).not.toContain(NEW_TITLE);
  await anonymous.dispose();

  const pageB = await browser.newPage({ baseURL });
  await pastor(pageB);
  await pageB.goto(`/pastor/seed/${SEED}`);
  await expect(pageB.getByRole("heading", { name: "Glen View tap days" })).toBeVisible();
  await expect(pageB.getByText(NEW_TITLE)).toHaveCount(0);
  await pageB.close();

  /* A's own Reset demo drops A's copy. */
  const reset = await pageA.request.post("/api/church/hills", { data: { reset: true } });
  expect(reset.ok()).toBeTruthy();
  await pageA.reload();
  await expect(pageA.getByRole("heading", { name: "Glen View tap days" })).toBeVisible();
  await expect(pageA.getByText(NEW_TITLE)).toHaveCount(0);
  await contextA.close();
});

test("D: a refused rename says the server's reason beside Save, and keeps the field open", async ({ page }) => {
  await pastor(page);
  await page.goto(`/pastor/seed/${SEED}`);
  await page.getByRole("button", { name: "Rename this milestone" }).click();
  const field = page.getByRole("textbox", { name: "Rename this milestone" });
  await field.fill("Corrupt council");
  await page.getByRole("button", { name: "Save" }).first().click();
  const said = page.getByRole("status").filter({ hasText: "Leave out words that blame or accuse anyone" });
  await expect(said).toBeVisible();
  await expect(said).toHaveAttribute("aria-live", "polite");
  await expect(field).toHaveValue("Corrupt council");
  /* Nothing was stored. */
  await page.reload();
  await expect(page.getByText("Corrupt council")).toHaveCount(0);
});
