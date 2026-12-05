/**
 * Loads simulated church history from the vendored copy at demo/history/export.json.
 * That file is the seedwork-brain bundle (schema in demo/history/SCHEMA.md).
 * It is bundled at build time, never fetched at runtime. Schema version 2 is required.
 */
import vendored from "../demo/history/export.json";
import { harvestAt, placeLabel, prettyWhen, spoken, stewardName, type Church, type Handover, type HistoryEntry, type HistoryKind, type Lesson, type Milestone, type MilestoneTask, type Outcome, type Seed, type Stage, type Voice } from "./domain";
import { keywordType, knownPlaces, proposeCause, voiceSaid } from "./causes";
import { KNOWN_PLACES, simulatedArea } from "./demo-areas";
import { backfillGoal, goalFromLine } from "./harvest-goal";
import { isHeardMilestone, plainWords, proposeNext, stageFromMilestones, syncHeard } from "./milestones";
import { TOPICS, canonicalTopic, matchTopic } from "./topics";
import { offTone } from "./tone";
import { adoptVoices, liveSeeds, namesPlace, seedPlace } from "./voice-receipt";
import { seedVoiceCount } from "./seed-facts";

/** The demo shows one year: 1 Dec 2025 through 3 Dec 2026. */
const WINDOW_START = Date.UTC(2025, 11, 1);
const HISTORY_CUTOFF = Date.UTC(2026, 11, 3, 23, 59, 59);

function ordinal(n: number): string {
  const suffix = n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th";
  return `${n}${suffix}`;
}

function presentGarden(seeds: Seed[], voices: Voice[]): void {
  const seen = new Map<string, number>();
  for (const seed of [...seeds].sort((a, b) => a.createdAt - b.createdAt)) {
    const count = (seen.get(seed.name) ?? 0) + 1;
    seen.set(seed.name, count);
    if (count > 1) seed.name = `${seed.name} · ${ordinal(count)} round`;
  }
  for (const seed of seeds) {
    const goal = backfillGoal(seed);
    seed.goal = goal;
    seed.winLine = goal.line;
    proposeNext(seed);
  }
}

type Loose = Record<string, unknown>;

/** Bump when export.json or the demo shape changes, so a stored demo church reseeds. */
export const HISTORY_STAMP = "vendored:v16";

export function historyStamp(): string {
  return HISTORY_STAMP;
}

export function buildDemoChurch(now = Date.now()): Church {
  const church = normalizeHistory(structuredClone(vendored) as unknown, now);
  if (!church) throw new Error("demo/history/export.json must be schema_version 2");
  return church;
}

export function normalizeHistory(raw: unknown, now = Date.now()): Church | null {
  const root = asRecord(raw);
  if (!root) return null;
  const brain = fromBrainBundle(root, now);
  if (brain) return brain;
  const churchBlock = asRecord(root.church) ?? asRecord(root.meta) ?? {};
  const voiceRows = asArray(root.voices ?? root.testimonies ?? root.posts ?? root.quotes);
  const seedRows = asArray(root.seeds ?? root.plants ?? root.campaigns);
  if (!seedRows.length && !voiceRows.length) return null;

  const seeds = seedRows.map((row, index) => normalizeSeed(row, index, now)).filter((seed): seed is Seed => Boolean(seed));
  const voices = voiceRows.map((row, index) => normalizeVoice(row, index, now)).filter((voice): voice is Voice => Boolean(voice));
  const lessons = asArray(root.lessons).map((row, index) => normalizeLesson(row, index)).filter((lesson): lesson is Lesson => Boolean(lesson));
  if (!seeds.length && !voices.length) return null;

  const since = pickTime(churchBlock, ["since", "startedAt", "start"], pickTime(root, ["since", "startedAt"], Date.UTC(2024, 0, 15)));
  return {
    id: "hills",
    name: pickString(churchBlock, ["name", "church"], "Hills Community Church"),
    pastorName: pickString(churchBlock, ["pastorName", "pastor", "steward"], "Pastor Tendai"),
    suburb: pickString(churchBlock, ["suburb", "place", "city"], "Harare"),
    pubkey: "",
    demo: true,
    simulated: true,
    demoVersion: 4,
    since,
    handover: normalizeHandover(churchBlock.handover ?? root.handover),
    topics: TOPICS,
    voices,
    seeds,
    lessons,
  };
}

