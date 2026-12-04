import { isClosed, type Church, type Seed } from "./domain";
import { topicById } from "./topics";
import type { VoiceResponseInit } from "./voice-wire";

function growing(item: Seed, now: number): boolean {
  return item.stage !== "harvest" && !isClosed(item) && !(typeof item.fallowUntil === "number" && item.fallowUntil > now);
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
export function attachSeed(church: Church, topicId: string, confident: boolean, said: string, now = Date.now()): Seed | undefined {
  if (!confident) return undefined;
  const seeds = liveSeeds(church, topicId, now);
  const named = seeds.filter((seed) => {
    const place = seedPlace(seed);
    return place ? namesPlace(said, place) : false;
  });
  if (named.length === 1) return named[0];
  if (named.length > 1) return undefined;
  return seeds.length === 1 && !seedPlace(seeds[0]) ? seeds[0] : undefined;
}

/**
 * What the sender sees after a voice is saved: the seed only if the voice was attached to it.
 * The same shape whether or not the photo was sent before: `duplicate` is never set, so the
 * receipt cannot tell anyone that this photo is already in the church's record.
 */
export function receiptFields(church: Church, topicId: string, seedId?: string): VoiceResponseInit {
  const seed = seedId ? church.seeds.find((item) => item.id === seedId) : undefined;
  // Only the voices on this seed: "you and N others raised this" must mean this problem, not the whole topic.
  const neighbours = seed ? church.voices.filter((item) => item.seedId === seed.id).length : 0;
  return {
    topicId,
    topicTitle: topicById(topicId).title,
    seedId: seed?.id,
    seedName: seed?.name,
    neighbours,
    others: Math.max(0, neighbours - 1),
  };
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
