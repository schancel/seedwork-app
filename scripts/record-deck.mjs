/**
 * Records real pitch-deck clips from the Worker preview.
 * Run after `npx opennextjs-cloudflare build && npx opennextjs-cloudflare preview --port 4173 --ip 127.0.0.1`,
 * with SEEDWORK_DEMO_PASSPHRASE set to the server's DEMO_STEWARD_PASSPHRASE.
 */
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.DECK_BASE || "http://127.0.0.1:4173";
const ROOT = path.resolve("deck-assets");
const CLIPS = path.join(ROOT, "clips");
const STILLS = path.join(ROOT, "stills");
const RAW = "/tmp/deck-raw";

const PHONE_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.135 Mobile Safari/537.36";

const phone = {
  viewport: { width: 412, height: 915 },
  deviceScaleFactor: 2.625,
  userAgent: PHONE_UA,
  isMobile: true,
  hasTouch: true,
  videoSize: { width: 412, height: 915 },
};

const desk = {
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  videoSize: { width: 1440, height: 900 },
};

fs.mkdirSync(CLIPS, { recursive: true });
fs.mkdirSync(STILLS, { recursive: true });
fs.mkdirSync(RAW, { recursive: true });

const PASSPHRASE = process.env.SEEDWORK_DEMO_PASSPHRASE?.trim();
if (!PASSPHRASE) {
  console.error("SEEDWORK_DEMO_PASSPHRASE is not set. Set it to the DEMO_STEWARD_PASSPHRASE the server was seeded with.");
  process.exit(1);
}

const browser = await chromium.launch({ headless: true });

/** Sign in once through the /pastor form; every clip's context reuses the session. */
async function stewardState() {
  const context = await browser.newContext({ baseURL: BASE });
  const page = await context.newPage();
  await page.goto("/pastor");
  await page.getByRole("heading", { name: "Steward sign in." }).waitFor();
  await page.getByLabel("Church code").fill("hills");
  await page.getByLabel("Passphrase").fill(PASSPHRASE);
  await page.getByRole("button", { name: "Sign in" }).click();
  const signedIn = page.getByRole("link", { name: "Settings" }).waitFor({ timeout: 30_000 }).then(() => true);
  const refused = page.locator("form [role=alert]").waitFor({ timeout: 30_000 }).then(() => false);
  if (!(await Promise.race([signedIn, refused]))) {
    await context.close();
    throw new Error("Steward sign-in failed: check SEEDWORK_DEMO_PASSPHRASE");
  }
  const state = await context.storageState();
  await context.close();
  return state;
}

const STEWARD = await stewardState();

function pause(page, ms) {
  return page.waitForTimeout(ms);
}

async function glide(page, y, ms) {
  await page.evaluate(
    ({ y, ms }) =>
      new Promise((resolve) => {
        const start = window.scrollY;
        const t0 = performance.now();
        function frame(now) {
          const p = Math.min(1, (now - t0) / ms);
          const ease = p < 0.5 ? 2 * p * p : 1 - ((-2 * p + 2) ** 2) / 2;
          window.scrollTo(0, start + (y - start) * ease);
          if (p < 1) requestAnimationFrame(frame);
          else resolve();
        }
        requestAnimationFrame(frame);
      }),
    { y, ms },
  );
}

