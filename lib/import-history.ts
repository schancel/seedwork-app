/**
 * Loads simulated church history from the vendored copy at demo/history/export.json.
 * That file is the seedwork-brain bundle (schema in demo/history/SCHEMA.md).
 * It is not fetched at runtime. If it is missing or unreadable, the built-in
 * generator is the fallback. Field names from nearby schemas are still accepted.
 */
import fs from "node:fs";
import path from "node:path";
import type { Church, Handover, HistoryEntry, HistoryKind, Lesson, Outcome, Seed, Stage, Voice } from "./domain";
import { generateSimulatedChurch } from "./demo-history";
import { placeLabel, prettyWhen, stewardName } from "./domain";
import { backfillGoal } from "./harvest-goal";
import { TOPICS, canonicalTopic, matchTopic } from "./topics";

/** Demo history stops on 3 Dec 2026. Later bundle dates are not shown as if they happened. */
const HISTORY_CUTOFF = Date.UTC(2026, 11, 3, 23, 59, 59);

const ACTIVE_SHAPE: Record<string, { stage: Stage; need: "voice" | "hands" }> = {
  "hcc-2026-34-clean": { stage: "seed", need: "voice" },
  "hcc-2026-35-sewage": { stage: "plant", need: "hands" },
  "hcc-2026-36-ambulances": { stage: "sprout", need: "hands" },
  "hcc-2026-37-health": { stage: "sprout", need: "hands" },
  "hcc-2026-38-refuse": { stage: "plant", need: "hands" },
  "hcc-2026-39-roads": { stage: "seed", need: "hands" },
  "hcc-2026-40-electricity": { stage: "sprout", need: "hands" },
};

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
    const shape = ACTIVE_SHAPE[seed.id];
    if (shape && seed.stage !== "harvest" && !seed.closed) {
      seed.stage = shape.stage;
      seed.need = shape.need;
    }
  }
  const voicesByTopic = new Map<string, number>();
  for (const voice of voices) voicesByTopic.set(voice.topicId, (voicesByTopic.get(voice.topicId) ?? 0) + 1);
  const seedsByTopic = new Map<string, number>();
  for (const seed of seeds) seedsByTopic.set(seed.topicId, (seedsByTopic.get(seed.topicId) ?? 0) + 1);
  for (const seed of seeds) {
    const topicVoices = Math.max(1, voicesByTopic.get(seed.topicId) ?? 1);
    const share = Math.max(1, seedsByTopic.get(seed.topicId) ?? 1);
    seed.signups = Math.max(1, Math.min(Math.floor(topicVoices * 0.45), Math.round((topicVoices * 0.4) / share)));
    const goal = backfillGoal(seed);
    seed.goal = goal;
    seed.winLine = goal.line;
  }
}

const VENDORED = path.join(process.cwd(), "demo", "history", "export.json");

type Loose = Record<string, unknown>;

export function historyStamp(): string {
  try {
    if (fs.existsSync(VENDORED)) {
      const stat = fs.statSync(VENDORED);
      return `vendored:v6:${stat.size}:${stat.mtimeMs}`;
    }
  } catch {
    /* fall through */
  }
  return "builtin:3";
}

export function buildDemoChurch(now = Date.now()): Church {
  const loaded = readExport(now);
  return loaded ?? generateSimulatedChurch(now);
}

function readExport(now: number): Church | null {
  try {
    if (!fs.existsSync(VENDORED)) return null;
    const raw = JSON.parse(fs.readFileSync(VENDORED, "utf8")) as unknown;
    return normalizeHistory(raw, now);
  } catch {
    return null;
  }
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
    demoVersion: 3,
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
  const version = root.schema_version;
  const seeds = asArray(root.seeds);
  const first = asRecord(seeds[0]);
  const looksLikeBundle = (version === "1" || version === 1) && first && ("win_line" in first || "happened" in first);
  if (!looksLikeBundle) return null;

  const mappedSeeds = seeds.map((row, index) => brainSeed(row, index, now)).filter((seed): seed is Seed => Boolean(seed));
  const voices = asArray(root.voices).map((row, index) => brainVoice(row, index, now)).filter((voice): voice is Voice => Boolean(voice));
  if (!mappedSeeds.length && !voices.length) return null;
  presentGarden(mappedSeeds, voices);

  const period = asRecord(root.period) ?? {};
  const stewards = asArray(root.stewards).map((row) => asRecord(row)).filter((row): row is Loose => Boolean(row));
  const previous = stewards[0];
  const current = stewards[stewards.length - 1];
  return {
    id: "hills",
    name: pickString(root, ["church", "name"], "Hills Community Church"),
    pastorName: current ? stewardName(pickString(current, ["name"], "Steward")) : "Steward",
    suburb: pickString(root, ["place", "suburb"], "Harare"),
    pubkey: "",
    demo: true,
    simulated: root.simulated !== false,
    demoVersion: 3,
    since: pickTime(period, ["start"], Date.UTC(2024, 0, 8)),
    handover:
      previous && current && previous !== current
        ? {
            at: pickTime(current, ["from"], Date.UTC(2025, 2, 16)),
            from: stewardName(pickString(previous, ["name"], "Previous steward")),
            to: stewardName(pickString(current, ["name"], "Current steward")),
            note: "The church key was handed on.",
          }
        : undefined,
    topics: TOPICS,
    voices,
    seeds: mappedSeeds,
    lessons: [],
  };
}

