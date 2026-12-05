import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { MENTOR_ID, MENTOR_NAME, mentorPassphrase, pastor, signInThroughForm, stewardRequest } from "./steward";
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
      await page.locator("textarea").fill("Sewage is in the lane behind the shops again.");
      await shot(page, "write");
      await page.locator("input[type=file]").setInputFiles(PHOTO);
      await page.getByRole("textbox", { name: /^Where\?/ }).fill("Budiriro, lane behind the shops");
      await page.getByRole("textbox", { name: /^When\?/ }).fill("This morning");
      await shot(page, "photo");
      await page.getByRole("button", { name: "Send" }).click();
      await expect(page.getByText("Your voice was added to")).toBeVisible();
      await shot(page, "receipt");
      await page.getByRole("link", { name: "Open seed" }).click();
      await expect(page.getByRole("button", { name: "Lend a hand" })).toBeVisible();
      await shot(page, "seed");
      await page.getByRole("button", { name: "Lend a hand" }).click();
      await shot(page, "levels");
      await page.getByRole("textbox", { name: /^Nickname/ }).fill("Rudo");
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
      await page.locator("textarea").fill("They marked new plots on the Monavale vlei this week.");
      await page.locator("input[type=file]").setInputFiles(PHOTO);
      await page.getByRole("textbox", { name: /^Where\?/ }).fill("The vlei edge");
      await page.getByRole("textbox", { name: /^When\?/ }).fill("Sunday");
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
      await expect(page.getByRole("heading", { name: "Pastor sign in." })).toBeVisible();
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
      /* Phones keep four steward links; the rest are one tap away on the More page. Wide screens show all seven on one line. */
      const header = page.locator("header");
      if (viewport.width < 768) {
        await expect(header.getByRole("link")).toHaveText([/Hills Community Church/, "Listening", "Garden", "Search", "More"]);
        await header.getByRole("link", { name: "More", exact: true }).click();
        await expect(page.getByRole("heading", { name: "More" })).toBeVisible();
        for (const name of ["Map", "Story", "Brain", "Settings"]) await expect(page.locator("main").getByRole("link", { name: new RegExp(`^${name}`) })).toBeVisible();
        await shot(page, "more");
      } else {
        const links = header.getByRole("navigation").getByRole("link");
        await expect(links).toHaveText(["Listening", "Garden", "Map", "Search", "Story", "Brain", "Settings"]);
        const tops = await links.evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top)));
        const logoTop = await header.getByRole("link", { name: /Hills Community Church/ }).evaluate((item) => item.getBoundingClientRect().top);
        expect(new Set(tops).size, "steward nav fits on one line").toBe(1);
        expect(Math.abs(tops[0] - logoTop), "steward nav sits beside the logo").toBeLessThan(12);
      }
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("D pastor deep in a seed", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`d-pastor-deep-${viewport.name}`, viewport.height);
      await pastor(page);
      await page.goto("/pastor/seed/hcc-2026-35-sewage");
      await expect(page.getByRole("heading", { name: "Budiriro sewer burst" })).toBeVisible();
      await shot(page, "timeline");
      /* Nothing to record until a milestone is approved: a proposal is never marked done. */
      await page.goto("/pastor/seed/hcc-2026-40-electricity/happened");
      await expect(page.getByText("Approve a milestone on the seed first.", { exact: false })).toBeVisible();
      /* The sewer seed's last step didn't work, so (as live) that milestone is still in progress, with nothing proposed after it. */
      await page.goto("/pastor/seed/hcc-2026-35-sewage");
      await expect(page.getByRole("button", { name: "Approve" })).toHaveCount(0);
      await expect(page.getByRole("link", { name: "What happened?" })).toBeVisible();
      /* Partly and Didn't keep the milestone open and the seed where it was; only Worked grows it. */
      for (const [label, file, headline, written] of [
        ["Partly", "partly", "It helped, but it's not done.", ""],
        [/Didn/, "didnt", "This step didn't work.", "Noted."],
        ["Worked", "worked", "This step worked.", "Councillor promised a crew by Friday."],
      ] as const) {
        await page.goto("/pastor/seed/hcc-2026-35-sewage/happened");
        await expect(page.getByRole("heading", { name: /What happened with/ })).toBeVisible();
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
        if (file !== "worked") await expect(page.getByText("The milestone stays open.", { exact: false })).toBeVisible();
        await shot(page, file);
      }
      await page.getByRole("link", { name: "Choose the next step" }).click();
      await page.getByRole("link", { name: "Rest this seed" }).click();
      await page.getByRole("button", { name: "2 weeks" }).click();
      await expect(page.getByRole("heading", { name: "Resting." })).toBeVisible();
      await shot(page, "fallow");
      await page.goto("/pastor/seed/hcc-2026-35-sewage");
      await page.getByRole("button", { name: "Wake now" }).click();
      /* Worked finished the milestone, so the next one waits for approval. */
      await expect(page.getByRole("button", { name: "Approve" })).toBeVisible();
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
      await page.getByRole("button", { name: /^Harvest/ }).first().click();
      await expect(page.getByText("Neighbours will see this as fixed.", { exact: false })).toBeVisible();
      await page.getByRole("button", { name: "Yes, it is fixed" }).click();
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
      await page.locator("textarea").fill(`${"The tap ran brown. ".repeat(120)}`.slice(0, 2000));
      await page.getByRole("button", { name: "Send" }).click();
      await expect(page.getByRole("heading", { name: "Your voice was heard." })).toBeVisible();
      await shot(page, "long");
      await page.goto("/c/hills");
      await page.getByRole("button", { name: "What needs fixing?" }).click();
      await page.locator("textarea").fill("Mvura haina kunaka, tinoda mvura yakachena 💧");
      await page.getByRole("button", { name: "Send" }).click();
      await expect(page.getByRole("heading", { name: "Your voice was heard." })).toBeVisible();
      await shot(page, "shona");
      await page.goto("/c/hills");
      await page.getByRole("button", { name: "What needs fixing?" }).click();
      const before = await voiceCount();
      await page.locator("textarea").fill("A second call, and still no ambulance.");
      await page.getByRole("button", { name: "Send" }).dblclick();
      await expect(page.getByRole("heading", { name: /Your voice was/ })).toBeVisible();
      expect(await voiceCount()).toBe(before + 1);
      await shot(page, "double-tap");
      await page.goto("/c/hills/garden");
      await shot(page, "garden");
      await page.goBack();
      await expect(page.getByRole("button", { name: "What needs fixing?" })).toBeVisible();
      await shot(page, "back");
      await page.getByRole("button", { name: "What needs fixing?" }).click();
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
      const since = page.getByRole("region", { name: "Since you spoke" });
      await expect(since.getByText("Budiriro sewer burst")).toBeVisible();
      await expect(since.getByText(/^(Latest: .+|Nothing new since .+)\.$/)).toBeVisible();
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
      await page.getByRole("button", { name: /^Harvest/ }).first().click();
      await page.getByRole("button", { name: "Yes, it is fixed" }).click();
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
      await expect(page.getByText("Suggested next milestone.")).toBeVisible();
      const title = page.locator("input").first();
      /* Round 3 (M4): a voice joined this seed, so "Start the work and tell those who raised it" finished
         itself; the milestone the pastor acts on is "Gather the facts". */
      await expect(title).toHaveValue("Gather evidence");
      await title.fill("Gather the facts on the feeder");
      await shot(page, "proposed");
      await page.getByRole("button", { name: "Approve" }).click();
      await expect(page.getByRole("button", { name: /Send a dated photo/ })).toBeVisible();
      await shot(page, "approved");
      await page.goto("/c/hills/seed/hcc-2026-40-electricity");
      await page.getByRole("button", { name: "I'm in" }).first().click();
      await page.getByRole("textbox", { name: /^Nickname/ }).fill("Rudo");
      await page.getByRole("button", { name: "Confirm" }).click();
      await expect(page.getByText("1 signed up")).toBeVisible();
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
      /* The next milestone on the path, under its one shared label (lib/seed-facts). */
      await expect(page.getByText("First meeting in the church hall").first()).toBeVisible();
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
      const line = `Neighbours did ${neighbours} tasks · Pastor did ${stewardDid}`;
      await pastor(page);
      await page.goto("/pastor");
      await expect(page.getByText(line)).toBeVisible();
      await shot(page, "home");
      await page.goto("/pastor/seed/hcc-2026-35-sewage");
      await expect(page.getByText(/Neighbours did \d+ tasks · Pastor did \d+/)).toBeVisible();
      await shot(page, "seed");
      await page.goto("/c/hills/seed/hcc-2026-35-sewage");
      await expect(page.getByText(/Neighbours did \d+ tasks · Pastor did \d+/)).toBeVisible();
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("R steward map", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`r-steward-map-${viewport.name}`, viewport.height);
      await page.context().clearCookies();
      await signInThroughForm(page);
      const data = (await (await steward.get("/api/steward/map?churchId=hills")).json()) as {
        topics: { id: string; title: string; count: number }[];
        voices: { id: string; text: string; topicId: string; lat: number; lng: number }[];
        seeds: { id: string; topicId: string; lat: number; lng: number }[];
      };
      const keep = [...data.topics].sort((a, b) => b.count - a.count)[0];
      expect(keep, "the demo has no voices with an area").toBeTruthy();
      await page.goto("/pastor/map");
      await expect(page.getByRole("heading", { name: "Map", exact: true })).toBeVisible();
      await expect(page.getByText("Simulated areas")).toBeVisible();
      await expect(page.getByText("OpenStreetMap. It sees which area you look at", { exact: false })).toBeVisible();
      await page.getByRole("button", { name: /Load the map/ }).click();
      const box = page.locator("[data-map]");
      await expect(box.locator("canvas.maplibregl-canvas")).toBeVisible();
      await idle(page);
      await shot(page, "map");
      for (const topic of data.topics) {
        if (topic.id === keep.id) continue;
        await page.getByRole("button", { name: `${topic.title} ${topic.count}`, exact: true }).click();
        await expect(page.getByRole("button", { name: `${topic.title} ${topic.count}`, exact: true })).toHaveAttribute("aria-pressed", "false");
      }
      await expect(page.getByRole("button", { name: `${keep.title} ${keep.count}`, exact: true })).toHaveAttribute("aria-pressed", "true");
      await idle(page);
      await shot(page, "filtered");
      /* A voice of the kept topic whose dot is clear of seed rings and other areas' dots. */
      const shown = data.voices.filter((voice) => voice.topicId === keep.id);
      const rings = data.seeds.filter((seed) => seed.topicId === keep.id);
      const target = await box.evaluate(
        (element, { shown, rings }) => {
          const map = (element as HTMLDivElement & { map?: { project(point: [number, number]): { x: number; y: number } } }).map!;
          const width = element.clientWidth;
          const height = element.clientHeight;
          const at = (lng: number, lat: number) => map.project([lng, lat]);
          for (const voice of shown) {
            const p = at(voice.lng, voice.lat);
            if (p.x < 24 || p.y < 24 || p.x > width - 64 || p.y > height - 40) continue;
            const ringClear = rings.every((seed) => {
              const q = at(seed.lng, seed.lat);
              return Math.hypot(p.x - q.x, p.y - q.y) > 22;
            });
            const dotClear = shown.every((other) => {
              if (other.lat === voice.lat && other.lng === voice.lng) return true;
              const q = at(other.lng, other.lat);
              return Math.hypot(p.x - q.x, p.y - q.y) > 16;
            });
            if (ringClear && dotClear) return { id: voice.id, x: p.x, y: p.y };
          }
          return null;
        },
        { shown, rings },
      );
      expect(target, "no voice dot is clear enough to tap").toBeTruthy();
      await box.locator("canvas.maplibregl-canvas").click({ position: { x: target!.x, y: target!.y } });
      const voice = shown.find((item) => item.id === target!.id)!;
      const card = page.locator(`[data-voice-id="${voice.id}"]`);
      await expect(card).toBeVisible();
      await expect(card).toContainText(voice.text.slice(0, 40));
      await expect(page.getByText(/voices? near here/)).toBeVisible();
      await shot(page, "voice");
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("S mentor link", async ({ page, browser, baseURL }) => {
      const log = watch(page);
      const shot = shooter(`s-mentor-link-${viewport.name}`, viewport.height);
      await clearMentorLinks();
      const church = (await (await steward.get("/api/church/hills")).json()) as { name: string; voices: { text: string }[] };
      const voiceTexts = church.voices.map((voice) => voice.text.replace(/^SAMPLE SIMULATED:\s*/i, "").slice(0, 40));
      await pastor(page);
      await page.goto("/pastor/settings");
      await expect(page.getByRole("heading", { name: "Mentor", exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Invite a mentor" }).click();
      const shown = page.getByText(/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
      await expect(shown).toBeVisible();
      const code = (await shown.textContent())!.trim();
      await expect(page.getByText("Invite not used yet")).toBeVisible();
      await shot(page, "invite");
      await page.reload();
      await expect(page.getByText("Invite not used yet")).toBeVisible();
      await expect(page.getByText(code)).toHaveCount(0);

      const mentorContext = await browser.newContext({ baseURL, viewport: { width: viewport.width, height: viewport.height } });
      try {
        const mentor = await mentorContext.newPage();
        const mentorLog = watch(mentor);
        await mentor.goto("/mentor");
        await expect(mentor.getByRole("heading", { name: "Mentor sign in." })).toBeVisible();
        await shot(mentor, "mentor-gate");
        await mentor.getByLabel("Mentor ID or name").fill(MENTOR_ID);
        await mentor.getByLabel("Passphrase").fill(mentorPassphrase());
        await mentor.getByRole("button", { name: "Sign in" }).click();
        await expect(mentor.getByText("No church has linked to you yet.")).toBeVisible();
        await shot(mentor, "mentor-empty");
        await mentor.getByLabel("Invite code").fill(code);
        await mentor.getByRole("button", { name: "Link", exact: true }).click();
        await expect(mentor.getByText(`Linked to ${church.name}.`)).toBeVisible();
        await expect(mentor.getByRole("heading", { name: church.name })).toBeVisible();
        await expect(mentor.getByText("Voices, last 90 days")).toBeVisible();
        await expect(mentor.getByRole("link", { name: "Seed list →" })).toHaveCount(0);
        await expect(mentor.getByText("Your pastor has not shared the seed list.")).toBeVisible();
        await expect(mentor.getByText("Where you could help")).toBeVisible();
        await expectNoVoices(mentor, voiceTexts);
        await shot(mentor, "totals");

        await page.reload();
        await expect(page.getByText(MENTOR_NAME)).toBeVisible();
        await page.getByLabel(/Share the seed list/).click();
        await expect(page.getByLabel(/Share the seed list/)).toBeChecked();
        await shot(page, "share-detail");

        await mentor.reload();
        await mentor.getByRole("link", { name: "Seed list →" }).click();
        await expect(mentor.getByText("Your pastor shared the seed list.", { exact: false })).toBeVisible();
        await expect(mentor.getByRole("heading", { name: "Budiriro sewer burst" })).toBeVisible();
        await expectNoVoices(mentor, voiceTexts);
        await shot(mentor, "seed-list");

        await page.getByRole("button", { name: "Remove", exact: true }).click();
        await expect(page.getByText("Remove this mentor? Their questions close.")).toBeVisible();
        await shot(page, "confirm-remove");
        await page.getByRole("button", { name: "Remove", exact: true }).click();
        await expect(page.getByText(MENTOR_NAME)).toHaveCount(0);
        await shot(page, "removed");

        await mentor.goto("/mentor");
        await expect(mentor.getByText("No church has linked to you yet.")).toBeVisible();
        await expect(mentor.getByText(church.name)).toHaveCount(0);
        await shot(mentor, "mentor-after");
        expect(mentorLog.errors, mentorLog.errors.join("\n")).toEqual([]);
        /* The seed list is refused now (a 403 the browser logs), and the page says so. */
        await mentor.goto("/mentor/church/hills");
        await expect(mentor.getByText("Nothing to show here.")).toBeVisible();
        await expect(mentor.getByRole("heading", { name: "Budiriro sewer burst" })).toHaveCount(0);
      } finally {
        await mentorContext.close();
        await clearMentorLinks();
      }
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("U a likely cause becomes the work", async ({ page }) => {
      const log = watch(page);
      const shot = shooter(`u-causes-${viewport.name}`, viewport.height);
      await pastor(page);
      await page.goto("/pastor/voices");
      const card = page.locator("section[aria-labelledby=causes-title]");
      await expect(card.getByRole("heading", { name: "What may lie behind the reports" })).toBeVisible();
      /* The demo is simulated history: the card says so, and nothing is confirmed until the pastor does it. */
      await expect(card.getByText("Simulated", { exact: true })).toBeVisible();
      await expect(card.getByText("No likely causes yet. When you confirm one, it shows here.")).toBeVisible();
      /* Round 3 (M1): every count is the last 30 days, so the possible causes are the recent ones. */
      const possible = card.locator("li", { has: page.getByText("Refuse not collected in Waterfalls", { exact: true }) });
      await expect(possible.getByText(/^2 in the last 30 days/)).toBeVisible();
      await expect(possible).toBeVisible();
      await shot(page, "listening");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, "Listening overflows sideways").toBeLessThanOrEqual(0);
      await possible.getByRole("button", { name: "Yes, likely one cause" }).click();
      await expect(card.getByText(/One likely cause may explain \d+% of what neighbours raised in the last 30 days\.$/)).toBeVisible();
      await shot(page, "confirmed");
      /* The brain can look at a place; with no model key it uses the catalogue keywords and never invents news. */
      const look = card.getByRole("button", { name: /^Look for a shared cause in / }).first();
      await look.click();
      await expect(card.getByRole("status").filter({ hasText: /No clear physical cause found\.|Found a possible shared cause: |Already listed: / })).toBeVisible();
      await card.getByRole("link", { name: "Start the work" }).first().click();
      await expect(page.getByText("Starting the work from: Refuse not collected in Waterfalls")).toBeVisible();
      await expect(page.getByLabel("Name it in your words")).toHaveValue("Refuse not collected in Waterfalls");
      /* The pastor may rename it; the work page still names the likely cause. */
      await page.getByLabel("Name it in your words").fill("Waterfalls refuse corner");
      await page.getByRole("button", { name: "Continue" }).click();
      await expect(page.getByRole("heading", { name: "Set the harvest goal" })).toBeVisible();
      await expect(page.locator("input")).toHaveValue(/truck collects on its day/);
      await page.getByRole("button", { name: "Continue" }).click();
      await page.getByRole("button", { name: "Gather helpers" }).click();
      await page.getByRole("button", { name: "Plant" }).click();
      await expect(page.getByRole("heading", { name: "Planted." })).toBeVisible();
      await page.getByRole("link", { name: "Continue" }).click();
      await expect(page.getByText("Likely cause: Refuse not collected in Waterfalls")).toBeVisible();
      await expect(page.getByRole("heading", { name: "Reports joined" })).toBeVisible();
      await shot(page, "work");

      /* A neighbour's sewage report naming the suburb joins the refuse-cause work through the confirmed cause. */
      await page.goto("/c/hills");
      await page.getByRole("button", { name: "What needs fixing?" }).click();
      await page.locator("textarea").fill("Bags are piled by the drain and it smells of sewage.");
      await page.getByRole("textbox", { name: /^Where\?/ }).fill("Waterfalls");
      await page.getByRole("button", { name: "Send" }).click();
      await expect(page.getByText("Your voice was added to Waterfalls refuse corner")).toBeVisible();
      await expect(page.getByText(/^You and \d+ others raised this\.$/)).toBeVisible();
      await expect(page.getByText(/same cause as/)).toHaveCount(0);
      await shot(page, "receipt");

      /* Neighbours never see the word "cause" or a cause that was not planted. */
      const view = await (await page.request.get("/api/church/hills?view=neighbour")).text();
      expect(view).not.toMatch(/causeId|"causes"|Sewer blocked in|Refuse not collected in/);
      expect(log.errors, log.errors.join("\n")).toEqual([]);
    });

    test("T ask a person", async ({ page, browser, baseURL }) => {
      const log = watch(page);
      const shot = shooter(`t-ask-mentor-${viewport.name}`, viewport.height);
      const seedPath = "/pastor/seed/hcc-2026-35-sewage";
      const run = `${viewport.name}-${Date.now().toString(36)}`;
      const plain = `How do we keep the council crew coming back to Budiriro? (${run}a)`;
      const withVoices = `Should the street meet the councillor before the crew returns? (${run}b)`;
      const token = `crewledger${Date.now().toString(36)}${viewport.name}`;
      const answer = `${token}: write down each crew visit with the date and the street, and read the list back at the ward meeting.`;
      const title = `Keep a crew visit ledger ${token}`;
      await clearMentorLinks();
      const mentorContext = await browser.newContext({ baseURL, viewport: { width: viewport.width, height: viewport.height } });
      try {
        await linkMentor(mentorContext.request);
        await pastor(page);
        await page.goto(seedPath);
        await expect(page.getByRole("heading", { name: "Ask your mentor" })).toBeVisible();
        const ask = async (question: string, includeVoices: boolean) => {
          await page.getByPlaceholder("Your question").fill(question);
          const include = page.getByLabel(/Include neighbours' words/);
          if (includeVoices) await include.check();
          await expect(include).toBeChecked({ checked: includeVoices });
          await page.getByRole("button", { name: "Ask", exact: true }).click();
          const nudge = page.getByRole("link", { name: "Let them know on WhatsApp" });
          await expect(nudge).toBeVisible();
          await expect(page.getByText(question)).toBeVisible();
          const href = decodeURIComponent((await nudge.getAttribute("href")) ?? "");
          expect(href).toContain("/mentor");
          expect(href).not.toContain(run);
          expect(href).not.toContain(question.slice(0, 20));
        };
        await ask(plain, false);
        await shot(page, "asked");
        await ask(withVoices, true);
        await shot(page, "asked-with-words");

        const mentor = await mentorContext.newPage();
        const mentorLog = watch(mentor);
        await mentor.goto("/mentor");
        await expect(mentor.getByRole("heading", { name: "Questions waiting" })).toBeVisible();
        await shot(mentor, "waiting");
        await mentor.getByRole("link", { name: new RegExp(`${run}b`) }).click();
        await expect(mentor.getByRole("heading", { name: /Question from Hills Community Church/ })).toBeVisible();
        await expect(mentor.getByText(withVoices)).toBeVisible();
        /* The seed card starts folded so Send answer stays above the fold on a phone. */
        await expect(mentor.getByText("Your pastor added neighbours' words.")).toBeVisible();
        await expect(mentor.getByRole("button", { name: "Send answer" })).toBeInViewport();
        await mentor.getByRole("button", { name: "Show the seed" }).click();
        await expect(mentor.getByText("Neighbours' words, shared by your pastor")).toBeVisible();
        await shot(mentor, "with-words", { longRead: true });
        await mentor.goto("/mentor");
        await mentor.getByRole("link", { name: new RegExp(`${run}a`) }).click();
        await expect(mentor.getByText(plain)).toBeVisible();
        await expect(mentor.getByText("About the seed")).toBeVisible();
        await expect(mentor.getByText("Neighbours' words, shared by your pastor")).toHaveCount(0);
        await mentor.getByLabel("Your answer").fill(answer);
        await shot(mentor, "answer");
        await mentor.getByRole("button", { name: "Send answer" }).click();
        await expect(mentor.getByText(/^Your answer ·/)).toBeVisible();
        await shot(mentor, "answered");

        await page.reload();
        await expect(page.getByText(answer)).toBeVisible();
        await shot(page, "answer-on-seed");
        /* The answer also reaches the pastor's home, not only this seed. */
        await page.goto("/pastor");
        await expect(page.getByText("Your mentor answered")).toBeVisible();
        await page.getByRole("link", { name: `${MENTOR_NAME} answered about Budiriro sewer burst` }).first().click();
        await expect(page.getByText(answer)).toBeVisible();

        await mentor.getByLabel("Worth keeping").click();
        await expect(mentor.getByLabel("Worth keeping")).toBeChecked();
        await mentor.getByRole("button", { name: "Add to the shared guide" }).click();
        await expect(mentor.getByText("Any church's companion will be able to cite this answer. The question, the church's name and your name stay out.", { exact: false })).toBeVisible();
        await mentor.getByLabel("Short title").fill(title);
        await shot(mentor, "confirm-share", { longRead: true }); // the confirm box opens below Worth keeping; on a phone its button sits just under the fold
        await mentor.getByRole("button", { name: "Add to the shared guide" }).click();
        await expect(mentor.getByText("In the shared guide.", { exact: false })).toBeVisible();
        /* While it is in the guide, Worth keeping stays ticked: taking it out is its own step. */
        await expect(mentor.getByLabel("Worth keeping")).toBeDisabled();
        await shot(mentor, "shared");
        expect(mentorLog.errors, mentorLog.errors.join("\n")).toEqual([]);

        await page.goto(`/pastor/search?q=${token}`);
        await expect(page.getByRole("heading", { name: "Playbook · 1" })).toBeVisible();
        await expect(page.getByText(title)).toBeVisible();
        await shot(page, "search");

        /* A mentor can take an answer back out of the shared guide. */
        await mentor.getByRole("button", { name: "Take it out of the shared guide" }).click();
        await expect(mentor.getByText("Take this answer out of the shared guide?")).toBeInViewport();
        await mentor.getByRole("button", { name: "Take it out of the shared guide" }).click();
        await expect(mentor.getByRole("button", { name: "Add to the shared guide" })).toBeVisible();
        await expect(mentor.getByLabel("Worth keeping")).toBeEnabled();

        /* Kept answers carries the reader's own header: the steward's for the steward, the mentor's for the mentor. */
        await page.goto("/mentor/lessons");
        await expect(page.getByRole("heading", { name: "Kept answers" })).toBeVisible();
        await expect(page.locator("header")).toContainText("Hills Community Church");
        await expect(page.getByText(answer)).toBeVisible();
        await shot(page, "kept-steward");
        await mentor.goto("/mentor/lessons");
        await expect(mentor.getByRole("heading", { name: "Kept answers" })).toBeVisible();
        await expect(mentor.locator("header")).toContainText(`Mentor · ${MENTOR_NAME}`);
        await shot(mentor, "kept-mentor");

        /* After removal the steward keeps the history, labelled as a former mentor. */
        await clearMentorLinks();
        await page.goto(seedPath);
        await expect(page.getByText(answer)).toBeVisible();
        await expect(page.getByText(withVoices)).toBeVisible();
        await expect(page.getByText(/You asked a former mentor/).first()).toBeVisible();
        await expect(page.getByText(/You asked your mentor/i)).toHaveCount(0);
        await expect(page.getByText("No mentor yet.")).toBeVisible();
        await expect(page.getByRole("link", { name: "Let them know on WhatsApp" })).toHaveCount(0);
        await shot(page, "former-mentor");
      } finally {
        await mentorContext.close();
        await clearMentorLinks();
      }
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
  return async (page: Page, step: string, options: { longRead?: boolean } = {}) => {
    n += 1;
    const dir = path.join("ux-screens", journey);
    fs.mkdirSync(dir, { recursive: true });
    await page.evaluate(() => {
      for (const animation of document.getAnimations()) animation.finish();
    });
    await page.screenshot({ path: path.join(dir, `${String(n).padStart(2, "0")}-${step}.png`), fullPage: true });
    if (fold <= 812 && !options.longRead) {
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
      await page.locator("textarea").fill("They marked new plots on the Monavale vlei this week.");
      await page.locator("input[type=file]").setInputFiles(PHOTO);
      await page.getByRole("textbox", { name: /^Where\?/ }).fill("The vlei edge");
      await page.getByRole("textbox", { name: /^When\?/ }).fill("Sunday");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("heading", { name: "Your voice was heard." })).toBeVisible();
}

/**
 * Stored voices (sends), read as the steward. The neighbour view's voiceTotal counts people, so a
 * second send from the same phone does not move it (round 4, B); a double tap must still store one.
 */
async function voiceCount() {
  const body = (await (await steward.get("/api/church/hills")).json()) as { voices: unknown[] };
  return body.voices.length;
}

/** Wait until the map has drawn what it was told to (after load or a filter change). */
async function idle(page: Page) {
  await page.locator("[data-map]").evaluate(
    (element) =>
      new Promise<void>((resolve) => {
        const started = Date.now();
        const check = () => {
          const map = (element as HTMLDivElement & { map?: { isStyleLoaded(): boolean; loaded(): boolean; getLayer(id: string): unknown; once(event: string, fn: () => void): void } }).map;
          if (map && map.isStyleLoaded() && map.getLayer("voice-dots")) {
            if (map.loaded()) resolve();
            else map.once("idle", () => resolve());
            return;
          }
          if (Date.now() - started > 30_000) resolve();
          else setTimeout(check, 100);
        };
        check();
      }),
  );
}

/** End every mentor link and invite for hills, so each journey starts unlinked. */
async function clearMentorLinks() {
  const { links } = (await (await steward.get("/api/steward/mentors")).json()) as { links: { id: string }[] };
  for (const link of links) {
    const response = await steward.post("/api/steward/mentors", { data: { op: "remove", linkId: link.id } });
    expect(response.ok(), `remove ${link.id}: ${response.status()}`).toBeTruthy();
  }
}

/** Invite through the steward API and redeem as the test mentor, signing that context in. */
async function linkMentor(mentor: APIRequestContext) {
  const invite = (await (await steward.post("/api/steward/mentors", { data: { op: "invite" } })).json()) as { code: string };
  const login = await mentor.post("/api/mentor/login", { data: { mentorId: MENTOR_ID, passphrase: mentorPassphrase() } });
  expect(login.ok(), `mentor login: ${login.status()}`).toBeTruthy();
  const link = await mentor.post("/api/mentor/link", { data: { code: invite.code } });
  expect(link.ok(), `mentor link: ${link.status()}`).toBeTruthy();
}

/** The mentor's page must carry no neighbour's words. */
async function expectNoVoices(page: Page, voiceTexts: string[]) {
  const text = await page.locator("body").innerText();
  expect(text).not.toMatch(/SAMPLE SIMULATED/i);
  const leaked = voiceTexts.filter((voice) => voice.length >= 12 && text.includes(voice));
  expect(leaked, `voice text on a mentor page: ${leaked.join(" | ")}`).toEqual([]);
}
