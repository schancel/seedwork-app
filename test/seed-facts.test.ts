import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { Church, Voice } from "@/lib/domain";
import { makeT } from "@/lib/i18n";
import { buildDemoChurch } from "@/lib/import-history";
import { mentorSeeds } from "@/lib/mentor";
import { neighbourView } from "@/lib/neighbour";
import { MILESTONE_LABELS, milestoneFacts, milestoneLabel, seedVoiceCount } from "@/lib/seed-facts";
import { SEED_OPS } from "@/lib/seed-ops";
import { receiptFields } from "@/lib/voice-receipt";

/*
 * Round 2, root cause 3: each audience computed the same fact on its own (pastor 25 voices,
 * neighbour 2; two names for one milestone). The pastor, neighbour and mentor screens now read
 * these facts from lib/seed-facts. This contract holds them equal for every demo seed.
 */

const NOW = Date.UTC(2026, 11, 4);

describe("one count and one name per fact, for every audience", () => {
  const church = buildDemoChurch(NOW);
  const view = neighbourView(church, NOW);
  const mentor = new Map(mentorSeeds(church, NOW).map((seed) => [seed.id, seed]));

  for (const seed of church.seeds) {
    it(`${seed.id}: pastor and neighbour voice counts match, and milestone ids and labels match on every screen`, () => {
      const shown = view.seeds.find((item) => item.id === seed.id)!;
      /* The pastor's seed page (components/SeedStory) counts with seedVoiceCount. */
      expect(shown.voices).toBe(seedVoiceCount(church.voices, seed.id));
      const pastor = milestoneFacts(seed).map((item) => ({ id: item.id, label: item.label }));
      expect(shown.milestones.map((item) => ({ id: item.id, label: item.title }))).toEqual(pastor);
      expect(mentor.get(seed.id)!.milestones.map((item) => item.title)).toEqual(pastor.map((item) => item.label));
    });
  }

  it("a seed's count is its own voices, never every voice on its topic", () => {
    const sewer = church.seeds.find((seed) => seed.id === "hcc-2026-35-sewage")!;
    const topicWide = church.voices.filter((voice) => voice.topicId === sewer.topicId).length;
    const own = view.seeds.find((seed) => seed.id === sewer.id)!.voices;
    expect(own).toBeGreaterThan(0);
    expect(own).toBeLessThan(topicWide);
  });

  it("labelling twice changes nothing, and no label is itself a stored title it replaces", () => {
    for (const [title, label] of Object.entries(MILESTONE_LABELS)) {
      expect(milestoneLabel(milestoneLabel(title))).toBe(label);
      expect(Object.keys(MILESTONE_LABELS)).not.toContain(label);
    }
    expect(milestoneLabel("Call the clinic on Monday")).toBe("Call the clinic on Monday");
  });

  it("pastor and mentor screens show milestone and task titles only through milestoneLabel", () => {
    const roots = ["app/pastor", "app/mentor", "components"];
    const raw = /\{\s*(milestone|task|focus|current|proposed|next)\.title\s*\}|`[^`]*\$\{(milestone|task|focus)\.title\}/;
    const files = roots.flatMap((root) => walk(path.join(process.cwd(), root)));
    const offenders = files.filter((file) => raw.test(fs.readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });
});

describe("planting and the receipt", () => {
  it("planting attaches the topic's voices from the seed's place, the same rule as a new voice", () => {
    const church: Church = buildDemoChurch(NOW);
    const extra: Voice[] = [
      { id: "v-a", text: "The tap in Mufakose is dry again", topicId: "water", createdAt: NOW - 1000 },
      { id: "v-b", text: "No water since Monday", topicId: "water", where: "Mufakose", createdAt: NOW - 2000 },
      { id: "v-c", text: "No water in Mabvuku", topicId: "water", createdAt: NOW - 3000 },
      { id: "v-d", text: "The road in Mufakose", topicId: "roads", createdAt: NOW - 4000 },
    ];
    church.voices.unshift(...extra);
    const { fields } = SEED_OPS.plant(church, { churchId: church.id, op: "plant", topicId: "water", name: "Mufakose taps", winLine: "Mufakose. The taps run every morning." });
    const seed = church.seeds.find((item) => item.id === fields.seedId)!;
    expect(church.voices.filter((voice) => voice.seedId === seed.id).map((voice) => voice.id).sort()).toEqual(["v-a", "v-b"]);
    expect(neighbourView(church, NOW).seeds.find((item) => item.id === seed.id)!.voices).toBe(2);
  });

  it("a seed with no place adopts the topic's voices only when it is the one growing seed there", () => {
    const church: Church = buildDemoChurch(NOW);
    church.voices.unshift({ id: "v-w", text: "The wetland is being filled", topicId: "wetlands", createdAt: NOW - 1000 });
    const growingWetlands = church.seeds.filter((seed) => seed.topicId === "wetlands" && seed.stage !== "harvest" && !seed.closed).length;
    const { fields } = SEED_OPS.plant(church, { churchId: church.id, op: "plant", topicId: "wetlands", winLine: "The vlei stays open." });
    const adopted = church.voices.filter((voice) => voice.seedId === fields.seedId).length;
    expect(adopted > 0).toBe(growingWetlands === 0);
  });

  it("the receipt never says “You and 0 others”", () => {
    const church: Church = buildDemoChurch(NOW);
    const seed = church.seeds.find((item) => item.stage !== "harvest" && !item.closed)!;
    church.voices = church.voices.filter((voice) => voice.seedId !== seed.id);
    church.voices.unshift({ id: "v-only", text: "x", topicId: seed.topicId, seedId: seed.id, createdAt: NOW });
    const receipt = receiptFields(church, seed.topicId, seed.id);
    expect(receipt.others).toBe(0);
    for (const locale of ["en", "sn", "nd"] as const) {
      const line = makeT(locale)("receipt.youAndOthers", { count: receipt.others ?? 0 });
      expect(line, locale).not.toMatch(/\b0\b/);
    }
    expect(makeT("en")("receipt.youAndOthers", { count: 0 })).toBe("You are the first to raise this here.");
    expect(makeT("en")("story.raised", { count: 0 })).not.toMatch(/\b0\b/);
  });
});

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}