const PHOTO: Record<string, string> = {
  water: "/demo/water.svg",
  sewage: "/demo/sewage.svg",
  ambulance: "/demo/ambulance.svg",
  medicine: "/demo/clinic.svg",
  wetlands: "/demo/wetland.svg",
};

function fromBrainBundle(root: Loose, now: number): Church | null {
  const version = String(root.schema_version ?? "");
  const seeds = asArray(root.seeds);
  const first = asRecord(seeds[0]);
  const looksLikeBundle = version === "2" && first && ("harvest_goal" in first || "milestones" in first);
  if (!looksLikeBundle) return null;

  const mappedSeeds = seeds.map((row, index) => brainSeed(row, index, now)).filter((seed): seed is Seed => Boolean(seed));
  const voices = asArray(root.voices)
    .map((row, index) => brainVoice(row, index, now))
    .filter((voice): voice is Voice => Boolean(voice))
    .filter((voice) => voice.createdAt >= WINDOW_START && voice.createdAt <= HISTORY_CUTOFF);
  const yearSeeds = mappedSeeds.filter(seedOverlapsYear);
  for (const seed of yearSeeds) trimSeedToYear(seed);
  if (!yearSeeds.length && !voices.length) return null;
  presentGarden(yearSeeds, voices);
  const heard = obeyLiveVoiceRules(voices, yearSeeds);
  for (const seed of yearSeeds) obeyToneGate(seed);

  const stewards = asArray(root.stewards).map((row) => asRecord(row)).filter((row): row is Loose => Boolean(row));
  const current = stewards[stewards.length - 1];
  const church: Church = {
    id: "hills",
    name: pickString(root, ["church", "name"], "Hills Community Church"),
    pastorName: current ? stewardName(pickString(current, ["name"], "Steward")) : "Steward",
    suburb: pickString(root, ["place", "suburb"], "Harare"),
    pubkey: "",
    demo: true,
    simulated: root.simulated !== false,
    demoVersion: 4,
    since: WINDOW_START,
    topics: TOPICS,
    voices: heard,
    seeds: yearSeeds,
    lessons: [],
  };
  simulatedCauses(church);
  replayLiveRules(church, now);
  return church;
}

/**
 * Round 3, root cause D: the demo replays the live rules a planted seed and a new voice go through.
 * Each growing seed takes the voices the live plant would adopt (lib/voice-receipt adoptVoices), so
 * the place counts and the seed counts agree (M5). Then the heard milestones are read from the record
 * (lib/milestones syncHeard): done when the seed has a voice. A seed nobody raised keeps no "Neighbours
 * tell the pastor: done" (M4): those two milestones and their history lines leave its path.
 */
function replayLiveRules(church: Church, now: number): void {
  const growing = new Set(church.topics.flatMap((topic) => liveSeeds(church, topic.id, now)).map((seed) => seed.id));
  for (const seed of [...church.seeds].sort((a, b) => a.createdAt - b.createdAt)) if (growing.has(seed.id)) adoptVoices(church, seed, now);
  for (const seed of church.seeds) if (seed.milestones.some((item) => item.status === "done")) lendVoices(church, seed);
  for (const seed of church.seeds) {
    if (church.voices.some((voice) => voice.seedId === seed.id)) syncHeard(seed, church.voices, seed.createdAt);
    else {
      const dropped = new Set(seed.milestones.filter((item) => isHeardMilestone(item) && item.status === "done").map((item) => item.id));
      seed.milestones = seed.milestones.filter((item) => !dropped.has(item.id));
      for (const item of seed.milestones) if (isHeardMilestone(item) && item.status !== "next") item.status = "next";
      seed.history = seed.history.filter((entry) => ![...dropped].some((id) => entry.id === `${id}-happened`));
      seed.milestones.forEach((item, index) => {
        item.n = index + 1;
      });
    }
    if (seed.stage !== "harvest" && !seed.closed) proposeNext(seed);
  }
}

/** A demo seed with work done has at least this many neighbours behind it (round 4, M4). */
export const DEMO_SEED_VOICES = 3;

/**
 * Round 4, M4: a demo seed with milestones done but no voices told the next neighbour "You are the
 * first to raise this here" on work planted months ago. The export gave its voices a random Where, so
 * such a seed takes the nearest-in-time voices on its topic that are in no seed and no cause, whose
 * words name no other place, and they take its place as their Where (as obeyLiveVoiceRules does).
 */
