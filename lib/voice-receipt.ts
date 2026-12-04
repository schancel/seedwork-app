import { isClosed, spoken, type Cause, type Church, type Seed, type Voice } from "./domain";
import { topicById } from "./topics";
import type { VoiceResponseInit } from "./voice-wire";

function growing(item: Seed, now: number): boolean {
  return item.stage !== "harvest" && !isClosed(item) && !(typeof item.fallowUntil === "number" && item.fallowUntil > now);
}

/**
 * The church as one reader sees it: a visitor's demo plants only for a demo pastor session.
 * The neighbour view and the voice route both read seeds through this, so they cannot disagree.
 */
export function visibleTo<C extends Pick<Church, "seeds">>(church: C, visitorPlants: boolean): C {
  return visitorPlants ? church : { ...church, seeds: church.seeds.filter((seed) => !seed.visitorPlant) };
}

/** The growing seeds on a topic. */
export function liveSeeds(church: Church, topicId: string, now = Date.now()): Seed[] {
  return church.seeds.filter((item) => item.topicId === topicId && growing(item, now));
}

/** The place a seed is about, when its summary starts with one ("Budiriro. The broken sewer…"). */
export function seedPlace(seed: Pick<Seed, "summary">): string | null {
  const head = /^([A-Z][\p{L}'-]*(?: [A-Z][\p{L}'-]*){0,2})\. /u.exec(seed.summary.trim());
  return head ? head[1] : null;
}

/**
 * Who sent a voice, for counting people rather than sends: the phone's hashed key when it sent one,
 * otherwise the C10 unit (the same sentence on the same day counts once), so an older voice with no
 * key is never merged with a different one.
 */
export function senderOf(voice: Pick<Voice, "sender" | "text" | "createdAt">): string {
  return voice.sender ? `phone:${voice.sender}` : `said:${spoken(voice.text).trim().toLowerCase()}|${new Date(voice.createdAt).toISOString().slice(0, 10)}`;
}

/** How many other people raised these voices: distinct senders, the sender's own phone left out. Repeat sends add 0. */
export function othersAmong(voices: readonly Pick<Voice, "sender" | "text" | "createdAt">[], sender?: string): number {
  const mine = sender ? `phone:${sender}` : null;
  const people = new Set(voices.map(senderOf));
  if (mine) people.delete(mine);
  return Math.max(0, people.size - (mine ? 0 : 1));
}

const sameSuburb = (a: string | null | undefined, b: string | null | undefined) =>
  Boolean(a && b && a.trim().replace(/\s+\d{1,2}[A-Za-z]?$/, "").toLowerCase() === b.trim().replace(/\s+\d{1,2}[A-Za-z]?$/, "").toLowerCase());

export type SeedQuery = {
  /** The suburb the work is about. */
  place?: string | null;
  /** Topics it covers: a seed on any of them at this place is the same work. */
  topics: readonly string[];
  /** A confirmed cause: the seed started from it is always the same work. */
  causeId?: string;
};

/**
 * The growing seeds that already are this work: started from this cause, or on one of these topics
 * with this place. "Which seed is this?" has this one answer for a neighbour's voice (attachSeed), the
 * cause card ("Open the work") and Start the work (the plant op refuses a second seed). Round 3, H2.
 */
export function seedsFor(church: Pick<Church, "seeds">, query: SeedQuery, now = Date.now()): Seed[] {
  return church.seeds.filter(
    (seed) => growing(seed, now) && ((query.causeId !== undefined && seed.causeId === query.causeId) || (query.topics.includes(seed.topicId) && sameSuburb(seedPlace(seed), query.place))),
  );
}

/**
 * A voice that can speak to whether this seed is finished: one that joined it, or one on its topic
 * from its place (a seed with no place: its topic). "Recent voices to check" uses this, so Hatfield's
 * harvest never lists Waterfalls quotes (round 3, L9).
 */
export function harvestVoice(seed: Pick<Seed, "id" | "topicId" | "summary">, voice: Pick<Voice, "seedId" | "topicId" | "text" | "where">): boolean {
  if (voice.seedId === seed.id) return true;
  if (voice.seedId || voice.topicId !== seed.topicId) return false;
  const place = seedPlace(seed);
  return place ? namesPlace(`${voice.text} ${voice.where ?? ""}`, place) : true;
}

