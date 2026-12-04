import { formatDate, tEn, type LanguageCode, type MessageKey, type T } from "./i18n";
import { goalClause } from "./format";

export type Stage = "seed" | "sprout" | "plant" | "harvest";
export type Need = "voice" | "hands";
export type Outcome = "worked" | "partly" | "didnt";

export type Voice = {
  id: string;
  text: string;
  topicId: string;
  seedId?: string;
  /** Full-size photo URL: /api/photo/<churchId>/<uuid>, or a static demo path. */
  photo?: string;
  /** 320px thumbnail URL: /api/photo/<churchId>/<uuid>-thumb. Older voices have only `photo`. */
  photoThumb?: string;
  /** Opt-in rough area, "lat,lng" rounded to two decimals. Steward-only: the public view strips it; never sent to cultivators or relays. */
  area?: string;
  where?: string;
  when?: string;
  /** The likely root cause this voice may share with others (lib/causes.ts). Reads as its cause's status. */
  causeId?: string;
  /**
   * A hash of the random key the sending phone keeps (never a number, a name or the key itself), so
   * repeat sends from one phone count once in "you and N others". Absent on older and demo voices,
   * which each count as their own sender.
   */
  sender?: string;
  createdAt: number;
};

export type Helper = {
  id: string;
  nickname: string;
  whatsapp?: string;
  kind: "posted" | "help";
  createdAt: number;
};

export type HarvestGoal = {
  /** Who is meant to deliver. */
  who: string;
  /** What they deliver. */
  what: string;
  /** How the church will know it happened. */
  measure: string;
  byWhen?: string;
  /** One line, shown as Harvest when. The problem fully fixed, not a process step. */
  line: string;
};

export type Effort = "easy" | "medium" | "bigger";

export type TaskSignup = {
  id: string;
  nickname: string;
  at: number;
};

export type MilestoneTask = {
  id: string;
  title: string;
  effort: Effort;
  /** How many photos, neighbours, or people complete it. */
  goal: number;
  unit: string;
  done: number;
  signups: TaskSignup[];
  tacticId?: string;
  draft?: string;
  /** The export marks a task done. Signups can still be listed. */
  finished?: boolean;
};

/** done, the one in progress, the one waiting for the steward, or later. */
export type MilestoneStatus = "done" | "now" | "proposed" | "next";

export type Milestone = {
  id: string;
  /** 1-based place on the canonical path. */
  n: number;
  title: string;
  status: MilestoneStatus;
  tasks: MilestoneTask[];
  origin?: "ai_proposed" | "steward_edited";
  at?: number;
  outcome?: Outcome;
  note?: string;
};

export type SeedAction = {
  tacticId: string;
  text: string;
  draft: string;
};

export type HistoryKind = "planted" | "step" | "fallow" | "woke" | "harvest" | "replant";

export type HistoryEntry = {
  id: string;
  at: number;
  kind: HistoryKind;
  text: string;
  outcome?: Outcome;
  /** The step's milestone title, kept on the entry when that milestone is no longer on the path (an attempt that did not work). */
  title?: string;
};

export type Lesson = {
  id: string;
  tacticId: string;
  seedId: string;
  outcome: Outcome;
  note: string;
  summary: string;
  createdAt: number;
};

export type Seed = {
  id: string;
  topicId: string;
  name: string;
  summary: string;
  /** What harvest looks like, in the pastor's words. */
  winLine: string;
  /** Structured harvest goal. The line matches winLine. */
  goal?: HarvestGoal;
  /** Small achievable pieces. Each completed one grows the plant. */
  milestones: Milestone[];
  stage: Stage;
  need: Need;
  action?: SeedAction;
  helpers: Helper[];
  /** When set and still in the future, the seed is resting. */
  fallowUntil?: number | null;
  fallowNote?: string;
  /** A partial, failed, or abandoned seed stays in the record and leaves the active row. */
  closed?: "partial" | "failed" | "abandoned";
  /** Signup count from the history bundle, plus any hands added in this session via helpers. */
  signups?: number;
  story?: string;
  history: HistoryEntry[];
  /** Every change to the harvest goal after planting, oldest first. The pastor and a mentor see it. */
  goalChanges?: { at: number; from: string; to: string }[];
  /** The confirmed cause this work was started from. */
  causeId?: string;
  /**
   * Planted in the shared demo by a visitor (round 3, M8). Shown only to demo pastor sessions, with a
   * label; never in the neighbour view other visitors get, and no other visitor's voice joins it.
   */
  visitorPlant?: boolean;
  createdAt: number;
};

