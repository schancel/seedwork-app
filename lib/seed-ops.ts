import { outcomeCopy, type Church, type Outcome, type Seed } from "./domain";
import { goalFromLine } from "./harvest-goal";
import { newId } from "./ids";
import { approveMilestone, completeMilestone, freshPlan, joinTask } from "./milestones";

/**
 * The /api/seed operations. Each handler changes the church in place and
 * returns the extra response fields. Handlers run inside mutateChurch, so they
 * may run more than once: no side effects here. A Nostr note to send after the
 * save goes in `note`.
 */
export type SeedBody = {
  churchId?: string;
  op?: string;
  topicId?: string;
  name?: string;
  winLine?: string;
  goal?: { who?: string; what?: string; measure?: string; byWhen?: string; line?: string };
  need?: "voice" | "hands";
  until?: number;
  story?: string;
  seedId?: string;
  tacticId?: string;
  text?: string;
  outcome?: Outcome;
  note?: string;
  answer?: string;
  draft?: string;
  nickname?: string;
  whatsapp?: string;
  kind?: "posted" | "help";
  taskId?: string;
};

export type OpResult = { fields: Record<string, unknown>; note?: { tag: string; text: string } };

/** Stops the op without saving. The dispatcher answers with this status. */
export class OpError extends Error {
  constructor(
    public status: number,
    public code: string,
    /** errors.<key> for a refusal a neighbour reads; the API sends it translated, with `code: key`. */
    public key?: string,
  ) {
    super(code);
  }
}

type Handler = (church: Church, body: SeedBody) => OpResult;

/** Cultivators may run these without signing in. Everything else is steward-only. */
export const PUBLIC_OPS = new Set(["join", "task"]);

const MAX_TEXT = 2000;
const MAX_SHORT = 120;
/** Caps on what anyone can add without signing in, so the church doc cannot be flooded. */
export const MAX_HELPERS = 500;
export const MAX_SIGNUPS = 500;

function clip(value: string | undefined, max = MAX_TEXT): string {
  return (value ?? "").trim().slice(0, max);
}

function findSeed(church: Church, body: SeedBody): Seed {
  const seed = church.seeds.find((item) => item.id === body.seedId);
  if (!seed) throw new OpError(404, "seed");
  return seed;
}

function outcomeOf(value: unknown): Outcome {
  return value === "worked" || value === "didnt" || value === "partly" ? value : "partly";
}

const plant: Handler = (church, body) => {
  const topic = church.topics.find((item) => item.id === body.topicId) ?? church.topics[0];
  if (!topic) throw new OpError(400, "topic");
  const winLine = clip(body.winLine || body.goal?.line, 400);
  const shaped = goalFromLine(topic.id, winLine || topic.title);
  const goal = {
    who: clip(body.goal?.who, 400) || shaped.who,
    what: clip(body.goal?.what, 400) || shaped.what,
    measure: clip(body.goal?.measure, 400) || winLine || shaped.measure,
    byWhen: clip(body.goal?.byWhen, MAX_SHORT) || undefined,
    line: winLine || topic.title,
  };
  const now = Date.now();
  const id = newId("seed");
  const seed: Seed = {
    id,
    topicId: topic.id,
    name: clip(body.name, 200) || topic.title,
    summary: topic.summary,
    winLine: goal.line,
    goal,
    stage: "seed",
    need: body.need === "voice" ? "voice" : "hands",
    helpers: [],
    history: [{ id: newId("planted"), at: now, kind: "planted", text: `Planted. Harvest when: ${winLine || topic.title}.` }],
    milestones: freshPlan(id, now),
    createdAt: now,
  };
  church.seeds.unshift(seed);
  const link = `/c/${church.id}/seed/${seed.id}`;
  return {
    fields: { seedId: seed.id, draft: `${church.name} planted “${seed.name}”. Add your voice: ${link}` },
    note: { tag: "plant", text: `${seed.name}: ${seed.winLine}\nHarvest goal: ${goal.who} delivers ${goal.what}. Check: ${goal.measure}.` },
  };
};

const approve: Handler = (church, body) => {
  const seed = findSeed(church, body);
  const milestone = approveMilestone(seed, clip(body.text, 200));
  if (!milestone) throw new OpError(400, "milestone");
  return { fields: { milestone }, note: { tag: "step", text: `${seed.name}: approved ${milestone.title}` } };
};

