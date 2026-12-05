import type { Church, Effort, Milestone, MilestoneStatus, MilestoneTask, Outcome, Seed } from "./domain";
import { newId } from "./ids";
import { tEn, type T } from "./i18n";
import { milestoneLabel } from "./seed-facts";

export { plainWords } from "./seed-facts";

type Template = { title: string; tasks: { title: string; effort: Effort; tacticId: string }[] };

/** Names and tasks taken from the schema 2 history, in path order. Used only to propose the next milestone. */
const PATH: Template[] = [
  {
    title: "Voices reach the pastor",
    tasks: [
      { title: "Send a dated note of what failed", effort: "easy", tacticId: "record-the-dates" },
      { title: "Name the street or the clinic", effort: "easy", tacticId: "record-the-dates" },
    ],
  },
  {
    title: "Plant the seed and notify the people who raised it",
    tasks: [
      { title: "Tell each person the harvest goal", effort: "easy", tacticId: "prayer-and-listening" },
      { title: "Agree the goal in one sentence", effort: "medium", tacticId: "community-meeting" },
    ],
  },
  {
    title: "Gather evidence",
    tasks: [
      { title: "Send a dated photo", effort: "easy", tacticId: "record-the-dates" },
      { title: "Count the households affected", effort: "easy", tacticId: "record-the-dates" },
    ],
  },
  {
    title: "First meeting in the church hall",
    tasks: [
      { title: "Attend the hall meeting", effort: "medium", tacticId: "community-meeting" },
      { title: "Bring one photo or one date", effort: "easy", tacticId: "record-the-dates" },
    ],
  },
  {
    title: "Write the report and submit it",
    tasks: [
      { title: "Draft the one-page letter", effort: "medium", tacticId: "written-request" },
      { title: "Hand it to the councillor or the office", effort: "bigger", tacticId: "quiet-visit" },
    ],
  },
  {
    title: "No reply yet — ask again",
    tasks: [
      { title: "Send one follow-up", effort: "easy", tacticId: "written-request" },
      { title: "Hear from more households", effort: "easy", tacticId: "prayer-and-listening" },
      { title: "Write a second letter", effort: "medium", tacticId: "written-request" },
    ],
  },
  {
    title: "Meeting with the councillor or the office",
    tasks: [
      { title: "Go with the pastor to the office", effort: "bigger", tacticId: "ward-meeting-request" },
      { title: "Take notes of what was promised", effort: "medium", tacticId: "record-the-dates" },
    ],
  },
  {
    title: "Check the promised fix",
    tasks: [
      { title: "Look on the promised day", effort: "easy", tacticId: "record-the-dates" },
      { title: "Send a photo of the site", effort: "easy", tacticId: "record-the-dates" },
    ],
  },
  {
    title: "Confirm the fix on the ground",
    tasks: [
      { title: "Two neighbours check a week later", effort: "medium", tacticId: "quiet-visit" },
      { title: "Say whether the harvest goal is met", effort: "easy", tacticId: "record-the-dates" },
    ],
  },
];

/** Every milestone and task title the built-in path can propose (test/i18n.test.ts holds each to sn and nd labels). */
export const PATH_TEXT: readonly string[] = PATH.flatMap((template) => [template.title, ...template.tasks.map((task) => task.title)]);

const ORDER: Effort[] = ["easy", "medium", "bigger"];

function makeTasks(seedId: string, n: number, template: Template, finished: boolean): MilestoneTask[] {
  return template.tasks.map((task, index) => ({
    id: `${seedId}-m${n}-t${index}`,
    title: task.title,
    effort: task.effort,
    goal: 1,
    unit: "people",
    done: finished ? 1 : 0,
    signups: [],
    tacticId: task.tacticId,
    finished,
  }));
}

function makeMilestone(seedId: string, n: number, template: Template, status: MilestoneStatus, at?: number, note?: string): Milestone {
  return {
    id: `${seedId}-proposed-${n}`,
    n,
    title: template.title,
    status,
    origin: "ai_proposed",
    tasks: makeTasks(seedId, n, template, status === "done"),
    at,
    note,
  };
}

