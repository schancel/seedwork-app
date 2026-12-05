import { expect, test, type APIRequestContext } from "@playwright/test";
import { pastor, stewardRequest } from "./steward";
import fs from "node:fs";
import path from "node:path";

const ANDROID = {
  viewport: { width: 412, height: 915 },
  deviceScaleFactor: 2.625,
  userAgent:
    "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.135 Mobile Safari/537.36",
  isMobile: true,
  hasTouch: true,
};

const DIR = path.join("ux-screens", "android");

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

test.describe("android deck", () => {
  test.use(ANDROID);

  test("phone screens", async ({ page }) => {
    fs.mkdirSync(DIR, { recursive: true });
    const shot = async (name: string) => {
      await page.evaluate(() => {
        for (const animation of document.getAnimations()) animation.finish();
      });
      await page.screenshot({ path: path.join(DIR, `${name}.png`), fullPage: true });
    };

    await page.goto("/c/hills");
    await expect(page.getByRole("button", { name: "What needs fixing?" })).toBeVisible();
    await expect(page.getByText("Together we fix what troubles us.")).toBeVisible();
    await shot("congregant-home");

    await page.goto("/c/hills/garden");
    await expect(page.getByRole("heading", { name: "Garden" })).toBeVisible();
    await shot("garden");

    await page.goto("/c/hills?returning=1");
    await expect(page.getByText("Since you spoke")).toBeVisible();
    await shot("returning-visit");

    await page.goto("/c/hills/seed/hcc-2026-35-sewage");
    await expect(page.getByText(/We'll harvest when/)).toBeVisible();
    await expect(page.getByRole("list", { name: "Milestones" })).toBeVisible();
    await shot("seed-story");

    /* The approval is made in the steward's demo session, so the page reads it in that session (round 4, C). */
    await steward.post("/api/seed", { data: { churchId: "hills", op: "approve", seedId: "hcc-2026-38-refuse" } });
    await pastor(page);
    await page.goto("/c/hills/seed/hcc-2026-38-refuse");
    await expect(page.getByRole("button", { name: "I'm in" }).first()).toBeVisible();
    await shot("im-in");

    await pastor(page);
    await page.goto("/pastor");
    await expect(page.getByText("This week at Hills")).toBeVisible();
    await expect(page.getByText(/Neighbours did \d+ tasks · Pastor did \d+/)).toBeVisible();
    await shot("pastor-home");
    await page.getByText(/Neighbours did \d+ tasks/).screenshot({ path: path.join(DIR, "neighbours-strip.png") });

    await page.goto("/pastor/voices");
    await expect(page.getByRole("heading", { name: "Listening" })).toBeVisible();
    await shot("listening");

    await page.goto("/pastor/plant?topic=refuse");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("heading", { name: "Set the harvest goal" })).toBeVisible();
    await shot("plant-goal");

    await page.goto("/pastor/seed/hcc-2026-36-ambulances");
    await page.getByRole("button", { name: "Draft the one-page letter" }).click();
    await expect(page.locator("textarea")).toBeVisible();
    await shot("step-draft");

    /* What happened? asks about an approved milestone only. */
    await steward.post("/api/seed", { data: { churchId: "hills", op: "approve", seedId: "hcc-2026-35-sewage" } });
    await page.goto("/pastor/seed/hcc-2026-35-sewage/happened");
    await page.getByRole("button", { name: "Worked" }).click();
    await expect(page.getByLabel("Add a note (optional)")).toBeVisible();
    await shot("what-happened");

    await page.goto("/pastor/seed/hcc-2026-35-sewage/harvest");
    await expect(page.getByRole("heading", { name: "Did they deliver?" })).toBeVisible();
    await shot("harvest-check");

    await page.goto("/pastor/brain");
    await expect(page.getByRole("heading", { name: "What Hills is carrying" })).toBeVisible();
    await shot("brain");
  });
});

test.describe("desk deck", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("pastor desk and brain", async ({ page }) => {
    fs.mkdirSync(DIR, { recursive: true });
    await pastor(page);
    await page.goto("/pastor");
    await expect(page.getByText("This week at Hills")).toBeVisible();
    await page.evaluate(() => {
      for (const animation of document.getAnimations()) animation.finish();
    });
    await page.screenshot({ path: path.join(DIR, "pastor-desk-1440.png"), fullPage: true });
    await page.goto("/pastor/brain");
    await expect(page.getByRole("heading", { name: "What Hills is carrying" })).toBeVisible();
    await page.evaluate(() => {
      for (const animation of document.getAnimations()) animation.finish();
    });
    await page.screenshot({ path: path.join(DIR, "brain-1440.png"), fullPage: true });
  });
});