const task: Handler = (church, body) => {
  const seed = findSeed(church, body);
  const target = seed.milestones?.find((item) => item.status === "now")?.tasks.find((item) => item.id === body.taskId);
  if (target && target.signups.length >= MAX_SIGNUPS) throw new OpError(409, "This task has all the names it can hold. Thank you.", "taskFull");
  const found = joinTask(seed, body.taskId || "", clip(body.nickname, 60) || "A neighbour");
  if (!found) throw new OpError(400, "task");
  return { fields: { done: found.done, goal: found.goal, unit: found.unit, title: found.title } };
};

const action: Handler = (church, body) => {
  const seed = findSeed(church, body);
  const text = clip(body.text, 400) || "A next step";
  seed.action = {
    tacticId: clip(body.tacticId, MAX_SHORT) || "community-meeting",
    text,
    draft: clip(body.draft) || `You’re invited. ${text} ${church.name}.`,
  };
  if (body.taskId) {
    for (const milestone of seed.milestones ?? []) {
      const found = milestone.tasks.find((item) => item.id === body.taskId);
      if (found) found.draft = seed.action.draft;
    }
  }
  return { fields: {}, note: { tag: "step", text: `${seed.name}: ${text}` } };
};

const fallow: Handler = (church, body) => {
  const seed = findSeed(church, body);
  const until = typeof body.until === "number" && Number.isFinite(body.until) ? body.until : Date.now() + 14 * 86400000;
  seed.fallowUntil = until;
  seed.fallowNote = clip(body.note, 400) || undefined;
  seed.history.push({ id: newId("fallow"), at: Date.now(), kind: "fallow", text: seed.fallowNote || "Resting for now." });
  return { fields: { until }, note: { tag: "fallow", text: `${seed.name} resting until ${new Date(until).toDateString()}` } };
};

const wake: Handler = (church, body) => {
  const seed = findSeed(church, body);
  seed.fallowUntil = null;
  seed.history.push({ id: newId("woke"), at: Date.now(), kind: "woke", text: "The pastor woke this seed." });
  return { fields: {}, note: { tag: "wake", text: `${seed.name} is awake.` } };
};

const harvest: Handler = (church, body) => {
  const seed = findSeed(church, body);
  const story = clip(body.story || body.note) || seed.winLine;
  seed.stage = "harvest";
  seed.story = story;
  seed.fallowUntil = null;
  seed.history.push({ id: newId("harvest"), at: Date.now(), kind: "harvest", text: story });
  return { fields: {}, note: { tag: "harvest", text: `${seed.name}: ${story}` } };
};

const replant: Handler = (church, body) => {
  const seed = findSeed(church, body);
  seed.stage = "plant";
  seed.fallowUntil = null;
  seed.history.push({ id: newId("replant"), at: Date.now(), kind: "replant", text: "Replanted. The earlier story stays." });
  return { fields: {}, note: { tag: "replant", text: `${seed.name} replanted.` } };
};

const join: Handler = (church, body) => {
  const seed = findSeed(church, body);
  if (seed.helpers.length >= MAX_HELPERS) throw new OpError(409, "This seed has all the helpers it can list. Thank you.", "helpersFull");
  seed.helpers.unshift({
    id: newId("h"),
    nickname: clip(body.nickname, 60) || "A neighbour",
    whatsapp: clip(body.whatsapp, 40) || undefined,
    kind: body.kind === "posted" ? "posted" : "help",
    createdAt: Date.now(),
  });
  return { fields: {} };
};

const happened: Handler = (church, body) => {
  const seed = findSeed(church, body);
  const outcome = outcomeOf(body.outcome);
  const note = clip(body.note);
  const copy = outcomeCopy(outcome);
  const summary = note || copy.sentence;
  const previous = seed.stage;
  completeMilestone(seed, outcome, note);
  seed.stage = seed.stage === "harvest" ? "harvest" : seed.stage === "seed" ? "sprout" : "plant";
  const now = Date.now();
  seed.history.push({ id: newId("step"), at: now, kind: "step", text: summary, outcome });
  church.lessons.unshift({
    id: newId("lesson"),
    tacticId: seed.action?.tacticId || "community-meeting",
    seedId: seed.id,
    outcome,
    note,
    summary,
    createdAt: now,
  });
  return {
    fields: { summary, stage: seed.stage, previous },
    note: { tag: "step", text: note ? `${seed.name}: ${copy.sentence}\n${note}` : `${seed.name}: ${copy.sentence}` },
  };
};

/** Ops that change the church. `question` is read-only and handled in the route. */
export const SEED_OPS: Record<string, Handler> = { plant, approve, task, action, fallow, wake, harvest, replant, join, happened };

export function followUp(outcome: Outcome): string {
  if (outcome === "worked") return "What changed that you could point to?";
  if (outcome === "partly") return "What moved, even a little?";
  return "What did you learn about the fit of this step?";
}

export { outcomeOf };