const HEARD_NOTE: Record<number, string> = { 1: "Voices reached the pastor.", 2: "People who raised it can see it." };

/**
 * "Neighbours tell the pastor" and "Start the work and tell those who raised it": their done state is
 * read from the record, never written by hand. They are done when the seed has at least one voice
 * (round 3, M4), on every path: planting, a voice joining, the demo build (syncHeard).
 */
export function isHeardMilestone(milestone: { title: string }): boolean {
  const label = milestoneLabel(milestone.title);
  return label === "Neighbours tell the pastor" || label === "Start the work and tell those who raised it";
}

/**
 * A new seed's plan. The two "heard" milestones wait as "next" (they finish themselves when the first
 * voice joins), and the first milestone the pastor can act on is proposed. syncHeard runs right after.
 */
export function freshPlan(seedId: string, _at: number): Milestone[] {
  return PATH.slice(0, 3).map((template, index) => makeMilestone(seedId, index + 1, template, index < 2 ? "next" : "proposed"));
}

/** Mark the heard milestones done once the seed has a voice. Returns true when anything changed. */
export function syncHeard(seed: Seed, voices: readonly { seedId?: string }[], at = Date.now()): boolean {
  if (!voices.some((voice) => voice.seedId === seed.id)) return false;
  let changed = false;
  for (const milestone of seed.milestones ?? []) {
    if (!isHeardMilestone(milestone) || milestone.status === "done") continue;
    milestone.status = "done";
    milestone.at = at;
    milestone.note = HEARD_NOTE[milestone.n] ?? milestone.note;
    for (const task of milestone.tasks) task.finished = true;
    changed = true;
  }
  return changed;
}

/** When an active seed has finished every recorded milestone, the brain proposes the next one on the path. */
export function proposeNext(seed: Seed): void {
  if (!seed.milestones) seed.milestones = [];
  if (seed.stage === "harvest" || seed.closed) return;
  if (seed.milestones.some((item) => item.status === "now" || item.status === "proposed")) return;
  const maxN = seed.milestones.reduce((max, item) => Math.max(max, item.n), 0);
  const taken = new Set(seed.milestones.map((item) => item.title));
  /* The heard milestones are never proposed: they finish themselves when a voice joins (syncHeard). */
  const open = (item: Template | undefined) => Boolean(item && !taken.has(item.title) && !isHeardMilestone(item));
  const template = open(PATH[maxN]) ? PATH[maxN] : PATH.find(open);
  if (!template) return;
  const n = maxN + 1;
  seed.milestones.push(makeMilestone(seed.id, n, template, "proposed"));
}

export function focusMilestone(seed: Seed): Milestone | undefined {
  return seed.milestones?.find((item) => item.status === "now") ?? seed.milestones?.find((item) => item.status === "proposed");
}

export function currentMilestone<M extends { status: MilestoneStatus }>(seed: { milestones?: M[] }): M | undefined {
  return seed.milestones?.find((item) => item.status === "now");
}

export function proposedMilestone(seed: Seed): Milestone | undefined {
  return seed.milestones?.find((item) => item.status === "proposed");
}

export function doneCount(seed: Seed): number {
  return (seed.milestones ?? []).filter((item) => item.status === "done").length;
}

export function progressLine(seed: { milestones?: { status: MilestoneStatus; title: string }[] }, t: T = tEn): string {
  const milestones = seed.milestones ?? [];
  const done = milestones.filter((item) => item.status === "done");
  const next = milestones.find((item) => item.status === "now") ?? milestones.find((item) => item.status === "proposed");
  /* A proposal is not yet part of the path, so the count is the same before and after harvest drops it (round 3, L10). */
  const total = Math.max(milestones.filter((item) => item.status !== "proposed").length, done.length);
  /* A suggestion is said as one, so "2 of 2 done" turning into "2 of 3" on Approve is explained (round 4, L6). */
  if (next) return t(next.status === "proposed" ? "milestone.progressProposed" : "milestone.progressNext", { done: done.length, total, next: milestoneLabel(next.title, t.locale) });
  const latest = done[done.length - 1];
  const detail = latest ? milestoneLabel(latest.title, t.locale) : t("milestone.moving");
  return t("milestone.progress", { done: done.length, total, detail });
}

