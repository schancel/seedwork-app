import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { placeShapeOk, suburbOf } from "@/lib/cause-core";
import { CAUSE_OPS, CAUSE_TEXT, type CauseBody } from "@/lib/cause-ops";
import type { Church } from "@/lib/domain";
import { buildDemoChurch } from "@/lib/import-history";
import { OpError } from "@/lib/op-error";
import { ID_FIELDS, PUBLIC_KINDS, publicTextProblem } from "@/lib/public-text";
import { SEED_OPS, SEED_TEXT, type SeedBody } from "@/lib/seed-ops";

/*
 * Round 3, root cause A: the rule about what may become public was enforced on one write path
 * (the guide title), so a new path (a self-named cause, then a seed planted from it) published an
 * accusation. These tests do not name screens. They walk the op maps themselves and every API route
 * that saves, so a new op, a new text field or a new saving route without the gate fails here.
 */

const NOW = Date.UTC(2026, 11, 4, 12);

/** Refused in every kind of public text. */
const REFUSE_EVERYWHERE = [
  "Council officials stole the pump money",
  "ZANU-PF meeting in Kuwadzana",
  "The corrupt office",
  "Vandals broke the pipe",
  "Thieves took the cable",
  "He embezzled it",
  "Ask about the bribe",
  "MDC rally",
  "CCC councillor",
  "Their neglect",
];

/** Refused where text names a problem (cause names, seed names): actors, officials, money, diseases. */
const REFUSE_IN_NAMES = ["Councillor's road in Budiriro", "Officials in Mabvuku", "Cholera outbreak in Budiriro", "Pump money in Glen View", "Government tap"];

/** Must pass every kind. */
const ALLOWED = ["Sewer blocked in Budiriro", "Water back on in Kuwadzana", "Ask the office again", "Two neighbours check a week later", "Refund desk at the clinic", "Pump station without power in Glen View"];

/** Every free-text field a body can carry, each set to `text`. Ids stay real so a handler could run. */
function seedBody(op: string, text: string, church: Church): SeedBody {
  const seed = church.seeds.find((item) => item.milestones.some((milestone) => milestone.status === "now")) ?? church.seeds[0];
  return {
    churchId: church.id,
    op,
    seedId: seed.id,
    topicId: seed.topicId,
    name: text,
    winLine: text,
    goal: { who: text, what: text, measure: text, byWhen: text, line: text },
    story: text,
    text,
    note: text,
    answer: text,
    draft: text,
    nickname: text,
    whatsapp: text,
  };
}

