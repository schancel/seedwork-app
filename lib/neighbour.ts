import { visibleTo } from "./voice-receipt";
import { handsOn, handsRaised, harvestAt, isClosed, isResting, milestonesReached, type Church, type Effort, type HistoryKind, type MilestoneStatus, type Outcome, type Seed, type Stage } from "./domain";
import { workSplit } from "./milestones";
import { milestoneLabel as neighbourLabel, raisedBy, voicesBySeed, voicesByTopic } from "./seed-facts";

/**
 * What anyone with the church link may see (GET /api/church/[id] without the
 * steward cookie). Built by picking fields, never by deleting from a copy, so a
 * new field on Church stays private by default. It carries exactly what the
 * /c/[churchId] pages render, and nothing about any one neighbour:
 * no voice text, photos, places or times; no nicknames or WhatsApp numbers;
 * no steward notes, lessons, handover or pastor name. Dates are day-level.
 */

export type NeighbourTask = {
  id: string;
  title: string;
  effort: Effort;
  goal: number;
  unit: string;
  done: number;
  finished?: boolean;
  /** How many neighbours signed up. Never who. */
  signupCount: number;
};

export type NeighbourMilestone = {
  id: string;
  n: number;
  title: string;
  status: MilestoneStatus;
  tasks: NeighbourTask[];
};

export type NeighbourHistory = {
  id: string;
  /** Noon UTC of the day it happened. */
  at: number;
  kind: HistoryKind;
  /** Fixed wording for the kind; the harvest story for a harvest. Never the steward's notes. */
  text: string;
  outcome?: Outcome;
  /** For a step: the milestone it finished, as a neighbour display label. */
  title?: string;
};

export type NeighbourSeed = {
  id: string;
  topicId: string;
  name: string;
  winLine: string;
  goal?: { line: string; measure: string };
  stage: Stage;
  closed?: Seed["closed"];
  resting: boolean;
  /** Noon UTC of the day the rest ends, only while resting. */
  restingUntil?: number;
  /** The harvest story the steward wrote for everyone. */
  story?: string;
  milestones: NeighbourMilestone[];
  history: NeighbourHistory[];
  /** Neighbours (distinct senders) whose voices joined this seed. */
  voices: number;
  hands: number;
  /** Opaque ids of the hands lent here, so a phone can find the one it lent. Never who. */
  helperIds: string[];
  work: { neighbours: number; steward: number };
  /** Noon UTC of the day it was planted. */
  createdAt: number;
  /** Planted in the shared demo by a visitor: only a demo pastor session sees it, labelled. */
  visitorPlant?: boolean;
};

export type NeighbourView = {
  id: string;
  name: string;
  /** Noon UTC of the day the record begins. */
  since?: number;
  voiceTotal: number;
  voicesByTopic: Record<string, number>;
  hands: number;
  milestonesDone: number;
  seeds: NeighbourSeed[];
};

const DAY = 86400000;

/** Noon UTC of the day `at` falls on, so a day-level date reads the same in Harare and in a browser to the west. */
export function dayOf(at: number): number {
  return Math.floor(at / DAY) * DAY + DAY / 2;
}

/** Fixed English wording; the /c pages translate it back through entryText. */
export const FIXED_TEXT: Record<HistoryKind, string> = {
  planted: "Planted.",
  step: "",
  fallow: "Resting for now.",
  woke: "Growing again.",
  harvest: "",
  replant: "Replanted. The earlier story stays.",
};

/** Milestone and task labels are shared with the pastor and mentor screens (lib/seed-facts.ts). */
export { MILESTONE_LABELS as NEIGHBOUR_LABELS, milestoneLabel as neighbourLabel } from "./seed-facts";

/** The milestone a step entry finished: imported steps carry its id, live ones its time. */
function stepMilestone(seed: Seed, entry: Seed["history"][number]) {
  const all = seed.milestones ?? [];
  return (
    all.find((item) => entry.id === `${item.id}-happened`) ??
    all.filter((item) => item.status === "done").find((item) => typeof item.at === "number" && Math.abs(item.at - entry.at) < 60000)
  );
}

