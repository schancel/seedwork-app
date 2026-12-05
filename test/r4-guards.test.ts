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
import { GUIDE_FIELDS, publicLesson } from "@/lib/public-text";
import { seedVoiceCount, voiceCount } from "@/lib/seed-facts";
import { SEED_OPS } from "@/lib/seed-ops";
import { guessTopic } from "@/lib/topics";
import { progressLine } from "@/lib/milestones";
import { preview } from "@/lib/format";
import { TOOLBOX, toolboxFor } from "@/lib/facts";
import { hasStoredText, storedText } from "@/lib/stored-text";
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

describe("H2: every field the shared guide publishes passes the public-text gate", () => {
  const migrations = readdirSync(join(ROOT, "migrations"))
    .map((name) => readFileSync(join(ROOT, "migrations", name), "utf8"))
    .join("\n");

  it("GUIDE_FIELDS lists every text column of shared_lessons except the ids", () => {
    const table = /CREATE TABLE IF NOT EXISTS shared_lessons \(([^;]*?)\);/.exec(migrations)?.[1] ?? "";
    const altered = [...migrations.matchAll(/ALTER TABLE shared_lessons ADD COLUMN (\w+) TEXT/g)].map((match) => match[1]);
    const text = [...table.matchAll(/^\s*(\w+) TEXT/gm)].map((match) => match[1]).concat(altered);
    expect(text.filter((column) => column !== "id" && column !== "question_id").sort()).toEqual(Object.keys(GUIDE_FIELDS).sort());
  });

  it("shareLesson takes only a screened lesson, writes exactly those fields, and is the only write to shared_lessons", () => {
    const store = readFileSync(join(ROOT, "lib/mentor-store.ts"), "utf8");
    expect(store).toMatch(/export async function shareLesson\(questionId: string, lesson: PublicLesson\)/);
    const insert = /INSERT INTO shared_lessons \(([^)]*)\)/.exec(store)?.[1].split(",").map((column) => column.trim());
    expect(insert).toEqual(["id", "question_id", ...Object.keys(GUIDE_FIELDS), "created_at"]);
    expect(lines((line) => /(INSERT INTO|UPDATE|REPLACE INTO) shared_lessons/.test(line), () => false)).toHaveLength(1);
    const callers = lines((line) => /\bshareLesson\(/.test(line) && !/function shareLesson/.test(line), () => false);
    expect(callers.length).toBeGreaterThan(0);
    for (const caller of callers) expect(caller, "share a lesson built by publicLesson").toMatch(/shareLesson\(\w+, lesson\)/);
    expect(readFileSync(join(ROOT, "app/api/mentor/questions/[id]/route.ts"), "utf8")).toMatch(/lesson = publicLesson\(\{ title, body: question\.answer \}/);
  });

  it("publicLesson refuses the round-4 answer under a clean title, and passes a plain one", () => {
    const context = { question: "How do we get a patient to hospital at night?", places: ["Glen View"] };
    expect(() => publicLesson({ title: "Night transfers without a car", body: "The council officials stole the ambulance money. Call the newspaper and name the ZANU-PF councillor." }, context)).toThrow(OpError);
    expect(publicLesson({ title: "Night transfers without a car", body: "Agree two drivers in the congregation and a phone tree." }, context).body).toContain("phone tree");
  });
});

describe("E: the one-line lows", () => {
  it("L4: a Where-only photo joins the one growing seed at the place it names, and only then", () => {
    const church = demo();
    const where = "Budiriro 5, pedyo ne Chitubu market";
    const { topicId, confident } = guessTopic(where);
    expect(confident).toBe(false);
    const joined = attachSeed(church, topicId, confident, where, NOW, undefined, true);
    const atBudiriro = church.seeds.filter((seed) => seed.summary.startsWith("Budiriro.") && !seed.closed && seed.stage !== "harvest");
    expect(atBudiriro.length).toBe(1);
    expect(joined?.name).toBe("Budiriro sewer burst");
    if (atBudiriro.length === 1) expect(joined?.id).toBe(atBudiriro[0].id);
    else expect(joined).toBeUndefined();
    /* The same words typed as a message (not a photo) are still only heard. */
    expect(attachSeed(church, topicId, confident, where, NOW)).toBeUndefined();
    /* A place with no growing seed: heard. */
    expect(attachSeed(church, topicId, confident, "Borrowdale", NOW, undefined, true)).toBeUndefined();
  });

  it("L6: a suggested next step is said as a suggestion, so Approve's new total is explained", () => {
    const line = progressLine({ milestones: [{ status: "done", title: "Gather evidence" }, { status: "done", title: "Meet" }, { status: "proposed", title: "Gather evidence" }] });
    expect(line).toMatch(/^2 of 2 done\. Suggested next, not yet approved: /);
    expect(progressLine({ milestones: [{ status: "done", title: "Gather evidence" }, { status: "now", title: "Meet" }] })).toBe("1 of 2 done. Next: Meet");
  });

  it("L9: a question preview is short whatever its length", () => {
    const long = "We have asked the council many times. ".repeat(40);
    expect(preview(long).length).toBeLessThanOrEqual(201);
    expect(preview(long).endsWith("…")).toBe(true);
    expect(preview("Short one.")).toBe("Short one.");
    const mentorHome = readFileSync(join(ROOT, "app/mentor/page.tsx"), "utf8");
    expect(mentorHome).not.toMatch(/\{question\.body\}/);
  });
});

describe("F (L8): stored demo text and the brain's facts read in chiShona and isiNdebele", () => {
  it("every demo seed name, goal, story, rest note and step note has an sn and nd line", () => {
    const church = demo();
    const texts = church.seeds.flatMap((seed) => [seed.name, seed.winLine, seed.goal?.line, seed.story, seed.fallowNote, ...(seed.milestones ?? []).map((item) => item.note)]);
    const missing = [...new Set(texts.filter((text): text is string => Boolean(text && text.trim())))].filter((text) => !hasStoredText(text));
    expect(missing).toEqual([]);
  });

  it("every facts line has an sn and nd line", () => {
    const lines = [...Object.keys(TOOLBOX), "no-such-topic"].flatMap((id) => {
      const box = toolboxFor(id);
      return [...box.law, ...box.who, ...box.numbers.map((item) => item.text)];
    });
    expect(lines.filter((line) => !hasStoredText(line))).toEqual([]);
    expect(toolboxFor("sewage", "sn").law[0]).not.toBe(toolboxFor("sewage").law[0]);
  });

  it("names a place as written and leaves a pastor's own words alone", () => {
    expect(storedText("Budiriro sewer burst", "sn")).toBe("Pombi yetsvina yakaputika kuBudiriro");
    expect(storedText("Hatfield refuse day · 2nd round", "nd")).toBe("Usuku lokuthathwa kwezibi eHatfield · okwesibili");
    expect(storedText("Sewer pipe burst", "sn")).toBe("Sewer pipe burst");
    expect(storedText("Budiriro sewer burst", "en")).toBe("Budiriro sewer burst");
  });

  it("every screen reads the church through lib/use-church, which shows the stored text in the reader's language", () => {
    const readers = FILES.filter((file) => !file.path.startsWith("app/api/") && file.path !== "lib/use-church.ts" && /fetch(Shared)?\(\s*[`"]\/api\/church\//.test(file.text));
    expect(readers.map((file) => file.path)).toEqual([]);
    const hooks = readFileSync(join(ROOT, "lib/use-church.ts"), "utf8");
    expect(hooks.match(/localSeeds\(doc, locale\)/g)?.length).toBe(2);
  });
});

describe("D: every write a page makes goes through lib/client useApi, and its refusal is shown beside the control", () => {
  /* Code that runs in the browser: pages and components, and the lib modules marked "use client". */
  const CLIENT = FILES.filter(
    (file) =>
      file.path !== "lib/client.tsx" &&
      !file.path.startsWith("app/api/") &&
      (file.path.startsWith("app/") || file.path.startsWith("components/") || file.text.startsWith('"use client"')),
  );

  it("finds the screens it is guarding", () => {
    expect(CLIENT.length).toBeGreaterThan(30);
    expect(CLIENT.some((file) => file.path === "app/pastor/seed/[id]/page.tsx")).toBe(true);
  });

  it("no browser code calls fetch with a method (POST, PUT, DELETE) or sendBeacon, except lib/client", () => {
    const hits: string[] = [];
    for (const file of CLIENT) {
      file.text
        .split(/\bfetch\(/)
        .slice(1)
        .forEach((after, index) => {
          /* The call's own arguments: up to its first ")" followed by ";", "." or a line end. */
          const end = after.search(/\)\s*(;|\.|\n)/);
          const call = after.slice(0, end < 0 ? 400 : end + 1);
          if (/\bmethod\b/.test(call)) hits.push(`${file.path}: fetch #${index + 1}`);
        });
      if (/sendBeacon\(/.test(file.text)) hits.push(`${file.path}: sendBeacon`);
    }
    expect(hits).toEqual([]);
  });

  it("every useApi in a screen is named and has an <ApiStatus api={…}> for it", () => {
    const missing: string[] = [];
    let apis = 0;
    for (const file of CLIENT) {
      const calls = file.text.split("\n").filter((line) => /\buseApi\(/.test(line) && !/^\s*import\b/.test(line)).length;
      const named = [...file.text.matchAll(/const\s+(\w+)\s*=\s*useApi\(/g)];
      if (calls !== named.length) missing.push(`${file.path}: a useApi whose result is not named`);
      for (const match of named) {
        apis += 1;
        if (!new RegExp(`<ApiStatus\\s+api=\\{${match[1]}\\}`).test(file.text)) missing.push(`${file.path}: ${match[1]}`);
      }
    }
    expect(apis).toBeGreaterThan(20);
    expect(missing).toEqual([]);
  });
});