export type Topic = {
  id: string;
  title: string;
  summary: string;
  issueId: string;
};

export type Handover = {
  at: number;
  from: string;
  to: string;
  note: string;
};

export type Church = {
  id: string;
  name: string;
  pastorName: string;
  suburb: string;
  /** Public church key. The signing secret stays on the server. */
  pubkey: string;
  demo: boolean;
  /** Simulated history for the pitch. Never treat these voices as real testimony. */
  simulated?: boolean;
  /** Bump when the built-in demo shape changes so a stale cache reseeds. */
  demoVersion?: number;
  /** Which vendored history built this demo church. A different stamp reseeds it. */
  historyStamp?: string;
  /** When this church's record begins. Hills starts in January 2024. */
  since?: number;
  handover?: Handover;
  /** Public keys this church used before a handover. Restore refuses them. */
  retiredKeys?: string[];
  topics: Topic[];
  voices: Voice[];
  seeds: Seed[];
  lessons: Lesson[];
  /** Possible and likely root causes. Older docs have none. Steward-only: never in the neighbour or mentor views. */
  causes?: Cause[];
};

export type CauseStatus = "proposed" | "confirmed" | "rejected";

/** A news story the brain was shown when it reasoned about a cause. Steward-only. */
export type CauseEvidence = { url: string; headline: string; date: string; source: string };

/**
 * A root cause at one place. The brain proposes ("possible shared cause"), the pastor confirms
 * ("likely cause") or rejects. The name is built from thing + state + place, or written by the pastor.
 */
export type Cause = {
  id: string;
  /** Catalogue hint id (brain/causes), or null when reasoned beyond the hints or written by the pastor. */
  typeId: string | null;
  /** The physical thing and its state ("Water pump station", "without power"). Absent when the pastor wrote the name. */
  thing?: string;
  state?: string;
  /** One suburb, 1 to 3 capitalised words (the seedPlace shape). */
  place: string;
  name: string;
  status: CauseStatus;
  origin?: "keyword" | "reasoned" | "pastor";
  /** Topics the cause may explain. For a catalogue hint, its symptom chain. */
  topics?: string[];
  reasoning?: string;
  howToCheck?: string;
  evidence?: CauseEvidence[];
  healthRisk?: boolean;
  /** A reasoned cause: "likely-if-checked" when the voices and the news point the same way. Still only "possible" until the pastor confirms. */
  confidence?: "possible" | "likely-if-checked";
  /** Catalogue text in chiShona and isiNdebele (DRAFT, brain/causes), so the card reads in the pastor's language. */
  local?: Partial<Record<"sn" | "nd", CauseText>>;
  /** Voices a reject took out, so Undo can put them back. */
  unlinked?: string[];
  createdAt: number;
};

export type CauseText = { thing: string; state: string; howToCheck?: string };

export const STAGES: Stage[] = ["seed", "sprout", "plant", "harvest"];

export function nextStage(stage: Stage): Stage {
  const index = STAGES.indexOf(stage);
  return STAGES[Math.min(STAGES.length - 1, index + 1)] ?? "harvest";
}

export function voiceCount(church: Church, topicId: string): number {
  return church.voices.filter((voice) => voice.topicId === topicId).length;
}

export function isResting(seed: Seed, now = Date.now()): boolean {
  return typeof seed.fallowUntil === "number" && seed.fallowUntil > now && !isClosed(seed);
}

export function isClosed(seed: Seed): boolean {
  return seed.closed === "partial" || seed.closed === "failed" || seed.closed === "abandoned";
}

