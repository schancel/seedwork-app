import { isClosed, isResting, spoken, type Church, type HistoryKind, type Seed, type Stage } from "./domain";
import { currentMilestone, proposedMilestone } from "./milestones";
import { topicById } from "./topics";
import { pareto } from "./cause-core";
import { milestoneLabel } from "./seed-facts";
import { namesPlace, seedPlace } from "./voice-receipt";
import { KNOWN_PLACES } from "./demo-areas";

/**
 * What a mentor may see. Built from the church doc by allow-listing fields,
 * never by deleting from a copy, so a new field on Church stays private by default.
 * Never: neighbour text, photos, areas, where/when, helper names or numbers, task signups.
 */

const DAY = 86400000;
export const MENTOR_WINDOW_DAYS = 90;

export type MentorTotals = {
  churchId: string;
  name: string;
  /** Voice counts per topic in the last 90 days, largest first. */
  voicesByTopic: { topicId: string; title: string; count: number }[];
  voices90: number;
  seedsByStage: Record<Stage | "resting" | "closed", number>;
  harvests: number;
  /** Latest voice or seed history entry, ms. 0 when none. */
  lastActivity: number;
  /** Causes the pastor confirmed. A count only: never names, types or places (C17). */
  confirmedCauses: number;
  /** Share (0–1) of the last 30 days' voices those causes may explain, C10 unit. */
  explainedShare30: number;
};

export function mentorTotals(church: Church, now = Date.now()): MentorTotals {
  const since = now - MENTOR_WINDOW_DAYS * DAY;
  const counts = new Map<string, number>();
  let voices90 = 0;
  let lastActivity = 0;
  for (const voice of church.voices) {
    lastActivity = Math.max(lastActivity, voice.createdAt);
    if (voice.createdAt < since || voice.createdAt > now) continue;
    voices90 += 1;
    counts.set(voice.topicId, (counts.get(voice.topicId) ?? 0) + 1);
  }
  const seedsByStage: MentorTotals["seedsByStage"] = { seed: 0, sprout: 0, plant: 0, harvest: 0, resting: 0, closed: 0 };
  let harvests = 0;
  for (const seed of church.seeds) {
    if (isClosed(seed)) seedsByStage.closed += 1;
    else if (seed.stage !== "harvest" && isResting(seed, now)) seedsByStage.resting += 1;
    else seedsByStage[seed.stage] += 1;
    if (seed.stage === "harvest") harvests += 1;
    for (const entry of seed.history) lastActivity = Math.max(lastActivity, entry.at);
  }
  return {
    churchId: church.id,
    name: church.name,
    voicesByTopic: [...counts.entries()]
      .map(([topicId, count]) => ({ topicId, title: topicById(topicId).title, count }))
      .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title)),
    voices90,
    seedsByStage,
    harvests,
    lastActivity: Math.min(lastActivity, now),
    confirmedCauses: (church.causes ?? []).filter((cause) => cause.status === "confirmed").length,
    explainedShare30: pareto(church, now, 30).share,
  };
}

export type MentorSeed = {
  id: string;
  name: string;
  topic: string;
  stage: Stage;
  status: "growing" | "resting" | "closed" | "harvested";
  goal: { line: string; who?: string; what?: string; measure?: string; byWhen?: string };
  milestones: { n: number; title: string; status: string; outcome?: string }[];
  history: { at: number; kind: HistoryKind; text: string; outcome?: string }[];
  /** Harvest goal changes after planting (the pastor's own words). */
  goalChanges: { at: number; from: string; to: string }[];
};

/** The seed list a mentor sees when the steward turned on share_detail. Still no voices or helpers. */
export function mentorSeeds(church: Church, now = Date.now()): MentorSeed[] {
  return orderMentorSeeds(church.seeds.map((seed) => ({
    id: seed.id,
    name: seed.name,
    topic: topicById(seed.topicId).title,
    stage: seed.stage,
    status: isClosed(seed) ? "closed" : seed.stage === "harvest" ? "harvested" : isResting(seed, now) ? "resting" : "growing",
    goal: {
      line: seed.goal?.line || seed.winLine,
      who: seed.goal?.who,
      what: seed.goal?.what,
      measure: seed.goal?.measure,
      byWhen: seed.goal?.byWhen,
    },
    milestones: (seed.milestones ?? []).map((milestone) => ({ n: milestone.n, title: milestoneLabel(milestone.title), status: milestone.status, outcome: milestone.outcome })),
    history: seed.history.map((entry) => ({ at: entry.at, kind: entry.kind, text: entry.text, outcome: entry.outcome })),
    goalChanges: (seed.goalChanges ?? []).map((change) => ({ at: change.at, from: change.from, to: change.to })),
  })));
}

export type QuestionContext = {
  seed: string;
  harvestGoal: string;
  milestone: string;
  /** The last three different "what happened" notes, newest first. */
  notes: string[];
  /** Only when the steward ticked "Include neighbours' words": up to five different texts, nothing else. */
  voices?: string[];
};

