import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { causeCounts, HEALTH_REVIEWED, healthRisk, LOOK_MESSAGES, LOOK_OUTCOMES, pareto, placeCluster } from "@/lib/cause-core";
import { loadCauseTypes } from "@/lib/causes";
import { goalClause } from "@/lib/format";
import { namesAll, tokenMatch } from "@/lib/tokens";
import { CAUSE_OPS } from "@/lib/cause-ops";
import { lookOutcome } from "@/lib/cause-reason";
import type { Church, Seed, Voice } from "@/lib/domain";
import { DICTIONARIES } from "@/lib/i18n";
import { en } from "@/lib/i18n/messages/en";
import { buildDemoChurch } from "@/lib/import-history";
import { mentorTotals } from "@/lib/mentor";
import { isHeardMilestone, progressLine } from "@/lib/milestones";
import { neighbourView } from "@/lib/neighbour";
import { OpError } from "@/lib/op-error";
import { SEED_OPS } from "@/lib/seed-ops";
import { attachByCause, attachSeed, causeWork, harvestVoice, namesPlace, receiptFields, seedPlace, visibleTo } from "@/lib/voice-receipt";

const NOW = Date.UTC(2026, 11, 4, 12);
const DAY = 86400000;

function demo(): Church {
  return buildDemoChurch(NOW);
}

function budiriroSewer(church: Church) {
  const cause = church.causes!.find((item) => item.name === "Sewer blocked in Budiriro")!;
  expect(cause, "the demo proposes a Budiriro sewer cause").toBeDefined();
  return cause;
}

function refusal(run: () => unknown): string | null {
  try {
    run();
    return null;
  } catch (error) {
    if (error instanceof OpError) return error.key ?? error.code;
    throw error;
  }
}

/* ------------------------------------------------------------------ C */

describe("C: one answer to 'which seed is this?' (seedFor), on every path", () => {
  it("confirming a cause whose place and problem already have a growing seed yields Open, never Start or a second seed", () => {
    const church = demo();
    const cause = budiriroSewer(church);
    CAUSE_OPS.confirm(church, { causeId: cause.id }, NOW);
    const work = causeWork(church, cause, NOW);
    expect(work?.id).toBe("hcc-2026-35-sewage");
    /* Start the work (the plant op) refuses; the seed count does not move. */
    const seeds = church.seeds.length;
    expect(refusal(() => SEED_OPS.plant(church, { churchId: "hills", op: "plant", causeId: cause.id }))).toBe("seedExists");
    expect(church.seeds.length).toBe(seeds);
  });

  it("a neighbour's voice reaches the same seed by topic and by the cause (attachSeed, attachByCause)", () => {
    const church = demo();
    const cause = budiriroSewer(church);
    CAUSE_OPS.confirm(church, { causeId: cause.id }, NOW);
    const said = "Sewer blocked again in Budiriro 5";
    expect(attachSeed(church, "sewage", true, said, NOW)?.id).toBe("hcc-2026-35-sewage");
    /* Through the cause, even when the topic is not sure. */
    expect(attachSeed(church, "refuse", false, said, NOW, cause.id)?.id).toBe("hcc-2026-35-sewage");
    expect(attachByCause(church, cause.id, said, NOW)?.id).toBe("hcc-2026-35-sewage");
  });

  it("no screen finds a cause's work on its own: only lib/voice-receipt looks a seed up by causeId", () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        return statSync(path).isDirectory() ? walk(path) : /\.tsx?$/.test(name) ? [path] : [];
      });
    const files = ["app", "components", "lib"].flatMap(walk);
    const offenders = files.filter((path) => path !== "lib/voice-receipt.ts" && path !== "lib/cause-ops.ts" && /seeds?\.(find|filter)\(\(\w+\) => \w+\.causeId ===/.test(readFileSync(path, "utf8")));
    expect(offenders).toEqual([]);
  });
});

describe("C: one count per cause (causeCounts), one window", () => {
  it("a row shows the same count proposed and confirmed; the headline and the mentor line agree", () => {
    const church = demo();
    const cause = budiriroSewer(church);
    const before = pareto(church, NOW).proposed.find((row) => row.cause.id === cause.id)!;
    expect(before.count).toBe(causeCounts(church, cause, NOW).count);
    CAUSE_OPS.confirm(church, { causeId: cause.id }, NOW);
    const view = pareto(church, NOW);
    const after = view.confirmed.find((row) => row.cause.id === cause.id)!;
    expect(after.count).toBe(before.count);
    expect(view.likely).toBe(1);
    expect(mentorTotals(church, NOW).confirmedCauses).toBe(view.likely);
    expect(mentorTotals(church, NOW).explainedShare30).toBe(view.share);
  });

  it("a confirmed cause with no report in the last 30 days is listed but not counted as likely", () => {
    const church = demo();
    const old = church.causes!.find((item) => item.name === "Refuse not collected in Hatfield")!;
    expect(causeCounts(church, old, NOW).count).toBe(0);
    CAUSE_OPS.confirm(church, { causeId: old.id }, NOW);
    const view = pareto(church, NOW);
    expect(view.confirmed.map((row) => row.cause.id)).toContain(old.id);
    expect(view.likely).toBe(0);
    expect(mentorTotals(church, NOW).confirmedCauses).toBe(0);
  });

  it("three sends from one phone add 0 to 'you and N others'; another phone adds 1", () => {
    const church = demo();
    const seed = church.seeds.find((item) => item.id === "hcc-2026-35-sewage")!;
    const send = (sender: string, i: number) => {
      const voice: Voice = { id: `p-${sender}-${i}`, text: `The sewer is blocked again ${i}`, topicId: "sewage", where: "Budiriro", seedId: seed.id, sender, createdAt: NOW + i };
      church.voices.unshift(voice);
      return receiptFields(church, "sewage", seed.id, undefined, sender);
    };
    const first = send("phone-a", 1);
    expect(send("phone-a", 2).others).toBe(first.others);
    expect(send("phone-a", 3).others).toBe(first.others);
    expect(send("phone-b", 4).others).toBe((first.others as number) + 1);
  });
});