function lendVoices(church: Church, seed: Seed): void {
  const place = seedPlace(seed);
  if (!place) return;
  const need = DEMO_SEED_VOICES - seedVoiceCount(church.voices, seed.id);
  if (need <= 0) return;
  const free = church.voices
    .filter((voice) => !voice.seedId && !voice.causeId && voice.topicId === seed.topicId && !KNOWN_PLACES.some((other) => other !== place && namesPlace(spoken(voice.text), other)))
    .sort((a, b) => Math.abs(a.createdAt - seed.createdAt) - Math.abs(b.createdAt - seed.createdAt))
    .slice(0, need);
  for (const voice of free) {
    voice.where = place;
    if (voice.area) voice.area = simulatedArea(voice.id, place);
    voice.seedId = seed.id;
  }
}

/**
 * The demo runs the same rules as a live voice (keyword path, no model, no news) over the
 * one-year window. Every cause stays proposed and the Listening card says SIMULATED. Nothing
 * is scripted: the simulated history has no causal structure, so few causes, or none, is fine.
 */
function simulatedCauses(church: Church): void {
  const places = knownPlaces(church);
  for (const voice of [...church.voices].sort((a, b) => a.createdAt - b.createdAt)) {
    proposeCause(church, voice, keywordType(voiceSaid(voice), voice.topicId), voice.createdAt, places);
  }
}

/*
 * The demo obeys the live rules (round 2, root cause 2). The vendored export was written by another
 * program under looser rules, so each rule the live code keeps is applied here, at build time,
 * and the export itself is left as vendored. test/demo-invariants.test.ts holds the result to them.
 */

/** A seed was growing at `at`: planted by then, and not yet harvested or stopped. */
function growingAt(seed: Seed, at: number): boolean {
  if (seed.createdAt > at) return false;
  if (seed.stage === "harvest") return at <= harvestAt(seed);
  if (seed.closed) return at <= seed.history.reduce((last, entry) => Math.max(last, entry.at), seed.createdAt);
  return true;
}

/**
 * Voices: one that fails the tone gate is left out (M10), and each keeps a seed only by the live
 * place rule (lib/voice-receipt attachSeed): same topic, and the seed's place named in its words or
 * Where. The export matched a voice to its seed but gave it a Where picked at random, so a voice
 * matched to a seed on its own topic, whose words name no other place, takes the seed's place as
 * its Where (and its simulated area). Any other voice joins the one seed on its topic that was
 * growing then and whose place it names, or none (H1).
 */
function obeyLiveVoiceRules(voices: Voice[], seeds: Seed[]): Voice[] {
  const kept = voices.filter((voice) => !offTone(spoken(voice.text)));
  const names = (seed: Seed, said: string) => {
    const place = seedPlace(seed);
    return place ? namesPlace(said, place) : false;
  };
  for (const voice of kept) {
    const words = spoken(voice.text);
    const own = seeds.find((seed) => seed.id === voice.seedId);
    const place = own ? seedPlace(own) : null;
    if (own && place && own.topicId === voice.topicId && !KNOWN_PLACES.some((other) => other !== place && namesPlace(words, other))) {
      if (!namesPlace(`${words} ${voice.where ?? ""}`, place)) {
        voice.where = place;
        if (voice.area) voice.area = simulatedArea(voice.id, place);
      }
      continue;
    }
    const said = `${words} ${voice.where ?? ""}`;
    const named = seeds.filter((seed) => seed.topicId === voice.topicId && growingAt(seed, voice.createdAt) && names(seed, said));
    voice.seedId = named.length === 1 ? named[0].id : undefined;
  }
  return kept;
}

/** History lines and milestone notes in plain words; one that still fails the tone gate is dropped (the outcome sentence shows instead). */
function obeyToneGate(seed: Seed): void {
  for (const entry of seed.history) {
    const text = plainWords(entry.text);
    entry.text = offTone(text) ? (entry.kind === "step" ? "" : FIXED_LINE[entry.kind]) : text;
  }
  for (const milestone of seed.milestones ?? []) {
    const note = milestone.note ? plainWords(milestone.note) : undefined;
    milestone.note = note && !offTone(note) ? note : undefined;
  }
}

const FIXED_LINE: Record<HistoryKind, string> = {
  planted: "Planted.",
  step: "",
  fallow: "Resting for now.",
  woke: "Growing again.",
  harvest: "",
  replant: "Replanted. The earlier story stays.",
};

