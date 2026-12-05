import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { causeTopicDefault, placeTopic } from "@/lib/cause-core";
import { CAUSE_OPS, type CauseBody } from "@/lib/cause-ops";
import { applyReasoned, reasonCause } from "@/lib/cause-reason";
import type { Church, Voice } from "@/lib/domain";
import { buildDemoChurch, DEMO_SEED_VOICES } from "@/lib/import-history";
import { mentorTotals } from "@/lib/mentor";
import { neighbourView } from "@/lib/neighbour";
import { OpError } from "@/lib/op-error";
import { seedVoiceCount, voiceCount } from "@/lib/seed-facts";
import { SEED_OPS } from "@/lib/seed-ops";
import { guessTopic } from "@/lib/topics";
import { attachSeed, causeWork, harvestVoice, receiptFields } from "@/lib/voice-receipt";

const NOW = Date.UTC(2026, 11, 4, 12);
const demo = (): Church => buildDemoChurch(NOW);

/*
 * Round 4: each earlier fix added a correct shared function, but nothing forced new code onto it.
 * These guards read the source tree, so a new screen or route that goes around the shared function
 * fails here, not in the next round of simulated users.
 */

const ROOT = process.cwd();

function sources(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(join(ROOT, dir))) {
    const path = join(dir, name);
    if (statSync(join(ROOT, path)).isDirectory()) {
      if (["gen", "generated", "messages", "node_modules"].includes(name)) continue;
      out.push(...sources(path));
    } else if (/\.(ts|tsx)$/.test(name)) out.push(path);
  }
  return out;
}

const FILES = ["app", "components", "lib"].flatMap(sources).map((path) => ({ path: relative(ROOT, join(ROOT, path)), text: readFileSync(join(ROOT, path), "utf8") }));

function lines(match: (line: string, path: string) => boolean, skip: (path: string) => boolean): string[] {
  const hits: string[] = [];
  for (const file of FILES) {
    if (skip(file.path)) continue;
    file.text.split("\n").forEach((line, index) => {
      if (match(line, file.path)) hits.push(`${file.path}:${index + 1}: ${line.trim()}`);
    });
  }
  return hits;
}

describe("B: every voice count shown to anyone comes from lib/seed-facts", () => {
  /*
   * A count of a voice list: `<…>voices.length` or `<…>voices.filter(…).length`, or the length of a
   * function that returns voices. Truthiness and emptiness checks (`!voices.length`, `voices.length ?`,
   * `=== 0`) and the doc cap in lib/store are not counts anyone reads.
   */
  const COUNT = /(?<!!\s*[\w.]*)\bvoices(\.filter\(.*?\))?\.length\b(?!\s*(\?|&&|===\s*0|!==\s*0|>\s*0|<=\s*MAX_VOICES|=\s*MAX_VOICES))|\b(placeCluster|causeVoices|harvestVoices)\([^)]*\)\.length\b/;

  it("no `.length` of a voice list outside lib/seed-facts (only emptiness checks)", () => {
    const hits = lines((line) => COUNT.test(line) && !/^\s*(\*|\/\/|\/\*)/.test(line), (path) => path === "lib/seed-facts.ts");
    expect(hits, "count people with raisedBy / voiceCount / voicesBySeed / voicesByTopic (lib/seed-facts)").toEqual([]);
  });

  it("the count pattern catches the round-4 shapes and lets emptiness checks through", () => {
    for (const bad of ["{church.voices.length}", "church.voices.filter((voice) => voice.seedId === id).length", "count: placeCluster(church, at, now).length", "const n = group.voices.length;"]) expect(COUNT.test(bad), bad).toBe(true);
    for (const ok of ["if (!church.voices.length) return;", "{data.voices.length ? (", "church.voices.length === 0", "if (church.voices.length <= MAX_VOICES) return;", "church.voicesByTopic.length ?"]) expect(COUNT.test(ok), ok).toBe(false);
  });

  it("no hand-rolled per-topic or per-seed voice tally outside lib/seed-facts", () => {
    const hits = lines(
      (line) => /voice/i.test(line) && /(\?\? 0\) \+ 1|\+= 1|\+\+)/.test(line),
      (path) => path === "lib/seed-facts.ts",
    );
    /* Choosing a topic for a cause (not shown as a number) is the one allowed tally. */
    const allowed = hits.filter((hit) => !/lib\/voice-receipt\.ts:.*causeId === causeId|lib\/cause-reason\.ts:.*counts\.set\(voice\.topicId/.test(hit));
    expect(allowed).toEqual([]);
  });

  it("repeat sends from one phone change no count on any screen; a second phone adds one everywhere", () => {
    const church = demo();
    const seed = church.seeds.find((item) => item.id === "hcc-2026-35-sewage")!;
    const counts = () => {
      const view = neighbourView(church, NOW);
      return {
        seedPage: view.seeds.find((item) => item.id === seed.id)!.voices,
        garden: view.voiceTotal,
        gardenTopic: view.voicesByTopic.sewage ?? 0,
        pastorTopic: voiceCount(church, "sewage"),
        pastorSeed: seedVoiceCount(church.voices, seed.id),
        mentor: mentorTotals(church, NOW).voices90,
        receipt: receiptFields(church, "sewage", seed.id, undefined, "phone-a").neighbours ?? 0,
      };
    };
    const send = (sender: string, n: number): Voice => ({ id: `v-r4-${sender}-${n}`, text: "Sewer blocked again in Budiriro 5", topicId: "sewage", seedId: seed.id, sender, createdAt: NOW - 1000 + n });
    church.voices.unshift(send("phone-a", 1));
    const first = counts();
    church.voices.unshift(send("phone-a", 2), send("phone-a", 3));
    expect(counts(), "three sends from one phone").toEqual(first);
    church.voices.unshift(send("phone-b", 1));
    const second = counts();
    for (const key of Object.keys(first) as (keyof typeof first)[]) expect(second[key], key).toBe(first[key] + 1);
  });
});