async function record(name, options, run) {
  const dir = path.join(RAW, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const context = await browser.newContext({
    ...options,
    baseURL: BASE,
    recordVideo: { dir, size: options.videoSize },
    reducedMotion: "no-preference",
    storageState: STEWARD,
  });
  const reset = await context.request.post(`${BASE}/api/church/hills`, { data: { reset: true } });
  if (!reset.ok()) throw new Error(`${name}: demo reset failed (${reset.status()})`);
  const page = await context.newPage();
  const started = Date.now();
  try {
    await run(page, async (still) => {
      await page.screenshot({ path: path.join(STILLS, still), fullPage: false });
    });
    const elapsed = Date.now() - started;
    if (elapsed < 5200) await pause(page, 5200 - elapsed);
    if (elapsed > 10000) console.warn(`${name} ran ${elapsed}ms`);
    else console.log(`${name} ${elapsed}ms`);
  } catch (error) {
    await page.screenshot({ path: path.join(RAW, `${name}-fail.png`), fullPage: true }).catch(() => {});
    throw new Error(`${name}: ${error.message}`);
  }
  const video = page.video();
  await context.close();
  const webm = await video.path();
  const mp4 = path.join(CLIPS, `${name}.mp4`);
  const gif = path.join(CLIPS, `${name}.gif`);
  const duration = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", webm], { encoding: "utf8" }).trim());
  const fadeOut = Math.max(0.2, duration - 0.4);
  const desktop = name.includes("desktop");
  const gifScale = desktop ? "scale=1280:-2:flags=lanczos" : "scale=-2:800:flags=lanczos";
  const mp4Scale = desktop ? "scale=1440:900:flags=lanczos" : "scale=1080:2398:flags=lanczos";
  execFileSync("ffmpeg", [
    "-y", "-i", webm,
    "-vf", `fade=t=in:st=0:d=0.25,fade=t=out:st=${fadeOut.toFixed(3)}:d=0.35,${mp4Scale},format=yuv420p`,
    "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-an", "-movflags", "+faststart",
    mp4,
  ], { stdio: "inherit" });
  execFileSync("ffmpeg", [
    "-y", "-i", mp4,
    "-vf", `fps=15,${gifScale},split[s0][s1];[s0]palettegen=stats_mode=diff:max_colors=80[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3`,
    "-loop", "0",
    gif,
  ], { stdio: "inherit" });
  const gifMb = fs.statSync(gif).size / 1024 / 1024;
  if (gifMb > 8) {
    execFileSync("ffmpeg", [
      "-y", "-i", mp4,
      "-vf", `fps=12,${gifScale},split[s0][s1];[s0]palettegen=stats_mode=diff:max_colors=48[p];[s1][p]paletteuse=dither=bayer:bayer_scale=4`,
      "-loop", "0",
      gif,
    ], { stdio: "inherit" });
  }
}

await record("voice", phone, async (page, still) => {
  await page.goto("/c/hills");
  await page.getByRole("button", { name: "What needs fixing?" }).waitFor();
  await pause(page, 1100);
  await page.getByRole("button", { name: "What needs fixing?" }).click();
  await page.getByRole("heading", { name: "What needs fixing?" }).waitFor();
  await pause(page, 500);
  await page.getByRole("button", { name: "Write" }).click();
  await pause(page, 250);
  await page.locator("textarea").pressSequentially("Sewage is in the lane again.", { delay: 38 });
  await pause(page, 400);
  await page.getByRole("button", { name: "Send" }).click();
  await page.getByText(/You and \d+ others raised this/).waitFor();
  await pause(page, 700);
  await still("voice.png");
  await pause(page, 1800);
});

await record("brain-phone", phone, async (page, still) => {
  await page.goto("/pastor/brain");
  await page.getByRole("heading", { name: "What Hills is carrying" }).waitFor();
  await pause(page, 2400);
  await still("brain-phone.png");
  await pause(page, 4200);
});

await record("brain-desktop", desk, async (page, still) => {
  await page.goto("/pastor/brain");
  await page.getByRole("heading", { name: "What Hills is carrying" }).waitFor();
  await pause(page, 2600);
  await still("brain-desktop.png");
  await pause(page, 4000);
});

await record("plant", phone, async (page, still) => {
  await page.goto("/pastor/voices");
  await page.getByRole("heading", { name: "Listening" }).waitFor();
  await pause(page, 800);
  const plant = page.getByRole("link", { name: "Plant", exact: true }).first();
  await glide(page, 420, 700);
  await plant.click();
  await page.getByText("Name it in your words").waitFor();
  await pause(page, 600);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("heading", { name: "Set the harvest goal" }).waitFor();
  await page.getByText(/Similar:/).first().waitFor();
  await pause(page, 1400);
  await page.getByText(/Similar:/).first().click();
  await pause(page, 450);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Gather helpers" }).click();
  await pause(page, 350);
  await page.getByRole("button", { name: "Plant" }).click();
  await page.getByRole("heading", { name: "Planted." }).waitFor();
  await pause(page, 400);
  await still("plant.png");
  await pause(page, 1800);
});

await record("jump-in", phone, async (page, still) => {
  await page.request.post("/api/seed", { data: { churchId: "hills", op: "approve", seedId: "hcc-2026-38-refuse" } });
  await page.goto("/c/hills/seed/hcc-2026-38-refuse");
  await page.getByRole("list", { name: "Milestones" }).waitFor();
  await pause(page, 1200);
  await glide(page, 280, 700);
  await page.getByRole("button", { name: "I'm in" }).first().click();
  await pause(page, 350);
  await page.getByPlaceholder("Nickname").pressSequentially("Rudo", { delay: 70 });
  await pause(page, 250);
  await page.getByRole("button", { name: "Confirm" }).click();
  await page.getByText("2 signed up").waitFor();
  await pause(page, 900);
  await page.reload();
  await page.getByText("2 signed up").first().waitFor();
  await pause(page, 400);
  await still("jump-in.png");
  await pause(page, 1400);
});

await record("grow", phone, async (page, still) => {
  await page.goto("/pastor/seed/hcc-2026-40-electricity");
  await page.getByRole("button", { name: "Approve" }).waitFor();
  await pause(page, 1000);
  await page.getByRole("button", { name: "Approve" }).click();
  await page.getByRole("link", { name: "What happened?" }).waitFor();
  await pause(page, 600);
  await page.getByRole("link", { name: "What happened?" }).click();
  await page.getByRole("button", { name: "Worked" }).click();
  await pause(page, 250);
  await page.getByLabel("Add a note (optional)").fill("A crew was named for Friday.");
  await pause(page, 350);
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByText("The plant grew.").waitFor();
  await pause(page, 500);
  await still("grow.png");
  await pause(page, 1400);
  await page.getByRole("link", { name: "Choose the next step" }).click();
  const strip = page.getByText(/Neighbours did \d+ tasks/);
  await strip.waitFor();
  await strip.scrollIntoViewIfNeeded();
  await pause(page, 1600);
});

await record("garden", phone, async (page, still) => {
  await page.goto("/c/hills");
  await page.getByRole("button", { name: "What needs fixing?" }).waitFor();
  await pause(page, 900);
  const room = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  if (room > 40) await glide(page, Math.min(room, 420), 1400);
  await pause(page, 300);
  await page.goto("/c/hills?returning=1");
  await page.getByText("Since you spoke").waitFor();
  await pause(page, 400);
  await still("garden.png");
  await pause(page, 1800);
});

await record("harvest", phone, async (page, still) => {
  await page.goto("/pastor/seed/hcc-2026-35-sewage/harvest");
  await page.getByRole("heading", { name: "Did they deliver?" }).waitFor();
  await pause(page, 1400);
  await still("harvest.png");
  const room = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  if (room > 40) {
    await glide(page, Math.min(room, 700), 1800);
    await pause(page, 900);
    await glide(page, 0, 1400);
  } else {
    await pause(page, 2800);
  }
});

await browser.close();
console.log("done");
