import { placeLabel, type Cause, type Church, type Voice } from "./domain";
import { raisedBy, voicesByTopic } from "./seed-facts";
import { guessTopic } from "./topics";
import { namesPlace, seedPlace } from "./voice-receipt";

/**
 * Root causes: the parts the browser also needs (no brain bundle here).
 * The brain proposes ("possible shared cause"); the pastor confirms ("likely cause") or rejects.
 * docs/concepts/root-causes-impcd.md, final ledger C1–C24.
 */

/**
 * Words a cause name must never carry (C24): acts, actors, reasons, blame, diseases, money, parties
 * and officials. Matched at the start of a word, so "fund" catches "funding" but not "refund".
 */
export const BANNED = [
  "vandal",
  "theft",
  "thie",
  "steal",
  "stole",
  "loot",
  "sabotag",
  "illegal",
  "unlawful",
  "corrupt",
  "brib",
  "mismanag",
  "neglect",
  "negligen",
  "incompeten",
  "fund",
  "budget",
  "money",
  "party",
  "parties",
  "zanu",
  "ccc",
  "mdc",
  "councillor",
  "minister",
  "official",
  "politic",
  "government",
  "cholera",
  "typhoid",
  "outbreak",
  "disease",
  "epidemic",
  "dumping",
  "dumped",
  "blame",
  "greed",
  "chemicals",
];

const BANNED_RE = new RegExp(`(^|[^\\p{L}])(${BANNED.join("|")})`, "iu");

/** Words that accuse someone. Never allowed in any text that can reach neighbours (seed names, milestone names, causes). */
const ACCUSE_RE = /(^|[^\p{L}])(vandal|theft|thie|steal|stole|loot|sabotag|illegal|unlawful|corrupt|brib|mismanag|neglect|negligen|incompeten|greed|blame|embezzl|fraud|crook|criminal)/iu;
export function accuses(text: string): boolean {
  return ACCUSE_RE.test(text);
}

/** True when the text is free of every banned word. */
export function lintName(text: string): boolean {
  return !BANNED_RE.test(text);
}

const PLACE_SHAPE = /^[A-Z][\p{L}'-]*(?: [A-Z][\p{L}'-]*){0,2}(?: \d{1,2}[A-Za-z]?)?$/u;
const SECTION = /\s+\d{1,2}[A-Za-z]?$/;

/**
 * One suburb: one to three words, each starting with a capital letter (the shape seedPlace reads),
 * with an optional section number as neighbours write it ("Kuwadzana 2", "Budiriro 5", "Glen View 1").
 */
export function placeShapeOk(text: string): boolean {
  return PLACE_SHAPE.test(text.trim());
}

/** The suburb without its section number: places are matched by suburb everywhere (cleanPlace does the same). */
export function suburbOf(text: string): string {
  return text.trim().replace(SECTION, "");
}

/**
 * The typed answers to "Look for a shared cause", each with its own message (round 3, M2): a new
 * possible cause, one already listed (named, its row scrolled to and marked), or none.
 * test/causes.test.ts checks every value has a message in every language.
 */
export const LOOK_OUTCOMES = ["new", "existing", "none"] as const;
export type LookOutcome = (typeof LOOK_OUTCOMES)[number];
export const LOOK_MESSAGES = {
  new: "pastor.causes.found",
  existing: "pastor.causes.already",
  none: "pastor.causes.none",
} as const satisfies Record<LookOutcome, string>;

/** Catalogue types a person reviewed as a direct health risk; the tag shows only for these (round 3, L2). */
export const HEALTH_REVIEWED: ReadonlySet<string> = new Set(["sewer-blocked", "sewer-burst", "water-main-burst", "pump-station-no-power"]);

export function healthRisk(cause: Pick<Cause, "typeId">): boolean {
  return Boolean(cause.typeId && HEALTH_REVIEWED.has(cause.typeId));
}