export function neighbourView(source: Church, now = Date.now(), options: { visitorPlants?: boolean } = {}): NeighbourView {
  const church = visibleTo(source, options.visitorPlants === true);
  /* Every count is people (lib/seed-facts): one phone sending three times is one neighbour. */
  const byTopic = voicesByTopic(church.voices);
  // A seed's count is the voices that joined that seed (lib/seed-facts), the same number the pastor sees.
  const bySeed = voicesBySeed(church.voices);
  return {
    id: church.id,
    name: church.name,
    since: typeof church.since === "number" ? dayOf(church.since) : undefined,
    voiceTotal: raisedBy(church.voices),
    voicesByTopic: byTopic,
    hands: handsRaised(church),
    milestonesDone: milestonesReached(church),
    seeds: church.seeds.map((seed) => neighbourSeed(seed, bySeed[seed.id] ?? 0, now)),
  };
}

function neighbourSeed(seed: Seed, voices: number, now: number): NeighbourSeed {
  const resting = isResting(seed, now);
  return {
    id: seed.id,
    topicId: seed.topicId,
    name: seed.name,
    winLine: seed.winLine,
    goal: seed.goal ? { line: seed.goal.line, measure: seed.goal.measure } : undefined,
    stage: seed.stage,
    closed: isClosed(seed) ? seed.closed : undefined,
    resting,
    restingUntil: resting && typeof seed.fallowUntil === "number" ? dayOf(seed.fallowUntil) : undefined,
    story: seed.stage === "harvest" ? seed.story : undefined,
    milestones: (seed.milestones ?? []).map((milestone) => ({
      id: milestone.id,
      n: milestone.n,
      title: neighbourLabel(milestone.title),
      status: milestone.status,
      tasks: milestone.tasks.map((task) => ({
        id: task.id,
        title: neighbourLabel(task.title),
        effort: task.effort,
        goal: task.goal,
        unit: task.unit,
        done: task.done,
        finished: task.finished,
        signupCount: task.signups.length,
      })),
    })),
    history: seed.history.map((entry) => {
      const milestone = entry.kind === "step" ? stepMilestone(seed, entry) : undefined;
      return {
        id: entry.id,
        at: dayOf(entry.at),
        kind: entry.kind,
        text: entry.kind === "harvest" ? seed.story || seed.winLine : FIXED_TEXT[entry.kind] ?? "",
        outcome: entry.outcome,
        ...(milestone ? { title: neighbourLabel(milestone.title) } : entry.title ? { title: neighbourLabel(entry.title) } : {}),
      };
    }),
    voices,
    hands: handsOn(seed),
    helperIds: seed.helpers.filter((helper) => helper.kind === "help").map((helper) => helper.id),
    work: workSplit(seed),
    createdAt: dayOf(seed.createdAt),
    ...(seed.visitorPlant ? { visitorPlant: true } : {}),
  };
}

/* Client helpers for the /c pages. */

export function neighbourGrowing(view: NeighbourView): NeighbourSeed[] {
  return view.seeds.filter((seed) => seed.stage !== "harvest" && !seed.closed && !seed.resting);
}

export function neighbourWins(view: NeighbourView): NeighbourSeed[] {
  return view.seeds.filter((seed) => seed.stage === "harvest").sort((a, b) => harvestAt(b) - harvestAt(a));
}

/** The community brain's input: voice counts per topic and the growing seeds. */
export type BrainData = {
  voicesByTopic: Record<string, number>;
  seeds: { id: string; name: string; topicId: string; focus?: { title: string; status: MilestoneStatus } }[];
};

function focusOf(milestones: { title: string; status: MilestoneStatus }[]): BrainData["seeds"][number]["focus"] {
  const found = milestones.find((item) => item.status === "now") ?? milestones.find((item) => item.status === "proposed");
  return found ? { title: found.title, status: found.status } : undefined;
}

export function brainFromView(view: NeighbourView): BrainData {
  return {
    voicesByTopic: view.voicesByTopic,
    seeds: neighbourGrowing(view).map((seed) => ({ id: seed.id, name: seed.name, topicId: seed.topicId, focus: focusOf(seed.milestones) })),
  };
}

export function brainFromChurch(church: Church, now = Date.now()): BrainData {
  return brainFromView(neighbourView(church, now));
}