/* ------------------------------------------------------------------ B */

function heardInvariant(church: Church, label: string) {
  for (const seed of church.seeds) {
    const voices = church.voices.filter((voice) => voice.seedId === seed.id).length;
    for (const milestone of seed.milestones) {
      if (isHeardMilestone(milestone) && milestone.status === "done") expect(voices, `${label}: ${seed.id} "${milestone.title}" done with no voice`).toBeGreaterThan(0);
    }
  }
}

describe("B: status read from the record", () => {
  it("'Neighbours tell the pastor' is done only on seeds with a voice: the demo", () => {
    const church = demo();
    heardInvariant(church, "demo");
    const view = neighbourView(church, NOW);
    for (const seed of view.seeds) {
      if (seed.voices > 0) continue;
      expect(JSON.stringify(seed), seed.id).not.toMatch(/First voices heard/);
    }
  });

  it("…freshly planted seeds, with and without voices, and after a first voice joins", () => {
    const church = demo();
    /* No voice names this place: the heard milestones wait. */
    SEED_OPS.plant(church, { churchId: "hills", op: "plant", topicId: "roads", name: "Potholes on the school road" });
    const quiet = church.seeds[0];
    heardInvariant(church, "planted, no voices");
    expect(quiet.milestones.some((item) => isHeardMilestone(item) && item.status === "done")).toBe(false);
    expect(quiet.milestones.filter((item) => item.status === "proposed")).toHaveLength(1);
    /* From a cause with voices: they join, and the heard milestones are done. */
    const cause = church.causes!.find((item) => item.name === "Refuse not collected in Waterfalls")!;
    CAUSE_OPS.confirm(church, { causeId: cause.id }, NOW);
    SEED_OPS.plant(church, { churchId: "hills", op: "plant", causeId: cause.id });
    const heard = church.seeds[0];
    expect(church.voices.some((voice) => voice.seedId === heard.id)).toBe(true);
    expect(heard.milestones.filter((item) => isHeardMilestone(item)).every((item) => item.status === "done")).toBe(true);
    heardInvariant(church, "planted from a cause");
  });

  it("every 'Look for a shared cause' outcome has its own message, in every language", () => {
    expect([...LOOK_OUTCOMES].sort()).toEqual(Object.keys(LOOK_MESSAGES).sort());
    expect(new Set(Object.values(LOOK_MESSAGES)).size).toBe(LOOK_OUTCOMES.length);
    for (const key of Object.values(LOOK_MESSAGES)) {
      expect(Object.hasOwn(en, key), key).toBe(true);
      for (const code of ["sn", "nd"] as const) expect(DICTIONARIES[code]?.[key as keyof typeof en], `${code} ${key}`).toBeTruthy();
    }
    expect(lookOutcome("proposed")).toBe("new");
    expect(lookOutcome("existing")).toBe("existing");
    expect(lookOutcome("rejected")).toBe("none");
    expect(lookOutcome(null)).toBe("none");
  });

  it("the milestone count is the same before and after harvest drops the proposal", () => {
    const church = demo();
    const seed = church.seeds.find((item) => item.milestones.some((m) => m.status === "proposed") && item.stage !== "harvest")!;
    const before = progressLine(seed).match(/(\d+) of (\d+)/)!;
    SEED_OPS.harvest(church, { churchId: "hills", op: "harvest", seedId: seed.id, story: "The road was repaired." });
    const after = progressLine(seed).match(/(\d+) of (\d+)/)!;
    expect(after[2]).toBe(before[2]);
  });
});

/* ------------------------------------------------------------------ D */