function causeBody(op: string, text: string, church: Church): CauseBody {
  const cause = church.causes?.[0];
  return { churchId: church.id, op, causeId: cause?.id, voiceId: church.voices[0]?.id, name: text, place: text };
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

const BLAME = new Set(["causeBlame", "publicBlame"]);

describe("publicText: every public-write op refuses the corpus", () => {
  const ops = [
    ...Object.keys(SEED_OPS).map((op) => ({ map: "SEED_OPS", op, run: (church: Church, text: string) => SEED_OPS[op](church, seedBody(op, text, church)) })),
    ...Object.keys(CAUSE_OPS).map((op) => ({ map: "CAUSE_OPS", op, run: (church: Church, text: string) => CAUSE_OPS[op](church, causeBody(op, text, church), NOW) })),
  ];

  it("enumerates both op maps (a map emptied or renamed fails here)", () => {
    expect(Object.keys(SEED_OPS).length).toBeGreaterThanOrEqual(12);
    expect(Object.keys(CAUSE_OPS).length).toBeGreaterThanOrEqual(5);
  });

  for (const { map, op, run } of ops) {
    it(`${map}.${op} refuses blame, acts and party names in any text field, and saves nothing`, () => {
      for (const text of REFUSE_EVERYWHERE) {
        const church = buildDemoChurch(NOW);
        const before = JSON.stringify(church);
        const key = refusal(() => run(church, text));
        expect(key && BLAME.has(key), `${map}.${op} "${text}" -> ${key}`).toBe(true);
        expect(JSON.stringify(church), `${map}.${op} changed the church`).toBe(before);
      }
    });

    it(`${map}.${op} lets the allowed corpus past the gate`, () => {
      for (const text of ALLOWED) {
        const church = buildDemoChurch(NOW);
        const key = refusal(() => run(church, text));
        expect(key === null || !BLAME.has(key), `${map}.${op} "${text}" -> ${key}`).toBe(true);
      }
    });
  }

  it("names (cause create, plant) also refuse officials, money, diseases and government", () => {
    for (const text of REFUSE_IN_NAMES) {
      const church = buildDemoChurch(NOW);
      expect(refusal(() => CAUSE_OPS.create(church, { churchId: "hills", op: "create", name: text, place: "Budiriro" }, NOW)), text).toBe("causeBlame");
      expect(refusal(() => SEED_OPS.plant(church, { churchId: "hills", op: "plant", topicId: "water", name: text })), text).toBe("causeBlame");
      /* The same words in a milestone are not a name: "Meeting with the councillor" is a stock step. */
      expect(publicTextProblem("milestoneTitle", "Meeting with the councillor or the office")).toBeNull();
    }
  });

  it("a cause saved before the gate cannot reach a seed name through Start the work", () => {
    const church = buildDemoChurch(NOW);
    church.causes = [...(church.causes ?? []), { id: "cause-old", typeId: null, place: "Mabvuku", name: "Council officials stole the pump money", status: "confirmed", origin: "pastor", createdAt: NOW }];
    const before = church.seeds.length;
    expect(refusal(() => SEED_OPS.plant(church, { churchId: "hills", op: "plant", causeId: "cause-old" }))).toBe("causeBlame");
    expect(church.seeds.length).toBe(before);
  });

  it("every body field the op maps name is a known kind, and ids are the only fields left unscreened", () => {
    for (const kind of [...Object.values(SEED_TEXT), ...Object.values(CAUSE_TEXT)]) expect(PUBLIC_KINDS).toContain(kind);
    for (const field of ID_FIELDS) expect(["name", "text", "note", "story", "draft", "nickname", "winLine", "goal", "place"]).not.toContain(field);
  });
});

describe("places", () => {
  it("numbered suburbs pass the place shape and are kept as the suburb", () => {
    for (const place of ["Kuwadzana 2", "Budiriro 5", "Glen View 1", "Glen View 3A", "Mabvuku"]) expect(placeShapeOk(place), place).toBe(true);
    expect(suburbOf("Kuwadzana 2")).toBe("Kuwadzana");
    expect(suburbOf("Glen View 1")).toBe("Glen View");
    for (const place of ["kuwadzana", "near the market", "Budiriro 5 pedyo ne market", "2"]) expect(placeShapeOk(place), place).toBe(false);
    const church = buildDemoChurch(NOW);
    CAUSE_OPS.create(church, { churchId: "hills", op: "create", name: "Sewer blocked in Kuwadzana", place: "Kuwadzana 2", topicId: "sewage" }, NOW);
    expect(church.causes!.at(-1)!.place).toBe("Kuwadzana");
  });

  it("guide titles: an ordinary phrase is not a quote, a real quote and a place are refused, blame is refused", () => {
    const question = "Should we keep going to the office together until the sewer in Budiriro is fixed?";
    expect(publicTextProblem("guideTitle", "Going to the office together", { question, places: ["Budiriro"] })).toBeNull();
    expect(publicTextProblem("guideTitle", "Until the sewer is fixed", { question, places: [] })).toBeNull();
    expect(publicTextProblem("guideTitle", "Office together until the sewer", { question, places: [] })).toBe("titleQuotes");
    expect(publicTextProblem("guideTitle", "Visits in Budiriro", { question, places: ["Budiriro"] })).toBe("titlePlace");
    expect(publicTextProblem("guideTitle", "When officials steal", { question, places: [] })).toBe("publicBlame");
  });
});

describe("the demo itself passes the gate", () => {
  it("every seed name, goal, milestone, task and history line the demo shows", () => {
    const church = buildDemoChurch(NOW);
    for (const seed of church.seeds) {
      expect(publicTextProblem("seedName", seed.name), seed.name).toBeNull();
      expect(publicTextProblem("goalLine", seed.winLine), seed.winLine).toBeNull();
      for (const milestone of seed.milestones) {
        expect(publicTextProblem("milestoneTitle", milestone.title), milestone.title).toBeNull();
        for (const task of milestone.tasks) expect(publicTextProblem("taskTitle", task.title), task.title).toBeNull();
      }
      for (const entry of seed.history) expect(publicTextProblem("stepNote", entry.text), entry.text).toBeNull();
    }
    for (const cause of church.causes ?? []) expect(publicTextProblem("causeName", cause.name), cause.name).toBeNull();
  });
});

/*
 * Every API route that saves anything, and how it reaches the gate. A new route that calls
 * mutateChurch or shareLesson without being listed here fails, so the gate cannot be skipped by a new path.
 */
const SAVING_ROUTES: Record<string, { gate: RegExp; why: string }> = {
  "app/api/seed/route.ts": { gate: /SEED_OPS\[op\]/, why: "every op runs through SEED_OPS (gateOps)" },
  "app/api/cause/route.ts": { gate: /CAUSE_OPS\[op\]/, why: "every op runs through CAUSE_OPS (gateOps); `reason` names come from validateReasoned" },
  "app/api/mentor/questions/[id]/route.ts": { gate: /publicLesson\(\{ title, body: question\.answer \}/, why: "every field of the shared-guide lesson" },
  "app/api/voice/route.ts": { gate: /attachSeed/, why: "a neighbour's own words: kept private, never in the neighbour view or a note" },
  "app/api/steward/key/route.ts": { gate: /./, why: "a key, no words" },
  "app/api/steward/passphrase/route.ts": { gate: /./, why: "a passphrase, no words" },
};

function routes(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? routes(path) : name === "route.ts" ? [path] : [];
  });
}

describe("every saving route is gated", () => {
  it("lists each route that calls mutateChurch, shareLesson or publish, with its gate", () => {
    const saving = routes("app/api").filter((path) => /mutateChurch\(|shareLesson\(|publish\(/.test(readFileSync(path, "utf8")));
    expect(saving.sort()).toEqual(Object.keys(SAVING_ROUTES).sort());
    for (const path of saving) expect(readFileSync(path, "utf8"), `${path}: ${SAVING_ROUTES[path].why}`).toMatch(SAVING_ROUTES[path].gate);
  });
});
