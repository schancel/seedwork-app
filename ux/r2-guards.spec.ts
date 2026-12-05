import { expect, test, type APIRequestContext, type Locator, type Page } from "@playwright/test";
import { MENTOR_ID, mentorPassphrase, pastor, stewardRequest } from "./steward";

/*
 * Round 2 guards. Root cause 1: a confirmation must be read back from what was stored, so each
 * action is done, the page reloaded, and the same state expected. Root cause 4: after each in-page
 * state change, the new heading is focused and in view on a 360x640 phone with text at 150%.
 */

const SEED = "hcc-2026-35-sewage";
const SEED_NAME = "Budiriro sewer burst";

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

/** Count geolocation requests on the page, answering each with a fixed point. */
async function watchLocation(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __locates: number };
    w.__locates = 0;
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (ok: PositionCallback) => {
          w.__locates += 1;
          ok({ coords: { latitude: -17.89, longitude: 30.93, accuracy: 50 } } as GeolocationPosition);
        },
      },
    });
  });
  return () => page.evaluate(() => (window as unknown as { __locates: number }).__locates);
}

test.describe("act, reload, same state", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("follow on this phone, and it shows in Since you spoke", async ({ page }) => {
    await page.goto(`/c/hills/seed/${SEED}`);
    await page.getByRole("button", { name: "Follow on this phone" }).click();
    await expect(page.getByText("Following on this phone.", { exact: false })).toBeVisible();
    await page.reload();
    await expect(page.getByText("Following on this phone.", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Follow on this phone" })).toHaveCount(0);
    await page.goto("/c/hills");
    const since = page.getByRole("region", { name: "Since you spoke" });
    await expect(since).toBeVisible();
    await expect(since.getByText(SEED_NAME)).toBeVisible();
  });

  test("lend a hand: stored on the server, read back after a reload", async ({ page }) => {
    await page.goto(`/c/hills/seed/${SEED}`);
    await page.getByRole("button", { name: "Lend a hand" }).click();
    await page.getByRole("textbox", { name: /^Nickname/ }).fill("Rudo");
    await page.getByRole("button", { name: "Confirm" }).click();
    const lent = page.getByText(/You're one of \d+ hands\./);
    await expect(lent).toBeVisible();
    const said = await lent.innerText();
    await page.reload();
    await expect(page.getByText(said)).toBeVisible();
    await expect(page.getByRole("button", { name: "Lend a hand" })).toHaveCount(0);
    /* The demo reset forgets the hand on the server: the page must stop saying it. */
    await steward.post("/api/church/hills", { data: { reset: true } });
    await page.reload();
    await expect(page.getByRole("button", { name: "Lend a hand" })).toBeVisible();
    await expect(page.getByText(/You're one of \d+ hands\./)).toHaveCount(0);
  });

  test("rough area: on by default, stays off once unticked, asked only on Send when ticked", async ({ page }) => {
    const locates = await watchLocation(page);
    await page.goto("/c/hills");
    await page.getByRole("button", { name: "What needs fixing?" }).click();
    const box = page.getByRole("checkbox", { name: /Add my rough area/ });
    await expect(box).toBeChecked();
    await box.uncheck();
    await page.reload();
    await page.getByRole("button", { name: "What needs fixing?" }).click();
    await expect(page.getByRole("checkbox", { name: /Add my rough area/ })).not.toBeChecked();
    await page.locator("textarea").fill("The drain on our street is blocked.");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("heading", { name: /Your voice was/ })).toBeVisible();
    expect(await locates()).toBe(0);

    await page.goto("/c/hills");
    await page.getByRole("button", { name: "What needs fixing?" }).click();
    await expect(page.getByRole("checkbox", { name: /Add my rough area/ })).not.toBeChecked();
    await page.getByRole("checkbox", { name: /Add my rough area/ }).check();
    await page.locator("textarea").fill("Still blocked today.");
    expect(await locates()).toBe(0);
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("heading", { name: /Your voice was/ })).toBeVisible();
    expect(await locates()).toBe(1);
    await page.reload();
    await page.getByRole("button", { name: "What needs fixing?" }).click();
    await expect(page.getByRole("checkbox", { name: /Add my rough area/ })).toBeChecked();
  });

  test("worth keeping and the shared guide: stored, read back after a reload", async ({ browser, baseURL }) => {
    await clearMentorLinks();
    const context = await browser.newContext({ baseURL, viewport: { width: 375, height: 812 } });
    try {
      await linkMentor(context.request);
      const asked = await steward.post("/api/steward/questions", { data: { seedId: SEED, body: `How do we keep the crew coming back? ${Date.now()}`, includeVoices: false } });
      expect(asked.ok(), `ask: ${asked.status()}`).toBeTruthy();
      const { id } = (await asked.json()) as { id: string };
      const mentor = await context.newPage();
      await mentor.goto(`/mentor/questions/${id}`);
      await mentor.getByLabel("Your answer").fill("Write down each visit with the date, and read the list back at the ward meeting.");
      await mentor.getByRole("button", { name: "Send answer" }).click();
      await mentor.getByLabel("Worth keeping").click();
      await expect(mentor.getByLabel("Worth keeping")).toBeChecked();
      await mentor.reload();
      await expect(mentor.getByLabel("Worth keeping")).toBeChecked();

      await mentor.getByRole("button", { name: "Add to the shared guide" }).click();
      /* The title starts empty, and a title that quotes the question is refused by the server. */
      await expect(mentor.getByLabel("Short title")).toHaveValue("");
      await mentor.getByLabel("Short title").fill("How do we keep the crew");
      await mentor.getByRole("button", { name: "Add to the shared guide" }).click();
      await expect(mentor.getByText("Write the title in your own words.", { exact: false })).toBeVisible();
      await mentor.reload();
      await expect(mentor.getByText("In the shared guide.", { exact: false })).toHaveCount(0);

      await mentor.getByRole("button", { name: "Add to the shared guide" }).click();
      await mentor.getByLabel("Short title").fill("Keep a dated visit list");
      await mentor.getByRole("button", { name: "Add to the shared guide" }).click();
      await expect(mentor.getByText("In the shared guide.", { exact: false })).toBeVisible();
      await mentor.reload();
      await expect(mentor.getByText("In the shared guide.", { exact: false })).toBeVisible();
      await expect(mentor.getByLabel("Worth keeping")).toBeDisabled();

      /* A changed answer carries the edited mark, for the mentor and for the pastor. */
      await mentor.getByRole("button", { name: "Change" }).click();
      await mentor.getByLabel("Your answer").fill("Write down each visit with the date and the street.");
      await mentor.getByRole("button", { name: "Send answer" }).click();
      await mentor.reload();
      await expect(mentor.getByText(/^Your answer · .* · edited$/)).toBeVisible();
    } finally {
      await context.close();
      await clearMentorLinks();
    }
  });
});

test.describe("focus and view after each state change, 360x640 at 150% text", () => {
  test.use({ viewport: { width: 360, height: 640 } });

  async function bigText(page: Page) {
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        document.documentElement.style.fontSize = "150%";
      });
    });
  }

  async function arrived(page: Page, heading: Locator) {
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
    const box = await heading.boundingBox();
    expect(box && box.y >= 0 && box.y < 640, `heading at ${box?.y}`).toBeTruthy();
  }

  test("neighbour: form opened, receipt shown, hand lent", async ({ page }) => {
    await bigText(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/c/hills");
    await page.getByRole("button", { name: "What needs fixing?" }).click();
    await arrived(page, page.getByRole("heading", { name: "What needs fixing?" }));
    await page.getByRole("checkbox", { name: /Add my rough area/ }).uncheck();
    await page.locator("textarea").fill("Sewage is in the lane behind the shops again.");
    await page.getByRole("textbox", { name: /^Where\?/ }).fill("Budiriro");
    await page.getByRole("button", { name: "Send" }).click();
    await arrived(page, page.getByRole("heading", { name: /Your voice was/ }));

    await page.goto(`/c/hills/seed/${SEED}`);
    await page.getByRole("button", { name: "Lend a hand" }).click();
    await arrived(page, page.getByRole("heading", { name: "How to help" }));
    await page.getByRole("textbox", { name: /^Nickname/ }).fill("Rudo");
    await page.getByRole("button", { name: "Confirm" }).click();
    await expect(page.getByText(/You're one of \d+ hands\./)).toBeVisible();
    await arrived(page, page.getByRole("heading", { name: "How to help" }));
  });

  test("pastor: step saved", async ({ page }) => {
    await bigText(page);
    await pastor(page);
    await page.goto(`/pastor/seed/${SEED}/happened`);
    await page.getByRole("button", { name: "Worked" }).click();
    await page.getByRole("button", { name: "Skip" }).click();
    await arrived(page, page.getByRole("heading", { name: "This step worked." }));
  });
});

/*
 * Round 3 guards. Root cause F: after every cause operation on Listening, focus is on the changed row
 * or the status line (never the body) and that element is in view, at 375 and at 1440. Every op the
 * card has is driven: confirm, undo, reject, undo, look, take out and its undo.
 */
for (const viewport of [
  { name: "375", width: 375, height: 812 },
  { name: "1440", width: 1440, height: 900 },
]) {
  test.describe(`cause card focus after each op, ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    async function focusedInView(page: Page, what: string) {
      await expect.poll(() => page.evaluate(() => document.activeElement?.tagName ?? "BODY"), { message: `${what}: focus` }).not.toBe("BODY");
      const box = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement | null;
        const rect = element?.getBoundingClientRect();
        return rect ? { top: rect.top, bottom: rect.bottom, height: window.innerHeight } : null;
      });
      expect(box, `${what}: no focused element`).not.toBeNull();
      expect(box!.top < box!.height && box!.bottom > 0, `${what}: focused element at ${box!.top}..${box!.bottom} of ${box!.height}`).toBeTruthy();
    }

    test("confirm, undo, reject, undo, look, take out, undo", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await pastor(page);
      await page.goto("/pastor/voices");
      const card = page.locator("section[aria-labelledby=causes-title]");
      const row = card.locator("li[data-cause]", { has: page.getByText("Refuse not collected in Waterfalls", { exact: true }) });
      await expect(row).toBeVisible();

      await row.getByRole("button", { name: "Yes, likely one cause" }).click();
      await focusedInView(page, "confirm");
      await expect(card.getByRole("status").filter({ hasText: "Confirmed: Refuse not collected in Waterfalls." })).toBeVisible();
      await expect(page.locator(":focus")).toContainText("Refuse not collected in Waterfalls");

      await card.getByRole("button", { name: "Undo" }).click();
      await focusedInView(page, "undo confirm");
      await expect(card.getByRole("status").filter({ hasText: "is a possible cause again" })).toBeVisible();

      const again = card.locator("li[data-cause]", { has: page.getByText("Refuse not collected in Waterfalls", { exact: true }) });
      await again.getByRole("button", { name: "No, not one cause" }).click();
      await focusedInView(page, "reject");
      await expect(page.locator(":focus")).toContainText("Set aside: Refuse not collected in Waterfalls");

      await card.getByRole("button", { name: "Undo" }).click();
      await focusedInView(page, "undo reject");
      await expect(card.locator("li[data-cause]", { has: page.getByText("Refuse not collected in Waterfalls", { exact: true }) })).toBeVisible();

      /* The look button's name says the place and the count apart (round 3, L1). */
      const look = card.getByRole("button", { name: /^Look for a shared cause in Budiriro, \d+ reports?$/ });
      await look.click();
      await focusedInView(page, "look");
      await expect(card.getByRole("status").filter({ hasText: /^Budiriro: (Found a possible shared cause: |Already listed: |No clear physical cause found\.)/ })).toBeVisible();

      const takeOut = page.getByRole("button", { name: "Take out" }).first();
      await takeOut.scrollIntoViewIfNeeded();
      await takeOut.click();
      await focusedInView(page, "take out");
      await expect(page.locator(":focus")).toContainText("Taken out of");
      await page.locator(":focus").getByRole("button", { name: "Undo" }).click();
      await focusedInView(page, "undo take out");
    });
  });
}

test.describe("round 3: one gate, one seed, one demo per visitor", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("an accusing cause cannot be saved, and a plant cannot publish one", async ({ page }) => {
    const create = await steward.post("/api/cause", { data: { churchId: "hills", op: "create", name: "Council officials stole the pump money", place: "Kuwadzana 2" } });
    expect(create.status()).toBe(400);
    expect(((await create.json()) as { code: string }).code).toBe("causeBlame");
    /* A numbered suburb is a place. */
    const fair = await steward.post("/api/cause", { data: { churchId: "hills", op: "create", name: "Pump house silent in Kuwadzana", place: "Kuwadzana 2", topicId: "water" } });
    expect(fair.ok(), `numbered suburb: ${fair.status()}`).toBeTruthy();
    const plant = await steward.post("/api/seed", { data: { churchId: "hills", op: "plant", topicId: "water", name: "ZANU-PF councillor neglect", winLine: "Taps run" } });
    expect(plant.status()).toBe(400);
    const view = await (await page.request.get("/api/church/hills?view=neighbour")).text();
    expect(view).not.toMatch(/stole|ZANU|neglect/i);

    /* Through the form: the refusal is said in words, nothing is planted. */
    await pastor(page);
    await page.goto("/pastor/voices");
    await page.getByRole("button", { name: "Name a cause yourself" }).click();
    await page.getByLabel("What is broken").fill("Vandals broke the pump in Mabvuku");
    await page.getByLabel("Suburb").fill("Mabvuku");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.locator("section[aria-labelledby=causes-title]").getByRole("alert")).toContainText("Name the broken thing and where it is");
  });

  test("confirming a cause whose place already has the work offers Open, never Start", async ({ page }) => {
    await pastor(page);
    await page.goto("/pastor/voices");
    const card = page.locator("section[aria-labelledby=causes-title]");
    const row = card.locator("li[data-cause]", { has: page.getByText("Sewer blocked in Budiriro", { exact: true }) });
    await row.getByRole("button", { name: "Yes, likely one cause" }).click();
    const confirmed = card.locator("li[data-cause]", { has: page.getByText("Sewer blocked in Budiriro", { exact: true }) });
    await expect(confirmed.getByRole("link", { name: `Open the work → ${SEED_NAME}` })).toBeVisible();
    await expect(confirmed.getByRole("link", { name: "Start the work" })).toHaveCount(0);
    /* The same count before and after confirm, in one labelled window. */
    await expect(confirmed.getByText(/^\d+ in the last 30 days/)).toBeVisible();
    /* A hand-typed plant link for it opens the work instead of a second seed. */
    const causeId = await confirmed.getAttribute("data-cause");
    await page.goto(`/pastor/plant?cause=${causeId}`);
    await expect(page.getByText(`This work is already growing as “${SEED_NAME}”.`, { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: `Open the work → ${SEED_NAME}` })).toBeVisible();
  });

  test("three sends from one phone add no one to 'you and N others'", async ({ page }) => {
    const send = async (text: string) => {
      await page.goto("/c/hills");
      await page.getByRole("button", { name: "What needs fixing?" }).click();
      await page.getByRole("checkbox", { name: /Add my rough area/ }).uncheck();
      await page.locator("textarea").fill(text);
      await page.getByRole("textbox", { name: /^Where\?/ }).fill("Budiriro");
      await page.getByRole("button", { name: "Send" }).click();
      const line = page.getByText(/^You and \d+ others? raised this\.$|^You are the first to raise this here\.$/);
      await expect(line).toBeVisible();
      return line.innerText();
    };
    const first = await send("The sewer is overflowing in the lane again.");
    expect(await send("Sewage in the lane again this morning.")).toBe(first);
    expect(await send("Still sewage in our lane tonight.")).toBe(first);
  });

  /*
   * Round 3, L11: the cause card made Listening heavier on a 400 kbps phone. Its own weight (the route's
   * script and the church data it reads, compressed bytes as sent) has a budget; shared framework chunks
   * are cached across pages and not counted. Measured at about 21 KB when this was written.
   */
  test("Listening stays within its byte budget", async ({ page }) => {
    const LISTENING_BUDGET = 28 * 1024;
    await pastor(page);
    await page.goto("/pastor/voices");
    await page.getByRole("heading", { name: "What may lie behind the reports" }).waitFor();
    const own = await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .map((entry) => entry as PerformanceResourceTiming)
        .filter((entry) => /\/app\/pastor\/voices\/page-|\/api\/church\/hills/.test(entry.name))
        .reduce((sum, entry) => sum + entry.encodedBodySize, 0),
    );
    expect(own, `Listening's own bytes: ${own}`).toBeGreaterThan(0);
    expect(own, `Listening's own bytes: ${own}`).toBeLessThanOrEqual(LISTENING_BUDGET);
  });

  test("a seed planted in the shared demo is not on another visitor's /c/hills", async ({ page, browser, baseURL }) => {
    const name = `Visitor test seed ${Date.now().toString(36)}`;
    const planted = await steward.post("/api/seed", { data: { churchId: "hills", op: "plant", topicId: "roads", name, winLine: "The road is passable" } });
    expect(planted.ok(), `plant: ${planted.status()}`).toBeTruthy();
    /* The demo pastor session sees it, labelled. */
    await pastor(page);
    const own = await (await page.request.get("/api/church/hills?view=neighbour")).text();
    expect(own).toContain(name);
    const visitor = await browser.newContext({ baseURL });
    try {
      const other = await visitor.newPage();
      await other.goto("/c/hills");
      await expect(other.getByRole("button", { name: "What needs fixing?" })).toBeVisible();
      await expect(other.getByText(name)).toHaveCount(0);
      expect(await (await visitor.request.get("/api/church/hills?view=neighbour")).text()).not.toContain(name);
    } finally {
      await visitor.close();
    }
  });
});

async function clearMentorLinks() {
  const { links } = (await (await steward.get("/api/steward/mentors")).json()) as { links: { id: string }[] };
  for (const link of links) await steward.post("/api/steward/mentors", { data: { op: "remove", linkId: link.id } });
}

async function linkMentor(mentor: APIRequestContext) {
  const invite = (await (await steward.post("/api/steward/mentors", { data: { op: "invite" } })).json()) as { code: string };
  const login = await mentor.post("/api/mentor/login", { data: { mentorId: MENTOR_ID, passphrase: mentorPassphrase() } });
  expect(login.ok(), `mentor login: ${login.status()}`).toBeTruthy();
  const link = await mentor.post("/api/mentor/link", { data: { code: invite.code } });
  expect(link.ok(), `mentor link: ${link.status()}`).toBeTruthy();
}
