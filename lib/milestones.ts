import type { Church, Effort, Milestone, MilestoneStatus, MilestoneTask, Outcome, Seed } from "./domain";
import { newId } from "./ids";
import { tEn, type T } from "./i18n";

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

export function freshPlan(seedId: string, at: number): Milestone[] {
  return PATH.slice(0, 3).map((template, index) => {
    const n = index + 1;
    if (n <= 2) {
      const note = n === 1 ? "Voices reached the pastor." : "People who raised it can see it.";
      return makeMilestone(seedId, n, template, "done", at, note);
    }
    return makeMilestone(seedId, n, template, "proposed");
  });
}

/** When an active seed has finished every recorded milestone, the brain proposes the next one on the path. */
export function proposeNext(seed: Seed): void {
  if (!seed.milestones) seed.milestones = [];
  if (seed.stage === "harvest" || seed.closed) return;
  if (seed.milestones.some((item) => item.status === "now" || item.status === "proposed")) return;
  const maxN = seed.milestones.reduce((max, item) => Math.max(max, item.n), 0);
  const taken = new Set(seed.milestones.map((item) => item.title));
  const template = PATH[maxN] && !taken.has(PATH[maxN].title) ? PATH[maxN] : PATH.find((item) => !taken.has(item.title));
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
  const total = Math.max(milestones.length, done.length);
  if (next) return t("milestone.progressNext", { done: done.length, total, next: next.title });
  const latest = done[done.length - 1];
  const detail = latest?.title || t("milestone.moving");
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

/**
 * Plain, pastoral wording for milestone, task and note text that came from the simulated
 * history. A screenshot of a pastor's or mentor's screen must not read as a pressure campaign
 * ("escalate", "delegation", "media note") or as a register of names. Display only: the
 * vendored export is not changed. An empty result means "use the milestone title".
 */
const PLAIN: [RegExp, string][] = [
  [/^Voices reach the steward$/, "Voices reach the pastor"],
  [/^No reply — escalate$/, "No reply yet — ask again"],
  [/^Collect more voices$/, "Hear from more households"],
  [/^Second letter$/, "Write a second letter"],
  [/^Join the delegation$/, "Go with the pastor to the office"],
  [/^Two cultivators check a week later$/, "Two neighbours check a week later"],
  [/^The first voices, named and dated\.$/, "First voices heard, with their dates."],
  [/^Marked done\. Later milestones in a growing seed carry more names than the first one\.$/, ""],
  [/^AI proposed this milestone\..*$/, ""],
  [
    /^No reply by the date asked\. The steward approved an escalation.*$/,
    "No reply by the date asked. The pastor sent a follow-up letter and heard from more households.",
  ],
  [/, not from a louder demand\./, "."],
  [/^Cultivators checked /, "Neighbours checked "],
];

export function plainWords(text: string): string {
  let out = text;
  for (const [pattern, replacement] of PLAIN) out = out.replace(pattern, replacement);
  return out;
}