export function handsOn(seed: Seed): number {
  const names = new Set<string>();
  for (const milestone of seed.milestones ?? []) {
    for (const task of milestone.tasks) {
      for (const signup of task.signups) names.add(signup.nickname);
    }
  }
  for (const helper of seed.helpers) {
    if (helper.kind === "help") names.add(helper.nickname);
  }
  return names.size;
}

/** Drop the simulated-demo prefix for display. The stored text keeps it. */
export function spoken(text: string): string {
  return text.replace(/^SAMPLE SIMULATED:\s*/i, "");
}

export function growingSeeds(church: Church, now = Date.now()): Seed[] {
  return church.seeds.filter((seed) => seed.stage !== "harvest" && !isClosed(seed) && !isResting(seed, now));
}

export function harvestedSeeds(church: Church): Seed[] {
  return church.seeds
    .filter((seed) => seed.stage === "harvest")
    .sort((a, b) => harvestAt(b) - harvestAt(a));
}

export function harvestAt(seed: { history: { kind: HistoryKind; at: number }[]; createdAt: number }): number {
  return seed.history.find((entry) => entry.kind === "harvest")?.at ?? seed.createdAt;
}

export function similarSeeds(church: Church, seed: Seed): { total: number; harvested: number } {
  const rows = church.seeds.filter((item) => item.topicId === seed.topicId && item.id !== seed.id);
  return { total: rows.length, harvested: rows.filter((item) => item.stage === "harvest").length };
}

/**
 * Monthly voice counts for the tiny topic sparkline, from the month the record begins to the month of `to`.
 * Every topic shares the same months, so their bars line up and can be compared.
 */
