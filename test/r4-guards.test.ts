import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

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
});