/** The topic most of a cause's linked voices are on: the topic a seed planted from it gets. */
export function causeTopic(church: Pick<Church, "voices">, causeId: string): string | undefined {
  const counts = new Map<string, number>();
  for (const voice of church.voices) if (voice.causeId === causeId) counts.set(voice.topicId, (counts.get(voice.topicId) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** What a cause is as work: its place, its main symptom topic and its linked voices' topic, and itself. */
export function causeQuery(church: Pick<Church, "voices">, cause: Pick<Cause, "id" | "place" | "topics">): SeedQuery {
  const topics = [cause.topics?.[0], causeTopic(church, cause.id)].filter((topic): topic is string => Boolean(topic));
  return { place: cause.place, topics: [...new Set(topics)], causeId: cause.id };
}

/** The open seed a cause's work already is, if any: the card offers "Open the work", never a second seed. */
export function causeWork(church: Pick<Church, "voices" | "seeds">, cause: Pick<Cause, "id" | "place" | "topics">, now = Date.now()): Seed | undefined {
  return seedFor(church, causeQuery(church, cause), now);
}

/** The one open seed for this work, or none when there is none or more than one (a wrong seed is worse than none). The cause's own seed wins. */
export function seedFor(church: Pick<Church, "seeds">, query: SeedQuery, now = Date.now()): Seed | undefined {
  const seeds = seedsFor(church, query, now);
  const own = query.causeId ? seeds.filter((seed) => seed.causeId === query.causeId) : [];
  if (own.length === 1) return own[0];
  return seeds.length === 1 ? seeds[0] : undefined;
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Whether a neighbour named this place, as a whole word, case ignored. A Shona or Ndebele
 * locative prefix counts ("kuMabvuku", "paBudiriro", "eMbare"), a longer word does not.
 */
export function namesPlace(said: string, place: string): boolean {
  const pattern = new RegExp(`(^|[^\\p{L}])(ku|mu|pa|kwa|e|o)?${escape(place).replace(/ /g, "\\s+")}(?![\\p{L}])`, "iu");
  return pattern.test(said);
}

/**
 * The seed a new voice joins, or none. Only when the topic is confident, and the neighbour named
 * the seed's place in the words or in Where. A seed with no recorded place takes the voice only
 * when it is the one growing seed on that topic. Anything else is heard, not attached: a wrong
 * seed named back to the neighbour as fact is worse than no seed.
 */
export function attachSeed(church: Church, topicId: string, confident: boolean, said: string, now = Date.now(), causeId?: string): Seed | undefined {
  const byTopic = confident ? attachByTopic(church, topicId, said, now) : undefined;
  return byTopic ?? (causeId ? attachByCause(church, causeId, said, now) : undefined);
}

/**
 * C14: through a confirmed cause, a voice on another topic joins the work started from it
 * (a water voice joins a power-cause seed), only while the work grows and only when the
 * neighbour named the cause's place. The round-1 place gate stands.
 */
export function attachByCause(church: Church, causeId: string, said: string, now = Date.now()): Seed | undefined {
  const cause = church.causes?.find((item) => item.id === causeId);
  if (!cause || cause.status !== "confirmed" || !namesPlace(said, cause.place)) return undefined;
  return causeWork(church, cause, now);
}

function attachByTopic(church: Church, topicId: string, said: string, now: number): Seed | undefined {
  const seeds = liveSeeds(church, topicId, now);
  /* Each place a growing seed on this topic has, that the neighbour named, asks seedFor for its one seed. */
  const places = [...new Set(seeds.map(seedPlace).filter((place): place is string => Boolean(place && namesPlace(said, place))))];
  const named = places.flatMap((place) => seedsFor(church, { place, topics: [topicId] }, now));
  if (named.length === 1) return named[0];
  if (named.length > 1) return undefined;
  return seeds.length === 1 && !seedPlace(seeds[0]) ? seeds[0] : undefined;
}

/**
 * What the sender sees after a voice is saved: the seed only if the voice was attached to it.
 * The same shape whether or not the photo was sent before: `duplicate` is never set, so the
 * receipt cannot tell anyone that this photo is already in the church's record.
 */
export function receiptFields(church: Church, topicId: string, seedId?: string, causeId?: string, sender?: string): VoiceResponseInit {
  const seed = seedId ? church.seeds.find((item) => item.id === seedId) : undefined;
  // Only the voices on this seed: "you and N others raised this" must mean this problem, not the whole topic.
  // Others are people (distinct phones), so the same phone sending three times adds no one.
  const voices = seed ? church.voices.filter((item) => item.seedId === seed.id) : [];
  const others = seed ? othersAmong(voices, sender) : 0;
  return {
    topicId,
    topicTitle: topicById(topicId).title,
    seedId: seed?.id,
    seedName: seed?.name,
    neighbours: seed ? others + 1 : 0,
    others,
    ...(seed ? {} : causeLine(church, causeId, sender)),
  };
}

/**
 * C15 / G2: a voice that joined the work shows only the seed line. Otherwise, a voice linked to a
 * confirmed cause hears how many others may share it (C10 unit, never zero). A proposed link adds nothing.
 */
function causeLine(church: Church, causeId?: string, sender?: string): { causeOthers?: number } {
  const cause = causeId ? church.causes?.find((item) => item.id === causeId) : undefined;
  if (!cause || cause.status !== "confirmed") return {};
  const others = othersAmong(church.voices.filter((item) => item.causeId === cause.id), sender);
  return others > 0 ? { causeOthers: others } : {};
}

/**
 * Planting: the topic's voices that are in no seed yet join the new seed, by the same place rule
 * as attachSeed. A seed with a place takes the voices that name it; a seed with no place takes
 * them only when it is the one growing seed on the topic. So the receipt, the pastor and the
 * neighbours count the same voices from the first day (round 2, H1). Returns how many joined.
 */
export function adoptVoices(church: Church, seed: Seed, now = Date.now()): number {
  const place = seedPlace(seed);
  if (!place && liveSeeds(church, seed.topicId, now).length !== 1) return 0;
  let joined = 0;
  for (const voice of church.voices) {
    if (voice.seedId || voice.topicId !== seed.topicId) continue;
    if (place && !namesPlace(`${voice.text} ${voice.where ?? ""}`, place)) continue;
    voice.seedId = seed.id;
    joined += 1;
  }
  return joined;
}