/**
 * Milestones: live, only Worked marks a milestone done; Partly and Didn't leave it in progress
 * (lib/milestones recordOutcome), so DONE never sits beside "This step didn't work" (M1).
 * The last such milestone of a seed that was not harvested is the one in progress, and nothing is
 * proposed after it. An earlier one was reshaped and the work went on: its attempt stays in the
 * history, under its title, and it leaves the path.
 */
function obeyMilestoneRules(seed: Seed): void {
  const list = seed.milestones ?? [];
  let lastDone = -1;
  list.forEach((item, index) => {
    if (item.status === "done") lastDone = index;
  });
  const kept: Milestone[] = [];
  list.forEach((item, index) => {
    if (item.status !== "done" || !item.outcome || item.outcome === "worked") {
      kept.push(item);
      return;
    }
    if (index === lastDone && seed.stage !== "harvest") {
      item.status = "now";
      kept.push(item);
      return;
    }
    const attempt = seed.history.find((entry) => entry.id === `${item.id}-happened`);
    if (attempt) attempt.title = item.title;
  });
  const inProgress = kept.some((item) => item.status === "now");
  seed.milestones = kept.filter((item) => !(inProgress && item.status === "proposed"));
  seed.milestones.forEach((item, index) => {
    item.n = index + 1;
  });
}

function seedOverlapsYear(seed: Seed): boolean {
  if (seed.createdAt >= WINDOW_START && seed.createdAt <= HISTORY_CUTOFF) return true;
  if (seed.stage !== "harvest" && !seed.closed) return true;
  if (seed.history.some((entry) => entry.at >= WINDOW_START && entry.at <= HISTORY_CUTOFF)) return true;
  return (seed.milestones ?? []).some((milestone) => typeof milestone.at === "number" && milestone.at >= WINDOW_START && milestone.at <= HISTORY_CUTOFF);
}

function trimSeedToYear(seed: Seed): void {
  seed.history = seed.history.filter((entry) => entry.at >= WINDOW_START && entry.at <= HISTORY_CUTOFF);
  if (!seed.history.some((entry) => entry.kind === "planted")) {
    seed.history.unshift({
      id: `${seed.id}-planted-year`,
      at: Math.max(seed.createdAt, WINDOW_START),
      kind: "planted",
      text: `Planted. Harvest when: ${seed.winLine}`,
    });
  }
  seed.milestones = (seed.milestones ?? []).filter((milestone) => {
    if (milestone.status !== "done") return true;
    if (typeof milestone.at !== "number") return true;
    return milestone.at >= WINDOW_START && milestone.at <= HISTORY_CUTOFF;
  });
  obeyMilestoneRules(seed);
  const status = seed.stage === "harvest" ? "harvested" : seed.closed || "active";
  seed.stage = stageFromMilestones(status, seed.milestones);
}

function brainSeed(row: unknown, index: number, now: number): Seed | null {
  const item = asRecord(row);
  if (!item) return null;
  const name = pickString(item, ["title", "name"]);
  if (!name) return null;
  const topicId = canonicalTopic(pickString(item, ["topic", "topicId"]), name);
  const status = pickString(item, ["status"]).toLowerCase();
  const closed = status === "partial" ? "partial" : status === "failed" ? "failed" : status === "abandoned" ? "abandoned" : undefined;
  const started = pickTime(item, ["started", "createdAt"], Date.UTC(2024, 0, 8));
  const line = pickString(item, ["harvest_goal", "win_line", "winLine"], name);
  const milestones = v2Milestones(item.milestones, pickString(item, ["id"], `import-seed-${index}`));
  const history: HistoryEntry[] = [
    { id: `b-${index}-planted`, at: Math.min(started, HISTORY_CUTOFF), kind: "planted", text: `Planted. Harvest when: ${line}` },
  ];
  for (const milestone of milestones) {
    if (milestone.status !== "done" || !milestone.at || milestone.at > HISTORY_CUTOFF) continue;
    history.push({
      id: `${milestone.id}-happened`,
      at: milestone.at,
      kind: "step",
      /* No note: the outcome sentence shows ("This step worked."), never a repeat of the title. */
      text: milestone.note || "",
      outcome: milestone.outcome,
    });
  }
  const fallow = asRecord(item.fallow);
  let fallowUntil: number | null = null;
  let fallowNote: string | undefined;
  if (fallow) {
    fallowNote = pickString(fallow, ["why", "note"]);
    const end = pickTime(fallow, ["end"], 0);
    const fallowAt = pickTime(fallow, ["start"], started);
    if (fallowAt <= HISTORY_CUTOFF) history.push({ id: `b-${index}-fallow`, at: fallowAt, kind: "fallow", text: fallowNote || "Rested." });
    if (end > now && !closed) fallowUntil = end;
  }
  const replant = asRecord(item.replant);
  if (replant) {
    history.push({
      id: `b-${index}-replant`,
      at: Math.min(started, HISTORY_CUTOFF),
      kind: "replant",
      text: pickString(replant, ["why", "note"], "Replanted."),
    });
  }
  if (status === "harvested") history.push({ id: `b-${index}-harvest`, at: history.at(-1)?.at ?? started, kind: "harvest", text: line });
  const area = placeLabel(pickString(item, ["area"]));
  const seed: Seed = {
    id: pickString(item, ["id"], `import-seed-${index}`),
    topicId,
    name,
    summary: area ? `${area}. ${line}` : line,
    winLine: line,
    goal: { ...goalFromLine(topicId, line), line, measure: line },
    milestones,
    stage: stageFromMilestones(status, milestones),
    need: "hands",
    helpers: [],
    story: status === "harvested" || closed ? line : undefined,
    closed,
    fallowUntil,
    fallowNote,
    history: history.sort((a, b) => a.at - b.at),
    createdAt: Math.min(started, HISTORY_CUTOFF),
  };
  return seed;
}

