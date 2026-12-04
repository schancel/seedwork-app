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
