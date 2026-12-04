export type Stage = "seed" | "sprout" | "plant" | "harvest";
export type Need = "voice" | "hands";
export type Outcome = "worked" | "partly" | "didnt";

export type Voice = {
  id: string;
  text: string;
  topicId: string;
  seedId?: string;
  photo?: string;
  where?: string;
  when?: string;
  createdAt: number;
};

export type Helper = {
  id: string;
  nickname: string;
  whatsapp?: string;
  kind: "posted" | "help";
  createdAt: number;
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
  stage: Stage;
  need: Need;
  action?: SeedAction;
  helpers: Helper[];
  /** When set and still in the future, the seed is resting. */
  fallowUntil?: number | null;
  fallowNote?: string;
  story?: string;
  history: HistoryEntry[];
  createdAt: number;
};

export type Topic = {
  id: string;
  title: string;
  summary: string;
  issueId: string;
};

export type Church = {
  id: string;
  name: string;
  pastorName: string;
  suburb: string;
  /** Public church key. The signing secret stays on the server. */
  pubkey: string;
  demo: boolean;
  topics: Topic[];
  voices: Voice[];
  seeds: Seed[];
  lessons: Lesson[];
};

export const STAGES: Stage[] = ["seed", "sprout", "plant", "harvest"];

export function nextStage(stage: Stage): Stage {
  const index = STAGES.indexOf(stage);
  return STAGES[Math.min(STAGES.length - 1, index + 1)] ?? "harvest";
}

export function voiceCount(church: Church, topicId: string): number {
  return church.voices.filter((voice) => voice.topicId === topicId).length;
}

export function isResting(seed: Seed, now = Date.now()): boolean {
  return typeof seed.fallowUntil === "number" && seed.fallowUntil > now;
}

export function growingSeeds(church: Church, now = Date.now()): Seed[] {
  return church.seeds.filter((seed) => seed.stage !== "harvest" && !isResting(seed, now));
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

export function meterLabel(topic: { count: number; weeks: number; ready: boolean }): string {
  if (topic.ready) return "Ready to plant";
  if (topic.count < VOICE_GOAL) return `${topic.count} of ${VOICE_GOAL} voices`;
  return `${topic.weeks} of ${WEEK_GOAL} weeks`;
}

export const PATH = ["Heard", "Planted", "First step", "Growing", "Harvest"] as const;

export function pathIndex(seed: Seed): number {
  if (seed.stage === "harvest") return 4;
  const steps = seed.history.filter((entry) => entry.kind === "step").length;
  if (seed.stage === "plant" || seed.stage === "sprout" || steps > 0) return 3;
  if (seed.action) return 2;
  return 1;
}

export function handsRaised(church: Church): number {
  return church.seeds.reduce((sum, seed) => sum + seed.helpers.filter((helper) => helper.kind === "help").length, 0);
}

export function stepsTaken(church: Church): number {
  return church.seeds.reduce((sum, seed) => sum + seed.history.filter((entry) => entry.kind === "step").length, 0);
}
