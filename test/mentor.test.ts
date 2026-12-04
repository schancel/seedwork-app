import { describe, expect, it } from "vitest";
import type { Church } from "@/lib/domain";
import { buildDemoChurch } from "@/lib/import-history";
import { mapData } from "@/lib/map";
import { MAX_CONTEXT_VOICES, distinctTexts, mentorNudge, mentorSeeds, mentorTotals, questionContext } from "@/lib/mentor";

const NOW = Date.UTC(2026, 11, 4);

function church(): Church {
  const demo = buildDemoChurch(NOW);
  /* Make sure there is something private to leak: a helper with a number, a voice with an area. */
  demo.seeds[0].helpers.unshift({ id: "h-test", nickname: "Rudo Private", whatsapp: "+263770000001", kind: "help", createdAt: NOW });
  demo.voices.unshift({ id: "v-test", text: "A very particular sentence about the borehole", topicId: demo.seeds[0].topicId, seedId: demo.seeds[0].id, area: "-17.91,30.94", where: "Corner of 5th", when: "Tuesday", createdAt: NOW - 86400000 });
  return demo;
}

/** Places are left out with `withPlaces = false`: demo seed names carry suburb names the steward chose. */
function privateStrings(source: Church, withPlaces = true): string[] {
  const out = new Set<string>();
  for (const voice of source.voices) {
    out.add(voice.text);
    if (voice.area) out.add(voice.area);
    if (voice.where && withPlaces) out.add(voice.where);
    if (voice.photo) out.add(voice.photo);
  }
  for (const seed of source.seeds) {
    for (const helper of seed.helpers) {
      out.add(helper.nickname);
      if (helper.whatsapp) out.add(helper.whatsapp);
    }
    for (const milestone of seed.milestones ?? []) for (const task of milestone.tasks) for (const signup of task.signups) out.add(signup.nickname);
  }
  return [...out].filter((text) => text.trim().length >= 6);
}

describe("mentor totals", () => {
  it("never carry neighbour text, areas, photos or helpers", () => {
    const source = church();
    const json = JSON.stringify(mentorTotals(source, NOW));
    for (const secret of privateStrings(source)) expect(json).not.toContain(secret);
    expect(json).not.toMatch(/area|where|photo|helper|whatsapp|suburb|pubkey/i);
  });

  it("count voices by topic in the last 90 days and seeds by stage", () => {
    const source = church();
    const totals = mentorTotals(source, NOW);
    const recent = source.voices.filter((voice) => voice.createdAt >= NOW - 90 * 86400000 && voice.createdAt <= NOW).length;
    expect(totals.voices90).toBe(recent);
    expect(totals.voicesByTopic.reduce((sum, topic) => sum + topic.count, 0)).toBe(recent);
    expect(Object.values(totals.seedsByStage).reduce((sum, n) => sum + n, 0)).toBe(source.seeds.length);
    expect(Object.keys(totals).sort()).toEqual(["churchId", "confirmedCauses", "explainedShare30", "harvests", "lastActivity", "name", "seedsByStage", "voices90", "voicesByTopic"]);
  });
});

describe("mentor seed list", () => {
  it("leaves out voices, helpers and task signups", () => {
    const source = church();
    const json = JSON.stringify(mentorSeeds(source, NOW));
    for (const secret of privateStrings(source, false)) expect(json).not.toContain(secret);
    expect(json).not.toContain("Corner of 5th");
    expect(json).not.toMatch(/whatsapp|signups|helpers/i);
  });
});

describe("question context", () => {
  it("has no neighbours' words unless the steward opts in", () => {
    const source = church();
    const seed = source.seeds[0];
    const context = questionContext(source, seed, false);
    expect(context.voices).toBeUndefined();
    const json = JSON.stringify(context);
    for (const voice of source.voices) if (voice.text.length >= 12) expect(json).not.toContain(voice.text.replace(/^SAMPLE SIMULATED:\s*/i, ""));
    expect(context.notes.length).toBeLessThanOrEqual(3);
    expect(context.seed).toBe(seed.name);
  });

  it("includes at most five voice texts and never area, place or photo when opted in", () => {
    const source = church();
    const seed = source.seeds[0];
    const context = questionContext(source, seed, true);
    expect(context.voices?.length).toBeGreaterThan(0);
    expect(context.voices!.length).toBeLessThanOrEqual(MAX_CONTEXT_VOICES);
    expect(context.voices).toContain("A very particular sentence about the borehole");
    const json = JSON.stringify(context);
    expect(json).not.toContain("-17.91,30.94");
    expect(json).not.toContain("Corner of 5th");
    expect(json).not.toContain("Rudo Private");
    expect(json).not.toMatch(/\/demo\/|\/api\/photo/);
  });
});

describe("question summary repeats nothing", () => {
  it("drops repeated notes and repeated neighbours' words", () => {
    const source = church();
    const seed = source.seeds[0];
    const at = NOW - 3600000;
    for (let i = 0; i < 4; i += 1) seed.history.push({ id: `dup-${i}`, at: at + i, kind: "step", text: "Marked done. Later milestones carry more names." });
    for (let i = 0; i < 3; i += 1) source.voices.unshift({ id: `vd-${i}`, text: "The burst we reported is still there.", topicId: seed.topicId, seedId: seed.id, createdAt: NOW - i });
    const context = questionContext(source, seed, true);
    expect(context.notes.filter((note) => note.startsWith("Marked done."))).toHaveLength(1);
    expect(context.voices!.filter((voice) => voice === "The burst we reported is still there.")).toHaveLength(1);
    expect(new Set(context.voices).size).toBe(context.voices!.length);
  });

  it("treats case, spacing and a final full stop as the same text", () => {
    expect(distinctTexts(["Water is off.", "water  is off", "Power is off."], 5)).toEqual(["Water is off.", "Power is off."]);
    expect(distinctTexts(["a", "b", "c"], 2)).toEqual(["a", "b"]);
  });
});

describe("nudge and map", () => {
  it("the WhatsApp nudge names no one and carries no question", () => {
    const link = mentorNudge("https://seedwork.example");
    expect(decodeURIComponent(link)).toBe("https://wa.me/?text=A pastor asked you a question on Seedwork: https://seedwork.example/mentor");
  });

  it("the demo has simulated areas, rounded to two decimals", () => {
    const data = mapData(church(), NOW);
    expect(data.simulated).toBe(true);
    expect(data.voices.length).toBeGreaterThan(10);
    for (const voice of data.voices) {
      expect(Math.round(voice.lat * 100) / 100).toBe(voice.lat);
      expect(voice.lat).toBeLessThan(-17.7);
      expect(voice.lat).toBeGreaterThan(-18);
    }
  });
});
