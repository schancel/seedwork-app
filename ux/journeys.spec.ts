import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { pastor, signInThroughForm, stewardRequest } from "./steward";
import fs from "node:fs";
import path from "node:path";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const PHOTO = path.join(process.cwd(), "ux", "dot.png");

test.beforeAll(() => {
  fs.writeFileSync(PHOTO, PNG);
});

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

for (const viewport of [
  { name: "375", width: 375, height: 812 },
  { name: "1440", width: 1440, height: 900 },
] as const) {
  test.describe(`viewport ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("A first-time congregant", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`a-congregant-${viewport.name}`, viewport.height);
      await page.goto("/c/hills");
      await page.getByRole("button", { name: "What needs fixing?" }).click();
      await expect(page.getByRole("heading", { name: "What needs fixing?" })).toBeVisible();
      await shot(page, "land");
      await page.getByRole("button", { name: "Write" }).click();
      await page.locator("textarea").fill("Sewage is in the lane behind the shops again.");
      await shot(page, "write");
      await page.locator("input[type=file]").setInputFiles(PHOTO);
      await page.getByPlaceholder("Where?").fill("Lane behind the shops");
      await page.getByPlaceholder("When?").fill("This morning");
      await shot(page, "photo");
      await page.getByRole("button", { name: "Send" }).click();
      await expect(page.getByText("Your voice was added to")).toBeVisible();
      await shot(page, "receipt");
      await page.getByRole("link", { name: "Open seed" }).click();
      await expect(page.getByRole("button", { name: "Lend a hand" })).toBeVisible();
      await shot(page, "seed");
      await page.getByRole("button", { name: "Lend a hand" }).click();
      await shot(page, "levels");
      await page.getByPlaceholder("Nickname").fill("Rudo");
      await page.getByRole("button", { name: "Confirm" }).click();
      await expect(page.getByText(/You're one of \d+ hands/)).toBeVisible();
      await shot(page, "hands");
      await page.getByRole("link", { name: "Garden" }).first().click();
      await expect(page.getByRole("heading", { name: "Garden" })).toBeVisible();
      await shot(page, "garden");
      await expect(page.getByRole("heading", { name: "Wins" })).toBeVisible();
      await shot(page, "wins");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("B unmatched voice, then the same photo twice", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`b-unmatched-${viewport.name}`, viewport.height);
      await page.goto("/c/hills");
      await page.getByRole("button", { name: "What needs fixing?" }).click();
      await page.getByRole("button", { name: "Write" }).click();
      await page.locator("textarea").fill("They marked new plots on the Monavale vlei this week.");
      await page.locator("input[type=file]").setInputFiles(PHOTO);
      await page.getByPlaceholder("Where?").fill("The vlei edge");
      await page.getByPlaceholder("When?").fill("Sunday");
      await page.getByRole("button", { name: "Send" }).click();
      await expect(page.getByRole("heading", { name: "Your voice was heard." })).toBeVisible();
      await shot(page, "heard");
      await postPhoto(page);
      await shot(page, "same-photo-again");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("C first-time pastor", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`c-pastor-first-${viewport.name}`, viewport.height);
      await page.context().clearCookies();
      await page.goto("/pastor");
      await expect(page.getByRole("heading", { name: "Steward sign in." })).toBeVisible();
      await shot(page, "gate");
      await signInThroughForm(page);
      await expect(page.getByText("Your next step")).toBeVisible();
      await shot(page, "home");
      await page.getByRole("link", { name: "Take this step" }).click();
      await expect(page.getByRole("heading", { name: "Plant a seed" })).toBeVisible();
      await shot(page, "next-step");
      await page.getByRole("link", { name: "Back" }).click();
      await expect(page.getByRole("heading", { name: "Listening" })).toBeVisible();
      await shot(page, "listening");
      await page.getByRole("link", { name: "Plant", exact: true }).first().click();
      await expect(page.getByText("Name it in your words")).toBeVisible();
      await page.getByRole("button", { name: "Continue" }).click();
      await expect(page.getByRole("heading", { name: "Set the harvest goal" })).toBeVisible();
      await shot(page, "win-line");
      await page.locator("input").fill("The vlei edge stays free of new plots.");
      await page.getByRole("button", { name: "Continue" }).click();
      await page.getByRole("button", { name: "Gather helpers" }).click();
      await page.getByRole("button", { name: "Plant" }).click();
      await expect(page.getByRole("heading", { name: "Planted." })).toBeVisible();
      await expect(page.getByText("127.0.0.1")).toHaveCount(0);
      await shot(page, "planted");
      await page.getByRole("link", { name: "Continue" }).click();
      await expect(page.getByText(/What.s next/)).toBeVisible();
      await shot(page, "share");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("D pastor deep in a seed", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`d-pastor-deep-${viewport.name}`, viewport.height);
      await pastor(page);
      await page.goto("/pastor/seed/hcc-2026-35-sewage");
      await expect(page.getByRole("heading", { name: "Budiriro sewer burst" })).toBeVisible();
      await shot(page, "timeline");
      for (const [label, file, headline, written] of [
        ["Worked", "worked", "This step worked.", "Councillor promised a crew by Friday."],
        ["Partly", "partly", "It helped, but it's not done.", ""],
        [/Didn/, "didnt", "This step didn't work.", "Noted."],
      ] as const) {
        await page.goto("/pastor/seed/hcc-2026-35-sewage/happened");
        await page.getByRole("button", { name: label }).click();
        await expect(page.getByRole("button", { name: label, pressed: true })).toBeVisible();
        await expect(page.getByText("A short note helps, but it's optional.")).toBeVisible();
        await expect(page.getByLabel("Add a note (optional)")).toBeVisible();
        if (file === "worked") await shot(page, "note");
        if (written) {
          await page.getByLabel("Add a note (optional)").fill(written);
          await page.getByRole("button", { name: "Save" }).click();
        } else {
          await page.getByRole("button", { name: "Skip" }).click();
        }
        await expect(page.getByRole("heading", { name: headline })).toBeVisible();
        await shot(page, file);
      }
      await page.getByRole("link", { name: "Choose the next step" }).click();
      await page.getByRole("link", { name: "Rest this seed" }).click();
      await page.getByRole("button", { name: "2 weeks" }).click();
      await expect(page.getByRole("heading", { name: "Resting." })).toBeVisible();
      await shot(page, "fallow");
      await page.goto("/pastor/seed/hcc-2026-35-sewage");
      await page.getByRole("button", { name: "Wake now" }).click();
      await expect(page.getByRole("link", { name: "What happened?" })).toBeVisible();
      await expect(page.getByText("Councillor promised a crew by Friday.").first()).toBeVisible();
      await shot(page, "awake");
      await page.goto("/c/hills/seed/hcc-2026-35-sewage");
      /* Neighbours see the outcome, never the steward's own note. */
      await expect(page.getByText("This step worked.").first()).toBeVisible();
      await expect(page.getByText("Councillor promised a crew by Friday.")).toHaveCount(0);
      await page.goto("/pastor/seed/hcc-2026-35-sewage");
      await page.getByRole("link", { name: "Harvest" }).click();
      await expect(page.getByRole("heading", { name: "Did they deliver?" })).toBeVisible();
      await shot(page, "confirm");
      await page.getByRole("button", { name: "Harvest anyway" }).click();
      await expect(page.getByRole("heading", { name: "Harvested." })).toBeVisible();
      await shot(page, "harvested");
      await page.getByRole("link", { name: "Continue" }).click();
      await page.goto("/pastor/seeds");
      await expect(page.getByRole("heading", { name: "Wins" })).toBeVisible();
      await shot(page, "wins");
      await page.goto("/pastor/seed/hcc-2026-35-sewage");
      await page.getByRole("button", { name: "They backed out? Replant" }).click();
      await expect(page.getByText("Replanted. The earlier story stays.")).toBeVisible();
      await shot(page, "replant");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("E search and year in review", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`e-search-story-${viewport.name}`, viewport.height);
      await pastor(page);
      await page.goto("/pastor/search?q=water");
      await expect(page.getByRole("heading", { name: "Voices" })).toBeVisible();
      await shot(page, "search");
      await page.goto("/pastor/story");
      await expect(page.getByRole("heading", { name: "The story so far" })).toBeVisible();
      await expect(page.getByText("Since December 2025, this church has turned neighbours' words into tended seeds.")).toBeVisible();
      await shot(page, "year");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("F edge cases", async ({ page, request }) => {
      const log = watch(page);
      const shot = shooter(`f-edges-${viewport.name}`, viewport.height);
      await page.goto("/c/hills");
      await page.getByRole("button", { name: "What needs fixing?" }).click();
      await expect(page.getByRole("button", { name: "Send" })).toBeDisabled();
      await shot(page, "empty");
      await page.getByRole("button", { name: "Write" }).click();
      await page.locator("textarea").fill(`${"The tap ran brown. ".repeat(120)}`.slice(0, 2000));
      await page.getByRole("button", { name: "Send" }).click();
      await expect(page.getByText(/raised this/)).toBeVisible();
      await shot(page, "long");
      await page.goto("/c/hills");
      await page.getByRole("button", { name: "What needs fixing?" }).click();
      await page.getByRole("button", { name: "Write" }).click();
      await page.locator("textarea").fill("Mvura haina kunaka, tinoda mvura yakachena 💧");
      await page.getByRole("button", { name: "Send" }).click();
      await expect(page.getByText(/raised this/)).toBeVisible();
      await shot(page, "shona");
      await page.goto("/c/hills");
      await page.getByRole("button", { name: "What needs fixing?" }).click();
      await page.getByRole("button", { name: "Write" }).click();
      const before = await voiceCount(request);
      await page.locator("textarea").fill("A second call, and still no ambulance.");
      await page.getByRole("button", { name: "Send" }).dblclick();
      await expect(page.getByRole("heading", { name: /Your voice was/ })).toBeVisible();
      expect(await voiceCount(request)).toBe(before + 1);
      await shot(page, "double-tap");
      await page.goto("/c/hills/garden");
      await shot(page, "garden");
      await page.goBack();
      await expect(page.getByRole("button", { name: "What needs fixing?" })).toBeVisible();
      await shot(page, "back");
      await page.getByRole("button", { name: "What needs fixing?" }).click();
      await page.getByRole("button", { name: "Write" }).click();
      await page.locator("textarea").fill("Halfway through a sentence");
      await page.reload();
      await expect(page.getByRole("button", { name: "What needs fixing?" })).toBeVisible();
      await shot(page, "refresh");
      await pastor(page);
      await page.goto("/pastor/seed/not-a-real-seed");
      await expect(page.getByRole("heading", { name: "That seed isn't here." })).toBeVisible();
      await shot(page, "missing-pastor");
      await page.goto("/c/hills/seed/not-a-real-seed");
      await expect(page.getByRole("heading", { name: "That seed isn't here." })).toBeVisible();
      await shot(page, "missing-congregant");
      await steward.post("/api/seed", {
        data: { churchId: "hills", op: "fallow", seedId: "hcc-2026-40-electricity", until: Date.now() - 60_000, note: "The date passed." },
      });
      await page.goto("/pastor/seed/hcc-2026-40-electricity");
      await expect(page.getByText("The rest ended.")).toBeVisible();
      await shot(page, "fallow-passed");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("G garden home", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`g-garden-home-${viewport.name}`, viewport.height);
      await page.goto("/c/hills");
      await expect(page.getByText("neighbours have spoken")).toBeVisible();
      await shot(page, "garden");
      await page.getByRole("button", { name: "What needs fixing?" }).click();
      await shot(page, "compose");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("H weekly rhythm", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`h-weekly-${viewport.name}`, viewport.height);
      await pastor(page);
      await page.goto("/pastor");
      await expect(page.getByText("This week at Hills")).toBeVisible();
      await expect(page.getByRole("link", { name: "Take this step" })).toBeVisible();
      await expect(page.getByText(/new voices on/)).toBeVisible();
      await shot(page, "week");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("I seed story", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`i-seed-story-${viewport.name}`, viewport.height);
      await pastor(page);
      await page.goto("/pastor/seed/hcc-2026-35-sewage");
      await expect(page.getByText("Harvest when:")).toBeVisible();
      await expect(page.getByText(/What.s next/)).toBeVisible();
      await shot(page, "story");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("J returning visitor", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`j-returning-${viewport.name}`, viewport.height);
      await page.goto("/c/hills?returning=1");
      await expect(page.getByText("Since you spoke")).toBeVisible();
      await expect(page.getByText("Harare Water")).toBeVisible();
      await shot(page, "since");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("K plant ceremony", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`k-plant-ceremony-${viewport.name}`, viewport.height);
      await pastor(page);
      await page.goto("/pastor/plant?topic=wetlands");
      await expect(page.getByText("Name it in your words")).toBeVisible();
      await page.getByRole("button", { name: "Continue" }).click();
      await expect(page.getByText("Harvest when")).toBeVisible();
      await page.getByRole("button", { name: "Help me write it" }).click();
      await page.getByRole("button", { name: "Continue" }).click();
      await page.getByRole("button", { name: "Gather helpers" }).click();
      await page.getByRole("button", { name: "Plant" }).click();
      await expect(page.getByRole("heading", { name: "Planted." })).toBeVisible();
      await expect(page.getByRole("link", { name: "Share to WhatsApp" })).toBeVisible();
      await shot(page, "planted");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("L harvest ceremony", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`l-harvest-ceremony-${viewport.name}`, viewport.height);
      await pastor(page);
      await page.goto("/pastor/seed/hcc-2026-35-sewage/harvest");
      await page.getByRole("button", { name: /Harvest/ }).click();
      await expect(page.getByRole("heading", { name: "Harvested." })).toBeVisible();
      await expect(page.getByRole("link", { name: "Share to WhatsApp" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Continue" })).toBeVisible();
      await shot(page, "harvested");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("M step draft", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`m-step-draft-${viewport.name}`, viewport.height);
      await pastor(page);
      await page.goto("/pastor/seed/hcc-2026-36-ambulances");
      await expect(page.getByRole("heading", { name: /Glen View clinic transfer/ })).toBeVisible();
      await page.getByRole("button", { name: "Draft the one-page letter" }).click();
      const draft = page.locator("textarea");
      await expect(draft).toBeVisible();
      await expect(draft).toHaveValue(/Hills Community Church/);
      await shot(page, "draft");
      await page.getByRole("button", { name: "Use this step" }).click();
      await expect(page.getByText("Draft the one-page letter").first()).toBeVisible();
      await shot(page, "used");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("N harvest goal", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`n-harvest-goal-${viewport.name}`, viewport.height);
      await pastor(page);
      await page.goto("/pastor/plant?topic=refuse");
      await page.getByRole("button", { name: "Continue" }).click();
      await expect(page.getByRole("heading", { name: "Set the harvest goal" })).toBeVisible();
      await expect(page.getByText(/Similar:/).first()).toBeVisible();
      await shot(page, "suggestions");
      await page.getByText(/Similar:/).first().click();
      const field = page.locator("input");
      await field.fill("Refuse collected every Tuesday in Hills for 4 weeks, confirmed by the street");
      await page.getByRole("button", { name: "Continue" }).click();
      await page.getByRole("button", { name: "Gather helpers" }).click();
      await page.getByRole("button", { name: "Plant" }).click();
      await expect(page.getByRole("heading", { name: "Planted." })).toBeVisible();
      await shot(page, "planted");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("O milestone loop", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`o-milestone-${viewport.name}`, viewport.height);
      await pastor(page);
      await page.goto("/pastor/seed/hcc-2026-40-electricity");
      await expect(page.getByRole("heading", { name: /Mabvuku feeder faults/ })).toBeVisible();
      await expect(page.getByText("The brain suggests this milestone.")).toBeVisible();
      const title = page.locator("input").first();
      await title.fill("Plant the seed and tell the street");
      await shot(page, "proposed");
      await page.getByRole("button", { name: "Approve" }).click();
      await expect(page.getByRole("button", { name: /Tell each person the harvest goal/ })).toBeVisible();
      await shot(page, "approved");
      await page.goto("/c/hills/seed/hcc-2026-40-electricity");
      await page.getByRole("button", { name: "I'm in" }).first().click();
      await page.getByPlaceholder("Nickname").fill("Rudo");
      await page.getByRole("button", { name: "Confirm" }).click();
      await expect(page.getByText("2 signed up")).toBeVisible();
      await shot(page, "joined");
      await page.goto("/pastor/seed/hcc-2026-40-electricity/happened");
      await page.getByRole("button", { name: "Worked" }).click();
      await expect(page.getByRole("button", { name: "Worked", pressed: true })).toBeVisible();
      await page.getByRole("button", { name: "Skip" }).click();
      await expect(page.getByRole("heading", { name: "This step worked." })).toBeVisible();
      await expect(page.getByText("WE ARE DOING IT")).toBeVisible();
      await expect(page.getByText("The plant grew.")).toBeVisible();
      await shot(page, "grew");
      await page.getByRole("link", { name: "Choose the next step" }).click();
      await expect(page.getByText("Gather evidence").first()).toBeVisible();
      await shot(page, "next");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("P the brain", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`p-brain-${viewport.name}`, viewport.height);
      await pastor(page);
      await page.goto("/pastor/brain");
      await expect(page.getByRole("heading", { name: "What Hills is carrying" })).toBeVisible();
      await expect(page.getByRole("button", { name: /^Water/ })).toBeVisible();
      await shot(page, "pastor");
      await page.goto("/c/hills/brain");
      await expect(page.getByRole("heading", { name: "What Hills is carrying" })).toBeVisible();
      await expect(page.getByRole("button", { name: /^Sewage/ })).toBeVisible();
      await shot(page, "public");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("Q who did the work", async ({ page, request }) => {
      const log = watch(page);
      const shot = shooter(`q-work-strip-${viewport.name}`, viewport.height);
      const church = (await (await steward.get("/api/church/hills")).json()) as {
        seeds: { milestones: { status: string; tasks: { finished?: boolean; signups: unknown[] }[] }[] }[];
      };
      let neighbours = 0;
      let stewardDid = 0;
      for (const seed of church.seeds) {
        for (const milestone of seed.milestones) {
          if (milestone.status === "done") stewardDid += 1;
          for (const task of milestone.tasks) {
            if (task.finished && task.signups.length > 0) neighbours += 1;
          }
        }
      }
      const line = `Neighbours did ${neighbours} tasks · Steward did ${stewardDid}`;
      await pastor(page);
      await page.goto("/pastor");
      await expect(page.getByText(line)).toBeVisible();
      await shot(page, "home");
      await page.goto("/pastor/seed/hcc-2026-35-sewage");
      await expect(page.getByText(/Neighbours did \d+ tasks · Steward did \d+/)).toBeVisible();
      await shot(page, "seed");
      await page.goto("/c/hills/seed/hcc-2026-35-sewage");
      await expect(page.getByText(/Neighbours did \d+ tasks · Steward did \d+/)).toBeVisible();
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });
  });
}

function watch(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (text.includes("favicon")) return;
    errors.push(text);
  });
  return { errors };
}

function shooter(journey: string, fold: number) {
  let n = 0;
  const trail: string[] = [];
  return async (page: Page, step: string) => {
    n += 1;
    const dir = path.join("ux-screens", journey);
    fs.mkdirSync(dir, { recursive: true });
    await page.evaluate(() => {
      for (const animation of document.getAnimations()) animation.finish();
    });
    await page.screenshot({ path: path.join(dir, `${String(n).padStart(2, "0")}-${step}.png`), fullPage: true });
    if (fold <= 812) {
      const primary = page.locator("main a.bg-leaf, main button.bg-leaf").first();
      if (await primary.count()) {
        const box = await primary.boundingBox();
        expect(box, `${step} has no primary box`).toBeTruthy();
        expect(box!.y + Math.min(box!.height, 64), `${journey} ${step} primary is below the fold`).toBeLessThanOrEqual(fold);
      }
    }
    const pathname = new URL(page.url()).pathname;
    const menus = new Set(["/pastor", "/pastor/seeds", "/pastor/voices"]);
    if (menus.has(pathname) && trail.includes(pathname) && trail.at(-1) !== pathname) {
      throw new Error(`Loop back to ${pathname} on ${step}`);
    }
    if (trail.at(-1) !== pathname) trail.push(pathname);
  };
}

async function postPhoto(page: Page) {
  await page.goto("/c/hills");
  await page.getByRole("button", { name: "What needs fixing?" }).click();
  await page.getByRole("button", { name: "Write" }).click();
      await page.locator("textarea").fill("They marked new plots on the Monavale vlei this week.");
      await page.locator("input[type=file]").setInputFiles(PHOTO);
      await page.getByPlaceholder("Where?").fill("The vlei edge");
      await page.getByPlaceholder("When?").fill("Sunday");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("heading", { name: "Your voice was heard." })).toBeVisible();
}

async function voiceCount(request: APIRequestContext) {
  const body = (await (await request.get("/api/church/hills")).json()) as { voiceTotal: number };
  return body.voiceTotal;
}