/** The cause in the reader's language: catalogue text (DRAFT) when there is one, otherwise the stored name. */
export function causeText(cause: Pick<Cause, "name" | "place" | "howToCheck" | "local">, locale: string, nameFor: (vars: { thing: string; state: string; place: string }) => string): { name: string; howToCheck?: string } {
  const local = locale === "sn" || locale === "nd" ? cause.local?.[locale] : undefined;
  /* A name the pastor wrote is shown with its suburb when it does not say it (round 4, L2), so the same name in two places reads apart. */
  const named = namesPlace(cause.name, cause.place) ? cause.name : `${cause.name} · ${cause.place}`;
  if (!local?.thing || !local.state) return { name: named, howToCheck: cause.howToCheck };
  return { name: nameFor({ thing: local.thing, state: local.state, place: cause.place }), howToCheck: local.howToCheck || cause.howToCheck };
}

/** Whole cities, never a place for a cause: a city-wide "place" would merge voices 20 km apart (R1). */
export const CITY_NAMES = new Set(["harare", "bulawayo", "chitungwiza", "mutare", "gweru", "kwekwe", "masvingo", "zimbabwe"]);

export function liveCauses(church: Pick<Church, "causes">): Cause[] {
  return (church.causes ?? []).filter((cause) => cause.status !== "rejected");
}

export function causeVoices(church: Pick<Church, "voices">, causeId: string): Voice[] {
  return church.voices.filter((voice) => voice.causeId === causeId);
}

/** The one window every cause count uses: card rows, headline, mentor line (round 3, M1). Labelled "in the last 30 days". */
export const CAUSE_WINDOW_DAYS = 30;

export type CauseRow = {
  cause: Cause;
  /** People (lib/seed-facts raisedBy), in the window: the same number for a proposed and a confirmed row. */
  count: number;
  /** Voices per topic, same window as count, largest first. */
  byTopic: { topicId: string; count: number }[];
  voices: Voice[];
};

export type Pareto = {
  confirmed: CauseRow[];
  /** Confirmed causes with at least one report in the window: the headline's "likely causes". */
  likely: number;
  proposed: CauseRow[];
  /** People (lib/seed-facts raisedBy), in the window: voices linked to a confirmed cause. */
  explained: number;
  /** People (lib/seed-facts raisedBy), in the window: every voice on every topic. */
  total: number;
  /** explained / total, 0 when there are no voices. */
  share: number;
};

/**
 * How many reports a cause has in the window (people: lib/seed-facts raisedBy), per topic, and the voices. The one count
 * for a cause on every surface: the proposed row, the confirmed row, the headline and the mentor line.
 */
export function causeCounts(church: Pick<Church, "voices">, cause: Cause, now = Date.now(), days = CAUSE_WINDOW_DAYS): CauseRow {
  const since = now - days * 86400000;
  return row(
    cause,
    church.voices.filter((voice) => voice.causeId === cause.id && voice.createdAt >= since && voice.createdAt <= now),
  );
}

function row(cause: Cause, voices: Voice[]): CauseRow {
  const topics = new Map<string, Voice[]>();
  for (const voice of voices) topics.set(voice.topicId, [...(topics.get(voice.topicId) ?? []), voice]);
  return {
    cause,
    count: raisedBy(voices),
    byTopic: [...topics.entries()].map(([topicId, rows]) => ({ topicId, count: raisedBy(rows) })).sort((a, b) => b.count - a.count),
    voices,
  };
}

/**
 * The Listening headline (C9–C11). Only confirmed causes enter X%. The numerator and the
 * denominator use the same unit over the same window. No top-N cut.
 */
export function pareto(church: Pick<Church, "voices" | "causes">, now = Date.now(), days = CAUSE_WINDOW_DAYS): Pareto {
  const since = now - days * 86400000;
  const window = church.voices.filter((voice) => voice.createdAt >= since && voice.createdAt <= now);
  const all = church.causes ?? [];
  const confirmedIds = new Set(all.filter((cause) => cause.status === "confirmed").map((cause) => cause.id));
  const confirmed = all
    .filter((cause) => cause.status === "confirmed")
    .map((cause) => causeCounts(church, cause, now, days))
    .sort((a, b) => b.count - a.count || a.cause.name.localeCompare(b.cause.name));
  const proposed = all
    .filter((cause) => cause.status === "proposed")
    .map((cause) => causeCounts(church, cause, now, days))
    /* "Shared" means at least two reports in the window; a single linked voice waits for a second. A reasoned one was asked for. */
    .filter((item) => item.count >= 2 || item.cause.origin === "reasoned")
    .sort((a, b) => b.count - a.count || b.cause.createdAt - a.cause.createdAt);
  const explained = raisedBy(window.filter((voice) => voice.causeId && confirmedIds.has(voice.causeId)));
  const total = raisedBy(window);
  /* A confirmed cause with no report in the window is listed, but is not "likely" in the headline (round 3, L12). */
  const likely = confirmed.filter((item) => item.count > 0).length;
  return { confirmed, likely, proposed, explained, total, share: total ? explained / total : 0 };
}

