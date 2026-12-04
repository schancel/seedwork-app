import { describe, expect, it } from "vitest";
import { spoken } from "@/lib/domain";
import { buildDemoChurch } from "@/lib/import-history";
import { mentorSeeds } from "@/lib/mentor";
import { neighbourView } from "@/lib/neighbour";
import { OFF_TONE } from "@/lib/tone";
import { namesPlace, seedPlace } from "@/lib/voice-receipt";

/*
 * Round 2, root cause 2: the demo was built as data under different rules from the live code
 * (DONE beside "This step didn't work", voices joined to seeds the place rule would never join,
 * a voice the tone gate would refuse). These hold the built demo to the live invariants, so a new
 * vendored export cannot bring any of it back.
 */

const NOW = Date.UTC(2026, 11, 4);
const church = buildDemoChurch(NOW);

describe("demo history obeys the live rules", () => {
  it("no milestone is done unless it worked (lib/milestones recordOutcome)", () => {
    for (const seed of church.seeds) {
      for (const milestone of seed.milestones) {
        if (milestone.status === "done") expect(milestone.outcome ?? "worked", `${seed.id} ${milestone.title}`).toBe("worked");
      }
    }
  });

  it("a seed has at most one milestone in progress, and nothing proposed beside it", () => {
    for (const seed of church.seeds) {
      const now = seed.milestones.filter((item) => item.status === "now");
      expect(now.length, seed.id).toBeLessThanOrEqual(1);
      if (now.length) expect(seed.milestones.some((item) => item.status === "proposed"), seed.id).toBe(false);
      expect(seed.milestones.map((item) => item.n), seed.id).toEqual(seed.milestones.map((_, index) => index + 1));
    }
  });

  it("every step that did not work is still in the history, under its milestone's name", () => {
    const view = neighbourView(church, NOW);
    const attempts = view.seeds.flatMap((seed) => seed.history.filter((entry) => entry.kind === "step" && entry.outcome && entry.outcome !== "worked"));
    expect(attempts.length).toBeGreaterThan(5);
    for (const entry of attempts) expect(entry.title, entry.id).toBeTruthy();
  });

  it("each voice joins a seed only by the place rule: an existing seed, same topic, its place named", () => {
    const seeds = new Map(church.seeds.map((seed) => [seed.id, seed]));
    let joined = 0;
    for (const voice of church.voices) {
      if (!voice.seedId) continue;
      joined += 1;
      const seed = seeds.get(voice.seedId);
      expect(seed, `${voice.id} -> ${voice.seedId}`).toBeDefined();
      expect(seed!.topicId, voice.id).toBe(voice.topicId);
      const place = seedPlace(seed!);
      expect(place, seed!.id).toBeTruthy();
      expect(namesPlace(`${spoken(voice.text)} ${voice.where ?? ""}`, place!), `${voice.id} names ${place}`).toBe(true);
    }
    expect(joined).toBeGreaterThan(20);
  });

  it("no demo voice, note, title or story fails the tone gate, on any audience's screen", () => {
    expect(church.voices.some((voice) => /the way the province said/i.test(voice.text))).toBe(false);
    for (const text of church.voices.map((voice) => voice.text)) expect(text).not.toMatch(OFF_TONE);
    for (const seed of church.seeds) {
      const texts = [seed.name, seed.winLine, seed.story ?? "", seed.fallowNote ?? "", ...seed.history.map((entry) => entry.text), ...seed.milestones.flatMap((item) => [item.note ?? ""])];
      for (const text of texts) expect(text, seed.id).not.toMatch(OFF_TONE);
    }
    expect(JSON.stringify(neighbourView(church, NOW))).not.toMatch(OFF_TONE);
    expect(JSON.stringify(mentorSeeds(church, NOW))).not.toMatch(OFF_TONE);
  });
});