function brainSeed(row: unknown, index: number, now: number): Seed | null {
  const item = asRecord(row);
  if (!item) return null;
  const name = pickString(item, ["title", "name"]);
  if (!name) return null;
  const topicId = canonicalTopic(pickString(item, ["topic", "topicId"]), name);
  const status = pickString(item, ["status"]).toLowerCase();
  const stages = asArray(item.stages).map((entry) => asRecord(entry)).filter((entry): entry is Loose => Boolean(entry));
  const stage = brainStage(status, stages);
  const closed = status === "partial" ? "partial" : status === "failed" ? "failed" : status === "abandoned" ? "abandoned" : undefined;
  const started = pickTime(item, ["started", "createdAt"], Date.UTC(2024, 0, 8));
  const history: HistoryEntry[] = [];
  const plan: string[] = [];
  const keep = (at: number) => at <= HISTORY_CUTOFF;
  stages.forEach((entry, entryIndex) => {
    const stageName = pickString(entry, ["stage"]);
    const text = pickString(entry, ["note"], stageName || "A stage");
    const at = pickTime(entry, ["date", "at"], started);
    if (!keep(at)) return;
    history.push({
      id: `b-${index}-stage-${entryIndex}`,
      at,
      kind: stageName === "harvest" ? "harvest" : stageName === "seed" ? "planted" : "step",
      text: stageName === "seed" ? `Planted. Harvest when: ${pickString(item, ["win_line", "winLine"], name)}` : text,
    });
  });
  asArray(item.steps).forEach((entry, entryIndex) => {
    const step = asRecord(entry);
    if (!step) return;
    const text = pickString(step, ["step", "text", "note"]);
    if (!text) return;
    plan.push(text);
    const at = pickTime(step, ["date", "at"], started);
    if (!keep(at)) return;
    history.push({ id: `b-${index}-step-${entryIndex}`, at, kind: "step", text });
  });
  asArray(item.happened).forEach((entry, entryIndex) => {
    const step = asRecord(entry);
    if (!step) return;
    const text = pickString(step, ["note", "text"]);
    if (!text) return;
    const at = pickTime(step, ["date", "at"], started);
    if (!keep(at)) return;
    history.push({
      id: `b-${index}-happened-${entryIndex}`,
      at,
      kind: "step",
      text,
      outcome: normalizeOutcome(pickString(step, ["result", "outcome"])),
    });
  });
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
    const replantAt = pickTime(replant, ["date", "at"], started);
    if (replantAt <= HISTORY_CUTOFF) {
      history.push({
        id: `b-${index}-replant`,
        at: replantAt,
        kind: "replant",
        text: pickString(replant, ["why", "note"], "Replanted."),
      });
    }
  }
  if (!history.length) history.push({ id: `b-${index}-planted`, at: started, kind: "planted", text: `Planted. ${name}` });
  const area = placeLabel(pickString(item, ["area"]));
  const winLine = pickString(item, ["win_line", "winLine"], name);
  const seed: Seed = {
    id: pickString(item, ["id"], `import-seed-${index}`),
    topicId,
    name,
    summary: area ? `${area}. ${winLine}` : winLine,
    winLine,
    stage: closed ? stage : status === "harvested" ? "harvest" : stage,
    need: "hands",
    signups: typeof item.cultivators === "number" ? item.cultivators : undefined,
    helpers: [],
    story: status === "harvested" ? winLine : closed ? pickString(item, ["win_line"], name) : undefined,
    closed,
    fallowUntil,
    fallowNote,
    plan,
    history: history.sort((a, b) => a.at - b.at),
    createdAt: Math.min(started, HISTORY_CUTOFF),
  };
  const next = plan.find((step) => !history.some((entry) => entry.text.toLowerCase().includes(step.toLowerCase())));
  if (!closed && seed.stage !== "harvest" && next) {
    seed.action = { tacticId: "written-request", text: next, draft: next };
  }
  return seed;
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