/** Whole percent for display; never rounds a non-zero share down to 0. */
export function percent(share: number): number {
  if (share <= 0) return 0;
  return Math.max(1, Math.round(share * 100));
}

const FUNCTION_WORDS = /(^|\s)(the|near|by|at|of|behind|next|to|opposite|outside|in|on|and|our|my)(\s|$)/i;

function titleCase(text: string): string {
  return text.replace(/(^|\s)(\p{Ll})/gu, (_, space: string, letter: string) => `${space}${letter.toUpperCase()}`);
}

/** A raw place value as a known place, or null: trailing section numbers dropped, cities, phrases and banned words left out. */
export function cleanPlace(raw: string | null | undefined): string | null {
  const text = placeLabel(raw ?? "")
    .replace(/\s+\d+[A-Za-z]?$/, "")
    .replace(/[.,;:]+$/, "")
    .trim();
  if (!text || FUNCTION_WORDS.test(text)) return null;
  /* Title-case only a value typed all in lower case ("glen view"); a mixed one must already fit the shape. */
  const place = text === text.toLowerCase() ? titleCase(text) : text;
  if (!placeShapeOk(place)) return null;
  if (CITY_NAMES.has(place.toLowerCase())) return null;
  /* G1 (reviser A, adopted): a Where value that hits the banned list never becomes a place in a template name. */
  if (!lintName(place)) return null;
  return place;
}

/**
 * Known places (C5): the church's suburb (never a whole city, so not the import default "Harare"),
 * the place of each seed, and the Where of each voice. A rough area is never turned into a suburb.
 */
export function knownPlaces(church: Pick<Church, "suburb" | "seeds" | "voices">): string[] {
  const seen = new Map<string, string>();
  const add = (raw: string | null | undefined) => {
    const place = cleanPlace(raw);
    if (place && !seen.has(place.toLowerCase())) seen.set(place.toLowerCase(), place);
  };
  add(church.suburb);
  for (const seed of church.seeds) add(seedPlace(seed));
  for (const voice of church.voices) add(voice.where);
  return [...seen.values()];
}

/** The one known place the words name, a place nested in a longer match counted once; otherwise null. */
export function namedPlace(said: string, places: string[]): string | null {
  const hits = places.filter((place) => namesPlace(said, place));
  const outer = hits.filter((place) => !hits.some((other) => other !== place && other.length > place.length && namesPlace(other, place)));
  return outer.length === 1 ? outer[0] : null;
}

/** What the voice route's words look like: the text and Where together. */
export function voiceSaid(voice: Pick<Voice, "text" | "where">): string {
  return `${voice.text} ${voice.where ?? ""}`.trim();
}

/** The topic most people raised about this place, in the whole record. Undefined when no voice names the place. */
export function placeTopic(church: Pick<Church, "voices">, place: string): string | undefined {
  const counts = voicesByTopic(church.voices.filter((voice) => namesPlace(voiceSaid(voice), place)));
  return Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
}

/**
 * The topic the card offers when the pastor names a cause (round 4, H3): the name read by the same
 * classifier a neighbour's voice goes through, when it is sure; otherwise the place's most-raised topic.
 * The pastor can change it; the create op requires one.
 */
export function causeTopicDefault(church: Pick<Church, "voices">, name: string, place: string): string | undefined {
  const guess = guessTopic(name);
  return guess.confident ? guess.topicId : placeTopic(church, place);
}

/** Voices in the last `days` that name this place in their words or Where. */
export function placeCluster(church: Pick<Church, "voices">, place: string, now = Date.now(), days = 30): Voice[] {
  const since = now - days * 86400000;
  return church.voices.filter((voice) => voice.createdAt >= since && voice.createdAt <= now && namesPlace(voiceSaid(voice), place));
}
