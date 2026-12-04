import { isClosed, isResting, spoken, type Church, type HistoryKind, type Seed, type Stage } from "./domain";
import { currentMilestone, proposedMilestone } from "./milestones";
import { topicById } from "./topics";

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
};

/** The seed list a mentor sees when the steward turned on share_detail. Still no voices or helpers. */
export function mentorSeeds(church: Church, now = Date.now()): MentorSeed[] {
  return church.seeds.map((seed) => ({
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
    milestones: (seed.milestones ?? []).map((milestone) => ({ n: milestone.n, title: milestone.title, status: milestone.status, outcome: milestone.outcome })),
    history: seed.history.map((entry) => ({ at: entry.at, kind: entry.kind, text: entry.text, outcome: entry.outcome })),
  }));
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
    milestone: milestone?.title ?? "",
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