function v2Milestones(raw: unknown, seedId: string): Milestone[] {
  const rows = asArray(raw).map((entry) => asRecord(entry)).filter((entry): entry is Loose => Boolean(entry));
  rows.sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));
  let proposed = false;
  return rows.map((row, index) => {
    const marked = row.steward_marked_done === true;
    const approved = row.steward_approved === true;
    let status: Milestone["status"] = "next";
    if (marked) status = "done";
    else if (approved) status = "now";
    else if (!proposed) {
      status = "proposed";
      proposed = true;
    }
    const n = typeof row.order === "number" ? row.order : index + 1;
    const id = `${seedId}-${pickString(row, ["id"], `m${n}`)}`;
    const completed = pickTime(row, ["completed"], 0);
    const started = pickTime(row, ["started"], 0);
    const origin = pickString(row, ["origin"]) === "steward_edited" ? "steward_edited" : "ai_proposed";
    return {
      id,
      n,
      title: plainWords(pickString(row, ["name", "title"], `Milestone ${n}`)),
      status,
      origin,
      tasks: v2Tasks(row.tasks, id),
      at: completed || started || undefined,
      outcome: marked ? normalizeOutcome(pickString(row, ["outcome"])) : undefined,
      note: plainWords(pickString(row, ["what_happened", "note"])) || undefined,
    };
  });
}

function v2Tasks(raw: unknown, milestoneId: string): MilestoneTask[] {
  return asArray(raw).map((entry, index) => {
    const task = asRecord(entry);
    const title = task ? pickString(task, ["name", "title"], "Task") : "Task";
    const names = task && Array.isArray(task.signups) ? task.signups.filter((name): name is string => typeof name === "string") : [];
    const effortName = (task ? pickString(task, ["effort"]) : "").toLowerCase();
    const effort = effortName === "easy" ? "easy" : effortName === "bigger" ? "bigger" : "medium";
    const finished = task?.done === true;
    return {
      id: `${milestoneId}-${task ? pickString(task, ["id"], `t${index}`) : `t${index}`}`,
      title: plainWords(title),
      effort,
      goal: Math.max(1, names.length),
      unit: "people",
      done: names.length,
      finished,
      tacticId: /letter|report|follow-up|follow up/.test(title.toLowerCase())
        ? "written-request"
        : /meeting|attend|hall/.test(title.toLowerCase())
          ? "community-meeting"
          : /delegat|councillor|office/.test(title.toLowerCase())
            ? "ward-meeting-request"
            : "record-the-dates",
      signups: names.map((nickname, signupIndex) => ({
        id: `${milestoneId}-s${index}-${signupIndex}`,
        nickname,
        at: 0,
      })),
    };
  });
}

