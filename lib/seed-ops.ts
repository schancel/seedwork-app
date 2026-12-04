import { handsOn, isClosed, outcomeCopy, type Church, type Outcome, type Seed } from "./domain";
import { goalFromLine } from "./harvest-goal";
import { newId } from "./ids";
import { OTHER_TOPIC } from "./topics";
import { causeType, voiceSaid } from "./causes";
import { OpError } from "./op-error";
import { gateOps, publicText, type PublicKind } from "./public-text";
import { causeTopic, causeWork, namesPlace } from "./voice-receipt";
import { approveMilestone, currentMilestone, dropProposals, freshPlan, joinTask, recordOutcome, syncHeard } from "./milestones";
import { adoptVoices } from "./voice-receipt";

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
  /** plant: start the work from a confirmed cause (C12). */
  causeId?: string;
};

export type OpResult = { fields: Record<string, unknown>; note?: { tag: string; text: string } };

export { OpError };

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
  const cause = body.causeId ? church.causes?.find((item) => item.id === body.causeId) : undefined;
  if (body.causeId && cause?.status !== "confirmed") throw new OpError(400, "cause", "cause");
  /* One seed per place and problem: when the work is already growing, it is opened, never started twice (round 3, H2). */
  if (cause && causeWork(church, cause)) throw new OpError(409, "seedExists", "seedExists");
  /* A seed still needs one topic: from a cause, the most common topic among its linked voices. */
  const topicId = cause ? (causeTopic(church, cause.id) ?? cause.topics?.[0] ?? body.topicId) : body.topicId;
  const topic = topicId === OTHER_TOPIC.id ? OTHER_TOPIC : (church.topics.find((item) => item.id === topicId) ?? church.topics[0]);
  if (!topic) throw new OpError(400, "topic");
  const winLine = clip(body.winLine || body.goal?.line, 400) || (cause ? causeType(cause.typeId)?.harvestWhen ?? "" : "");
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
    /* A name taken from the cause (stored before the gate, perhaps) passes the same gate as a typed one. */
    name: publicText("seedName", clip(body.name, 200) || cause?.name || topic.title),
    /* "{place}. " so seedPlace reads the place back and the round-1 place gate holds (C12). */
    summary: cause ? `${cause.place}. ${goal.line}` : goal.line,
    winLine: goal.line,
    goal,
    stage: "seed",
    need: body.need === "voice" ? "voice" : "hands",
    helpers: [],
    history: [{ id: newId("planted"), at: now, kind: "planted", text: `Planted. Harvest when: ${winLine || topic.title}.` }],
    milestones: freshPlan(id, now),
    causeId: cause?.id,
    createdAt: now,
  };
  church.seeds.unshift(seed);
  if (cause) {
    /* Linked voices that name the place join the work (C12, reviser A's stricter form). */
    for (const voice of church.voices) {
      if (voice.causeId === cause.id && !voice.seedId && namesPlace(voiceSaid(voice), cause.place)) voice.seedId = seed.id;
    }
  }
  /* The voices already raised here join the seed (lib/voice-receipt adoptVoices). */
  adoptVoices(church, seed, now);
  /* "Neighbours tell the pastor" is done only if someone did (round 3, M4). */
  syncHeard(seed, church.voices, now);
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
  dropProposals(seed);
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
  const helper = {
    id: newId("h"),
    nickname: clip(body.nickname, 60) || "A neighbour",
    whatsapp: clip(body.whatsapp, 40) || undefined,
    kind: body.kind === "posted" ? ("posted" as const) : ("help" as const),
    createdAt: Date.now(),
  };
  seed.helpers.unshift(helper);
  /* The confirmation is written from what was stored: this helper's id and the seed's hands now. */
  return { fields: { helperId: helper.id, hands: handsOn(seed) } };
};

/**
 * What happened with the milestone in progress. Only Worked finishes it and grows the seed one
 * stage (never to harvest). Partly and Didn't are kept in the history and the lesson record;
 * the milestone stays in progress and the stage does not move, so a failure never looks like growth.
 */
const happened: Handler = (church, body) => {
  const seed = findSeed(church, body);
  if (!currentMilestone(seed)) throw new OpError(400, "Approve a milestone first.", "approveFirst");
  const outcome = outcomeOf(body.outcome);
  const note = clip(body.note);
  const copy = outcomeCopy(outcome);
  const summary = note || copy.sentence;
  const previous = seed.stage;
  const milestone = recordOutcome(seed, outcome, note);
  if (outcome === "worked" && seed.stage !== "harvest") seed.stage = seed.stage === "seed" ? "sprout" : "plant";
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
    fields: { summary, stage: seed.stage, previous, milestone: milestone?.title ?? "", done: milestone?.status === "done" },
    note: { tag: "step", text: note ? `${seed.name}: ${copy.sentence}\n${note}` : `${seed.name}: ${copy.sentence}` },
  };
};

/** Change the harvest goal after planting. The old goal is never lost: each change is kept with its date. */
const goal: Handler = (church, body) => {
  const seed = findSeed(church, body);
  if (seed.stage === "harvest" || isClosed(seed)) throw new OpError(400, "goal");
  const line = clip(body.winLine || body.goal?.line, 400);
  if (!line) throw new OpError(400, "goal");
  const before = seed.goal?.line || seed.winLine;
  if (line === before) return { fields: { goal: seed.goal } };
  const shaped = goalFromLine(seed.topicId, line);
  seed.goalChanges = [...(seed.goalChanges ?? []), { at: Date.now(), from: before, to: line }];
  seed.goal = { ...shaped, who: seed.goal?.who || shaped.who, what: seed.goal?.what || shaped.what, measure: line, line };
  seed.winLine = line;
  return { fields: { goal: seed.goal }, note: { tag: "step", text: `${seed.name}: harvest goal now ${line}` } };
};

/** Rename the milestone in progress (a step that cannot work can be reshaped instead of marked done). */
const rename: Handler = (church, body) => {
  const seed = findSeed(church, body);
  const current = currentMilestone(seed);
  const title = clip(body.text, 200);
  if (!current || !title) throw new OpError(400, "milestone");
  current.title = title;
  current.origin = "steward_edited";
  return { fields: { milestone: current } };
};

/**
 * What each free-text body field becomes in public. Any other string field is screened as plain
 * public text (lib/public-text screenBody), so a new field is never let through by default.
 */
export const SEED_TEXT: Readonly<Record<string, PublicKind>> = {
  name: "seedName",
  winLine: "goalLine",
  "goal.who": "goalLine",
  "goal.what": "goalLine",
  "goal.measure": "goalLine",
  "goal.byWhen": "goalLine",
  "goal.line": "goalLine",
  story: "harvestNote",
  note: "stepNote",
  text: "milestoneTitle",
  draft: "shareText",
  nickname: "nickname",
  whatsapp: "nickname",
  answer: "stepNote",
};

/** Ops that change the church, every one behind the public-text gate. `question` is read-only and handled in the route. */
export const SEED_OPS: Record<string, Handler> = gateOps<SeedBody, Handler>(SEED_TEXT, { plant, approve, task, action, fallow, wake, harvest, replant, join, happened, goal, rename });

export function followUp(outcome: Outcome): string {
  if (outcome === "worked") return "What changed that you could point to?";
  if (outcome === "partly") return "What moved, even a little?";
  return "What did you learn about the fit of this step?";
}

export { outcomeOf };