export function monthlySeries(voices: Voice[], topicId: string, from: number, to = Date.now()): number[] {
  const start = new Date(from);
  const end = new Date(Math.max(from, to));
  const months = (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth() + 1;
  const buckets = new Array<number>(Math.max(1, months)).fill(0);
  for (const voice of voices) {
    if (voice.topicId !== topicId) continue;
    const date = new Date(voice.createdAt);
    const index = (date.getFullYear() - start.getFullYear()) * 12 + date.getMonth() - start.getMonth();
    if (index >= 0 && index < buckets.length) buckets[index] += 1;
  }
  return buckets;
}

/** Where the record begins: the church's start, or its first voice. */
export function recordStart(church: { since?: number; voices: { createdAt: number }[] }): number {
  if (typeof church.since === "number") return church.since;
  return church.voices.reduce((first, voice) => Math.min(first, voice.createdAt), Date.now());
}

export function winsByYear(church: Church): { year: number; count: number }[] {
  const counts = new Map<number, number>();
  for (const seed of harvestedSeeds(church)) {
    const year = new Date(harvestAt(seed)).getFullYear();
    counts.set(year, (counts.get(year) ?? 0) + 1);
  }
  const start = new Date(church.since ?? Date.UTC(2025, 11, 1)).getUTCFullYear();
  const end = 2026;
  const years: number[] = [];
  for (let year = start; year <= end; year += 1) years.push(year);
  return years.map((year) => ({ year, count: counts.get(year) ?? 0 }));
}

export function firstSeed(church: Church): Seed | undefined {
  return [...church.seeds].sort((a, b) => a.createdAt - b.createdAt)[0];
}

export const VOICE_GOAL = 10;
export const WEEK_GOAL = 5;

export function weekKey(at: number): string {
  const date = new Date(at);
  const start = new Date(date.getFullYear(), 0, 1);
  const week = Math.ceil(((date.getTime() - start.getTime()) / 86400000 + start.getDay() + 1) / 7);
  return `${date.getFullYear()}-${week}`;
}

export function readiness(church: Church, topicId: string): { count: number; weeks: number; ready: boolean } {
  const rows = church.voices.filter((voice) => voice.topicId === topicId);
  const weeks = new Set(rows.map((voice) => weekKey(voice.createdAt))).size;
  return { count: rows.length, weeks, ready: rows.length >= VOICE_GOAL && weeks >= WEEK_GOAL };
}

export function meterLabel(topic: { count: number; weeks: number; ready: boolean }, t: T = tEn): string {
  if (topic.ready) return t("meter.ready");
  if (topic.count < VOICE_GOAL) return t("meter.voices", { count: topic.count, goal: VOICE_GOAL });
  return t("meter.weeks", { count: topic.weeks, goal: WEEK_GOAL });
}

/** The four stages in order. Labels: t(`stage.${stage}`). */
export const PATH = STAGES;

export function pathIndex(seed: Seed): number {
  if (seed.stage === "harvest") return 3;
  if (seed.stage === "plant") return 2;
  if (seed.stage === "sprout") return 1;
  return 0;
}

export type QuoteGroup = { voice: Voice; extra: number };

/** Keep the first of each identical sentence, in the order given. */
export function groupedQuotes(voices: Voice[], limit: number): QuoteGroup[] {
  const groups: QuoteGroup[] = [];
  const seen = new Map<string, number>();
  for (const voice of voices) {
    const key = spoken(voice.text).trim().toLowerCase();
    const index = seen.get(key);
    if (index !== undefined) {
      groups[index].extra += 1;
      continue;
    }
    if (groups.length >= limit) continue;
    seen.set(key, groups.length);
    groups.push({ voice, extra: 0 });
  }
  return groups;
}

export function handsRaised(church: Church): number {
  const names = new Set<string>();
  for (const seed of church.seeds) {
    for (const milestone of seed.milestones ?? []) {
      for (const task of milestone.tasks) {
        for (const signup of task.signups) names.add(signup.nickname);
      }
    }
    for (const helper of seed.helpers) {
      if (helper.kind === "help") names.add(helper.nickname);
    }
  }
  return names.size;
}

export function stepsTaken(church: Church): number {
  return church.seeds.reduce((sum, seed) => sum + seed.history.filter((entry) => entry.kind === "step").length, 0);
}

export function milestonesReached(church: Church): number {
  return church.seeds.reduce((sum, seed) => sum + (seed.milestones ?? []).filter((item) => item.status === "done").length, 0);
}

export function outcomeCopy(outcome: Outcome, t: T = tEn): { title: string; sentence: string } {
  return { title: t(`outcome.${outcome}.title`), sentence: t(`outcome.${outcome}.sentence`) };
}

const BARE_CODE = /^(worked|partly|didnt|didn't|did not)$/i;

/** Fixed lines the app itself writes into history (seed-ops, neighbour view), in English, mapped back to keys for display. */
const FIXED_LINES: Record<string, MessageKey> = {
  "Planted.": "history.planted",
  "Resting for now.": "history.fallow",
  "Growing again.": "history.woke",
  "The pastor woke this seed.": "history.wokeByPastor",
  "Replanted. The earlier story stays.": "history.replant",
  "This step worked.": "outcome.worked.sentence",
  "It helped, but it's not done.": "outcome.partly.sentence",
  "This step didn't work.": "outcome.didnt.sentence",
};

/**
 * A history line for display. App-written fixed lines are translated; whatever the steward
 * wrote (notes, harvest story) and the simulated history stay as written.
 */
export function entryText(entry: { text: string; outcome?: Outcome }, t: T = tEn): string {
  const raw = entry.text.trim().replace(/\s+(worked|partly|didnt|didn't)\.?$/i, "").trim();
  if (!raw || BARE_CODE.test(raw)) return entry.outcome ? outcomeCopy(entry.outcome, t).sentence : "";
  const fixed = FIXED_LINES[raw];
  if (fixed) return t(fixed);
  const planted = /^Planted\. Harvest when: ([^]*?)\.?$/.exec(raw);
  if (planted) return t("history.plantedWhen", { goal: goalClause(planted[1]) });
  return raw;
}

export function placeLabel(where?: string): string {
  if (!where) return "";
  return where.replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
}

export function prettyWhen(when?: string, locale: LanguageCode = "en"): string {
  if (!when) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(when)) {
    const at = Date.parse(when);
    if (!Number.isNaN(at)) return formatDate(at, locale);
  }
  return when;
}

export function stewardName(name: string): string {
  return name.replace(/\s*\(demo\)/gi, "").trim();
}