function brainVoice(row: unknown, index: number, now: number): Voice | null {
  const item = asRecord(row);
  if (!item) return null;
  const text = pickString(item, ["text", "body"]);
  if (!text) return null;
  const topicId = canonicalTopic(pickString(item, ["topic", "topicId"]), text);
  const at = pickTime(item, ["date", "createdAt"], now);
  return {
    id: pickString(item, ["id"], `import-voice-${index}`),
    text,
    topicId,
    seedId: pickString(item, ["matched_seed", "seedId"]) || undefined,
    photo: item.has_photo === true ? PHOTO[topicId] : undefined,
    /* SIMULATED rough area for the steward map (lib/demo-areas.ts). The export has none. */
    area: item.has_photo === true ? simulatedArea(pickString(item, ["id"], `import-voice-${index}`), placeLabel(pickString(item, ["area", "where"]))) : undefined,
    where: placeLabel(pickString(item, ["area", "where"])) || undefined,
    when: prettyWhen(pickString(item, ["date"])) || undefined,
    createdAt: Math.min(at, HISTORY_CUTOFF),
  };
}

function brainStage(status: string, stages: Loose[]): Stage {
  if (status === "harvested" || status === "won") return "harvest";
  const names = stages.map((entry) => pickString(entry, ["stage"])).filter((name) => name && name !== "harvest");
  const last = names[names.length - 1];
  if (last === "plant" || last === "sprout" || last === "seed") return last;
  return "sprout";
}

function normalizeVoice(row: unknown, index: number, now: number): Voice | null {
  const item = asRecord(row);
  if (!item) return null;
  const text = pickString(item, ["text", "body", "quote", "voice", "content"]);
  if (!text) return null;
  const topicHint = pickString(item, ["topicId", "topic", "issue", "issueId", "tag"]);
  const topicId = TOPICS.some((topic) => topic.id === topicHint) ? topicHint : matchTopic(`${topicHint} ${text}`);
  return {
    id: pickString(item, ["id"], `import-voice-${index}`),
    text,
    topicId,
    seedId: pickString(item, ["seedId", "seed"]) || undefined,
    photo: pickString(item, ["photo", "image", "picture"]) || undefined,
    where: pickString(item, ["where", "place", "location"]) || undefined,
    when: pickString(item, ["when", "whenLabel"]) || undefined,
    createdAt: pickTime(item, ["createdAt", "at", "date", "time"], now - index * 86400000),
  };
}

function normalizeSeed(row: unknown, index: number, now: number): Seed | null {
  const item = asRecord(row);
  if (!item) return null;
  const name = pickString(item, ["name", "title"]);
  if (!name) return null;
  const topicHint = pickString(item, ["topicId", "topic", "issue", "issueId"]);
  const topicId = TOPICS.some((topic) => topic.id === topicHint) ? topicHint : matchTopic(`${topicHint} ${name}`);
  const status = pickString(item, ["status", "closed", "state"]).toLowerCase();
  const stage = normalizeStage(pickString(item, ["stage", "status", "state"]), status);
  const closed = normalizeClosed(status, pickString(item, ["closed"]));
  const history = asArray(item.history ?? item.steps ?? item.events ?? item.timeline)
    .map((entry, entryIndex) => normalizeHistoryEntry(entry, index, entryIndex))
    .filter((entry): entry is HistoryEntry => Boolean(entry));
  const createdAt = pickTime(item, ["createdAt", "plantedAt", "planted", "at", "date"], history[0]?.at ?? now);
  if (!history.length) {
    history.push({ id: `import-${index}-planted`, at: createdAt, kind: "planted", text: `Planted. ${name}` });
  }
  const action = asRecord(item.action);
  const fallowUntil = pickTime(item, ["fallowUntil", "restUntil", "wakeAt"], 0);
  const seed: Seed = {
    id: pickString(item, ["id"], `import-seed-${index}`),
    topicId,
    name,
    summary: pickString(item, ["summary", "line", "description"], name),
    winLine: pickString(item, ["winLine", "win", "harvest", "harvestLine"], name),
    stage,
    need: pickString(item, ["need"]) === "voice" ? "voice" : "hands",
    helpers: asArray(item.helpers).map((helper, helperIndex) => {
      const person = asRecord(helper);
      return {
        id: pickString(person ?? {}, ["id"], `import-${index}-h${helperIndex}`),
        nickname: pickString(person ?? {}, ["nickname", "name"], "Neighbour"),
        kind: pickString(person ?? {}, ["kind"]) === "posted" ? "posted" as const : "help" as const,
        createdAt: pickTime(person ?? {}, ["createdAt", "at"], createdAt),
      };
    }),
    story: pickString(item, ["story", "result"]) || undefined,
    closed,
    fallowUntil: fallowUntil > 0 ? fallowUntil : null,
    fallowNote: pickString(item, ["fallowNote", "restNote"]) || undefined,
    milestones: [],
    history,
    createdAt,
  };
  if (action) {
    const text = pickString(action, ["text", "step", "title"]);
    if (text) {
      seed.action = {
        tacticId: pickString(action, ["tacticId", "tactic"], "written-request"),
        text,
        draft: pickString(action, ["draft"], text),
      };
    }
  }
  return seed;
}