export function effortLabel(effort: Effort, t: T = tEn): string {
  return t(`effort.${effort}`);
}

export function taskProgress(task: { finished?: boolean; done: number }, t: T = tEn): string {
  if (task.finished) return t("task.finished", { count: task.done });
  return t("task.signedUp", { count: task.done });
}

export function tasksByEase<T extends { effort: Effort }>(tasks: T[]): T[] {
  return [...tasks].sort((a, b) => ORDER.indexOf(a.effort) - ORDER.indexOf(b.effort));
}

export function jumpTask<T extends { effort: Effort; finished?: boolean }>(seed: { milestones?: { status: MilestoneStatus; tasks: T[] }[] }): T | undefined {
  const now = currentMilestone(seed);
  if (!now) return undefined;
  return tasksByEase(now.tasks).find((task) => !task.finished);
}

export function approveMilestone(seed: Seed, title?: string): Milestone | undefined {
  const proposed = proposedMilestone(seed);
  if (!proposed) return undefined;
  const next = title?.trim();
  if (next) {
    proposed.title = next;
    proposed.origin = "steward_edited";
  }
  proposed.status = "now";
  return proposed;
}

export function joinTask(seed: Seed, taskId: string, nickname: string): MilestoneTask | undefined {
  for (const milestone of seed.milestones ?? []) {
    if (milestone.status !== "now") continue;
    const task = milestone.tasks.find((item) => item.id === taskId);
    if (!task || task.finished) continue;
    const name = nickname.trim() || "A neighbour";
    task.signups.push({ id: newId("in"), nickname: name, at: Date.now() });
    task.done += 1;
    return task;
  }
  return undefined;
}

/**
 * Record an outcome on the milestone in progress. Worked marks it done (and proposes the next);
 * Partly and Didn't leave it in progress with the outcome and note, so it is never shown as done.
 * A proposed milestone the steward has not approved is never touched.
 */
export function recordOutcome(seed: Seed, outcome: Outcome, note?: string): Milestone | undefined {
  const current = currentMilestone(seed);
  if (!current) return undefined;
  const written = note?.trim();
  current.outcome = outcome;
  current.note = written || undefined;
  if (outcome !== "worked") return current;
  current.status = "done";
  current.at = Date.now();
  for (const task of current.tasks) task.finished = true;
  proposeNext(seed);
  return current;
}

/** A harvested seed asks nothing more: proposals and their tasks are dropped. */
export function dropProposals(seed: Seed): void {
  seed.milestones = (seed.milestones ?? []).filter((item) => item.status !== "proposed");
}

/** Neighbours finished the tasks they joined. The steward marked the milestone done. */
export function workSplit(seed: Seed): { neighbours: number; steward: number } {
  let neighbours = 0;
  let steward = 0;
  for (const milestone of seed.milestones ?? []) {
    if (milestone.status === "done") steward += 1;
    for (const task of milestone.tasks) {
      if (task.finished && task.signups.length > 0) neighbours += 1;
    }
  }
  return { neighbours, steward };
}

export function churchWork(church: Church): { neighbours: number; steward: number } {
  return church.seeds.reduce(
    (sum, seed) => {
      const row = workSplit(seed);
      return { neighbours: sum.neighbours + row.neighbours, steward: sum.steward + row.steward };
    },
    { neighbours: 0, steward: 0 },
  );
}

export function stageFromMilestones(status: string, milestones: Milestone[]): Seed["stage"] {
  if (status === "harvested" || status === "won") return "harvest";
  const done = milestones.filter((item) => item.status === "done").length;
  if (done >= 4) return "plant";
  if (done >= 2) return "sprout";
  return "seed";
}