describe("D: the demo replays the live rules", () => {
  it("for each growing seed with a place, every voice the live plant would adopt is in it (place counts equal seed counts)", () => {
    const church = demo();
    for (const seed of church.seeds.filter((item: Seed) => item.stage !== "harvest" && !item.closed)) {
      const place = seedPlace(seed);
      if (!place) continue;
      const left = church.voices.filter((voice) => !voice.seedId && voice.topicId === seed.topicId && namesPlace(`${voice.text} ${voice.where ?? ""}`, place));
      expect(left.map((voice) => voice.id), `${seed.id} (${place})`).toEqual([]);
    }
  });

  it("the place cluster a look reads and the open seed agree on the last 30 days of reports", () => {
    const church = demo();
    const seed = church.seeds.find((item) => item.id === "hcc-2026-35-sewage")!;
    const recentOnTopic = placeCluster(church, "Budiriro", NOW).filter((voice) => voice.topicId === "sewage");
    for (const voice of recentOnTopic) expect(voice.seedId, voice.id).toBe(seed.id);
  });

  it("a seed planted in the shared demo by a visitor is kept out of the neighbour view", () => {
    const church = demo();
    SEED_OPS.plant(church, { churchId: "hills", op: "plant", topicId: "roads", name: "A visitor's test seed" });
    church.seeds[0].visitorPlant = true;
    expect(neighbourView(church, NOW).seeds.map((seed) => seed.name)).not.toContain("A visitor's test seed");
    expect(neighbourView(church, NOW, { visitorPlants: true }).seeds.map((seed) => seed.name)).toContain("A visitor's test seed");
  });

  it("no voice attaches to a visitor's seed unless the sender is in the demo pastor session (visibleTo, used by the voice route)", () => {
    const church = demo();
    const seed = church.seeds.find((item) => item.id === "hcc-2026-39-roads")!;
    seed.visitorPlant = true;
    const said = "The road to the clinic is washed out in Kuwadzana";
    expect(attachSeed(visibleTo(church, true), "roads", true, said, NOW)?.id).toBe(seed.id);
    expect(attachSeed(visibleTo(church, false), "roads", true, said, NOW)).toBeUndefined();
    expect(readFileSync("app/api/voice/route.ts", "utf8")).toMatch(/attachSeed\(visibleTo\(fresh, steward\)/);
    expect(readFileSync("app/api/church/[id]/route.ts", "utf8")).toMatch(/visitorPlants: steward/);
  });

  void DAY;
});

/* ------------------------------------------------------------------ E */

function sources(): string[] {
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path) : /\.tsx?$/.test(name) && !path.includes("i18n/messages") ? [path] : [];
    });
  return ["app", "components", "lib"].flatMap(walk);
}

describe("E: one-off copy and matching, each through one shared function", () => {
  it("every message that reads 'when {goal}' gets its goal through goalClause, at every call site", () => {
    const keys = Object.entries(en)
      .filter(([, text]) => /when:? \{goal\}/i.test(text))
      .map(([key]) => key);
    expect(keys.length).toBeGreaterThanOrEqual(4);
    let calls = 0;
    for (const path of sources()) {
      const lines = readFileSync(path, "utf8").split("\n");
      for (const line of lines) {
        for (const key of keys) {
          if (!line.includes(`"${key}", {`)) continue;
          calls += 1;
          expect(line, `${path}: ${key}`).toMatch(/goal: goalClause\(/);
        }
      }
    }
    expect(calls).toBeGreaterThanOrEqual(keys.length);
    expect(goalClause("The Glen View taps run clear")).toBe("the Glen View taps run clear");
    expect(goalClause("The Mabvuku feeder is repaired.")).toBe("the Mabvuku feeder is repaired");
    expect(goalClause("Glen View taps run clear")).toBe("Glen View taps run clear");
  });

  it("Health risk only on reviewed types: the catalogue flag and the tag agree", () => {
    for (const type of loadCauseTypes()) expect(type.healthRisk, type.id).toBe(HEALTH_REVIEWED.has(type.id));
    expect(healthRisk({ typeId: "feeder-off" })).toBe(false);
    expect(healthRisk({ typeId: "sewer-burst" })).toBe(true);
    expect(healthRisk({ typeId: null })).toBe(false);
  });

  it("search and sign-in names match by words", () => {
    expect(tokenMatch("Monavale wetland seed: the vlei edge stays free of plots", "wetland developers")).toBe(true);
    expect(tokenMatch("Budiriro sewer burst", "wetland developers")).toBe(false);
    expect(namesAll("Bishop S. Ndlovu", "Bishop Ndlovu")).toBe(true);
    expect(namesAll("Bishop S. Ndlovu", "bishop ndlovu")).toBe(true);
    expect(namesAll("Bishop S. Ndlovu", "Bishop Moyo")).toBe(false);
    expect(readFileSync("lib/auth.ts", "utf8")).toMatch(/namesAll\(row\.name, name\)/);
    expect(readFileSync("app/api/search/route.ts", "utf8")).not.toMatch(/\.includes\(q\)/);
  });

  it("harvest 'recent voices to check' are the seed's own or its place's, never another suburb's", () => {
    const church = demo();
    const hatfield = church.seeds.find((item) => item.id === "hcc-2026-38-refuse")!;
    const waterfalls = { topicId: "refuse", text: "A pile started on the corner.", where: "Waterfalls" };
    expect(harvestVoice(hatfield, waterfalls)).toBe(false);
    expect(harvestVoice(hatfield, { ...waterfalls, where: "Hatfield" })).toBe(true);
    expect(readFileSync("app/pastor/seed/[id]/harvest/page.tsx", "utf8")).toMatch(/harvestVoice\(seed, voice\)/);
  });
});