function normalizeHistoryEntry(row: unknown, seedIndex: number, index: number): HistoryEntry | null {
  const item = asRecord(row);
  if (!item) return null;
  const text = pickString(item, ["text", "note", "what", "summary", "body"]);
  if (!text) return null;
  return {
    id: pickString(item, ["id"], `import-${seedIndex}-e${index}`),
    at: pickTime(item, ["at", "date", "createdAt", "when"], Date.UTC(2024, 0, 15)),
    kind: normalizeKind(pickString(item, ["kind", "type", "event"])),
    text,
    outcome: normalizeOutcome(pickString(item, ["outcome", "result"])),
  };
}

function normalizeLesson(row: unknown, index: number): Lesson | null {
  const item = asRecord(row);
  if (!item) return null;
  const summary = pickString(item, ["summary", "text", "note"]);
  if (!summary) return null;
  return {
    id: pickString(item, ["id"], `import-lesson-${index}`),
    tacticId: pickString(item, ["tacticId", "tactic"], "written-request"),
    seedId: pickString(item, ["seedId", "seed"], ""),
    outcome: normalizeOutcome(pickString(item, ["outcome", "result"])) ?? "partly",
    note: pickString(item, ["note", "text"], summary),
    summary,
    createdAt: pickTime(item, ["createdAt", "at", "date"], Date.UTC(2024, 0, 15)),
  };
}

function normalizeHandover(value: unknown): Handover | undefined {
  const item = asRecord(value);
  if (!item) return undefined;
  const from = pickString(item, ["from", "previous", "oldSteward"]);
  const to = pickString(item, ["to", "next", "steward"]);
  if (!from && !to) return undefined;
  return {
    at: pickTime(item, ["at", "date"], Date.UTC(2025, 2, 2)),
    from: from || "The previous steward",
    to: to || "Pastor Tendai",
    note: pickString(item, ["note", "text"], "The church key was handed on."),
  };
}

function normalizeStage(value: string, status: string): Stage {
  const token = `${value} ${status}`.toLowerCase();
  if (/(harvest|won|win|done|complete)/.test(token)) return "harvest";
  if (/(plant|mature|growing)/.test(token) && !/planted/.test(token)) return "plant";
  if (/sprout|partial|rest|fallow/.test(token)) return "sprout";
  return "seed";
}

function normalizeClosed(status: string, closed: string): Seed["closed"] {
  const token = `${status} ${closed}`.toLowerCase();
  if (/abandon|dropped|set down/.test(token)) return "abandoned";
  if (/partial|incomplete|stalled/.test(token)) return "partial";
  return undefined;
}

function normalizeKind(value: string): HistoryKind {
  const token = value.toLowerCase();
  if (token.includes("harvest") || token.includes("win")) return "harvest";
  if (token.includes("replant")) return "replant";
  if (token.includes("fallow") || token.includes("rest")) return "fallow";
  if (token.includes("woke") || token.includes("wake")) return "woke";
  if (token.includes("plant")) return "planted";
  return "step";
}

function normalizeOutcome(value: string): Outcome | undefined {
  const token = value.toLowerCase();
  if (!token) return undefined;
  if (token.includes("didn") || token.includes("did not") || token.includes("fail") || token === "no") return "didnt";
  if (token.includes("part")) return "partly";
  if (token.includes("work") || token.includes("yes") || token.includes("success")) return "worked";
  return undefined;
}

function asRecord(value: unknown): Loose | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Loose;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function pickString(obj: Loose, keys: string[], fallback = ""): string {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number") return String(value);
  }
  return fallback;
}

function pickTime(obj: Loose, keys: string[], fallback: number): number {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === "number" && value > 1_000_000_000_000) return value;
    if (typeof value === "string" && value.trim()) {
      const parsed = Date.parse(value);
      if (!Number.isNaN(parsed)) return parsed;
    }
  }
  return fallback;
}