describe("B: every way a cause is made has a topic, so 'which seed is this?' has an answer", () => {
  /* One body per cause op. A new op without a body here fails, so it cannot skip this check. */
  const BODIES: Record<string, (church: Church) => CauseBody> = {
    create: () => ({ name: "Sewer pipe burst", place: "Budiriro", topicId: "sewage" }),
    confirm: (church) => ({ causeId: church.causes![0].id }),
    reject: (church) => ({ causeId: church.causes![1].id }),
    undo: (church) => ({ causeId: church.causes![2].id }),
    unlink: (church) => ({ voiceId: church.voices.find((voice) => voice.causeId)?.id }),
    link: (church) => ({ voiceId: church.voices[0].id, causeId: church.causes![0].id }),
  };

  it("lists every cause op", () => {
    expect(Object.keys(CAUSE_OPS).sort()).toEqual(Object.keys(BODIES).sort());
  });

  for (const op of Object.keys(CAUSE_OPS)) {
    it(`after ${op}, every cause has a topic`, () => {
      const church = demo();
      CAUSE_OPS[op](church, BODIES[op](church), NOW);
      for (const cause of church.causes ?? []) expect(cause.topics?.length, `${op}: ${cause.name}`).toBeGreaterThan(0);
    });
  }

  it("the keyword path (every voice, proposeCause) and the reasoned path (Look for a shared cause) give a topic", async () => {
    const church = demo();
    expect(church.causes!.length).toBeGreaterThan(10);
    for (const cause of church.causes!) expect(cause.topics?.length, cause.name).toBeGreaterThan(0);
    for (const place of ["Budiriro", "Kambuzuma", "Glen View", "Mbare"]) {
      const reasoned = await reasonCause(church, place, NOW);
      if (!reasoned) continue;
      const { cause } = applyReasoned(church, reasoned, NOW);
      if (cause) expect(cause.topics?.length, cause.name).toBeGreaterThan(0);
    }
  });

  it("naming a cause without a topic is refused", () => {
    const church = demo();
    let key: string | undefined;
    try {
      CAUSE_OPS.create(church, { name: "Sewer pipe burst", place: "Budiriro" }, NOW);
    } catch (error) {
      key = error instanceof OpError ? error.key : undefined;
    }
    expect(key).toBe("causeTopic");
  });

  it("H3: 'Sewer pipe burst' in Budiriro opens Budiriro sewer burst, never a second seed, and the next neighbour joins it", () => {
    const church = demo();
    const topicId = causeTopicDefault(church, "Sewer pipe burst", "Budiriro");
    expect(topicId, "the card's default topic: the name, read as a voice is").toBe("sewage");
    expect(causeTopicDefault(church, "Pump house fuse", "Budiriro"), "a name the classifier is not sure of: the place's most-raised topic").toBe(placeTopic(church, "Budiriro"));
    const { causeId } = CAUSE_OPS.create(church, { name: "Sewer pipe burst", place: "Budiriro", topicId }, NOW);
    const cause = church.causes!.find((item) => item.id === causeId)!;
    expect(cause.status).toBe("confirmed");
    expect(causeWork(church, cause, NOW)?.name).toBe("Budiriro sewer burst");
    expect(() => SEED_OPS.plant(church, { causeId, name: "Sewer pipe burst" })).toThrow(OpError);
    const said = "Sewer pipe burst again in Budiriro 5";
    const guess = guessTopic(said);
    expect(guess).toEqual({ topicId: "sewage", confident: true });
    expect(attachSeed(church, guess.topicId, guess.confident, said, NOW)?.name).toBe("Budiriro sewer burst");
  });
});

describe("B (M4): a demo seed with work done has neighbours behind it", () => {
  it(`every demo seed with a milestone done has a neighbour behind it (up to ${DEMO_SEED_VOICES} lent where free voices allow)`, () => {
    const church = demo();
    for (const seed of church.seeds) {
      if (!seed.milestones.some((item) => item.status === "done")) continue;
      expect(seedVoiceCount(church.voices, seed.id), seed.name).toBeGreaterThanOrEqual(1);
    }
  });

  it("Mr Moyo is not 'the first' on Glen View tap days", () => {
    const church = demo();
    const seed = church.seeds.find((item) => item.name === "Glen View tap days")!;
    expect(receiptFields(church, seed.topicId, seed.id, undefined, "phone-moyo").others).toBeGreaterThanOrEqual(DEMO_SEED_VOICES);
  });
});

describe("B (L5): harvest voices never fall back outside the seed's place", () => {
  it("a seed with no recorded place lists only its own voices", () => {
    const seed = { id: "s-new", topicId: "roads", summary: "The Kuwadzana 2 road is graded." };
    expect(harvestVoice(seed, { topicId: "roads", text: "They graded the shop road, not ours.", where: "Kambuzuma" })).toBe(false);
    expect(harvestVoice(seed, { seedId: "s-new", topicId: "roads", text: "Still washed out.", where: "Kuwadzana" })).toBe(true);
  });
});