export const MAX_CONTEXT_VOICES = 5;

/** The first `limit` texts that differ once case, spacing and end punctuation are ignored. */
export function distinctTexts(texts: string[], limit = Infinity): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const text of texts) {
    const key = text.toLowerCase().replace(/\s+/g, " ").replace(/[\s.!?…]+$/, "").trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(text);
    if (out.length >= limit) break;
  }
  return out;
}

/** The summary stored with a question. Neighbours' words only when `includeVoices`. */
export function questionContext(church: Church, seed: Seed, includeVoices: boolean): QuestionContext {
  const milestone = currentMilestone(seed) ?? proposedMilestone(seed);
  const notes = distinctTexts(
    seed.history
      .filter((entry) => entry.kind === "step")
      .sort((a, b) => b.at - a.at)
      .map((entry) => entry.text),
    3,
  );
  const context: QuestionContext = {
    seed: seed.name,
    harvestGoal: seed.goal?.line || seed.winLine,
    milestone: milestone ? milestoneLabel(milestone.title) : "",
    notes,
  };
  if (includeVoices) {
    context.voices = distinctTexts(
      church.voices
        .filter((voice) => voice.seedId === seed.id || voice.topicId === seed.topicId)
        .sort((a, b) => Number(b.seedId === seed.id) - Number(a.seedId === seed.id) || b.createdAt - a.createdAt)
        .map((voice) => spoken(voice.text)),
      MAX_CONTEXT_VOICES,
    );
  }
  return context;
}

/** The WhatsApp nudge. No names and no question text. */
export function mentorNudge(origin: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`A pastor asked you a question on Seedwork: ${origin}/mentor`)}`;
}

/** A growing seed with no recorded step for this many days is "quiet" on the mentor's home. */
export const QUIET_DAYS = 21;

export type MentorNeed = {
  /** Growing seeds (not resting, harvested or closed) with nothing recorded for QUIET_DAYS. */
  quiet: number;
  /** Their names and days, only when the steward shares the seed list. */
  quietSeeds?: { name: string; days: number }[];
};

/**
 * Where a mentor might step in, from the church's own record only: no neighbour text, no
 * helpers. A resting seed is never quiet (the pastor chose to rest it).
 */
export function mentorNeed(church: Church, shareDetail: boolean, now = Date.now()): MentorNeed {
  const rows: { name: string; days: number }[] = [];
  for (const seed of church.seeds) {
    if (seed.stage === "harvest" || isClosed(seed) || isResting(seed, now)) continue;
    const last = seed.history.reduce((max, entry) => Math.max(max, entry.at), seed.createdAt);
    const days = Math.floor((now - last) / DAY);
    if (days >= QUIET_DAYS) rows.push({ name: seed.name, days });
  }
  rows.sort((a, b) => b.days - a.days);
  return shareDetail ? { quiet: rows.length, quietSeeds: rows.slice(0, 3) } : { quiet: rows.length };
}

const STATUS_ORDER: Record<MentorSeed["status"], number> = { growing: 0, resting: 1, harvested: 2, closed: 3 };

/** Growing seeds first, then resting, harvested and closed, keeping the record's order within each. */
export function orderMentorSeeds(seeds: MentorSeed[]): MentorSeed[] {
  return [...seeds].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);
}

/** Four words in a row from the question are a quote, not a title. */
export const TITLE_QUOTE_WORDS = 4;

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s']/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** Place names a shared-guide title must leave out: the suburbs the app knows, the church's suburb and its seeds' places. */
export function guidePlaces(church: Pick<Church, "suburb" | "seeds"> | null): string[] {
  const own = church ? [church.suburb, ...church.seeds.map((seed) => seedPlace(seed))] : [];
  return [...new Set([...KNOWN_PLACES, ...own].filter((place): place is string => Boolean(place && place.trim())))];
}

/**
 * Why a title for the shared guide cannot be used, or null. The guide promises that the pastor's
 * question and the church's place stay out (round 2, H2), so the server checks it, not only the form:
 * no run of four or more of the question's words, and no known place name.
 */
export function guideTitleProblem(title: string, question: string, places: readonly string[]): "titleQuotes" | "titlePlace" | null {
  const said = words(question);
  const runs = new Set<string>();
  for (let i = 0; i + TITLE_QUOTE_WORDS <= said.length; i += 1) runs.add(said.slice(i, i + TITLE_QUOTE_WORDS).join(" "));
  const mine = words(title);
  for (let i = 0; i + TITLE_QUOTE_WORDS <= mine.length; i += 1) if (runs.has(mine.slice(i, i + TITLE_QUOTE_WORDS).join(" "))) return "titleQuotes";
  if (places.some((place) => namesPlace(title, place))) return "titlePlace";
  return null;
}
