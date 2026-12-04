import { loadFolder } from "./brain";
import { knownPlaces, namedPlace, voiceSaid } from "./cause-core";
import type { Cause, CauseText, Church, Voice } from "./domain";
import { newId } from "./ids";

export { cleanPlace, knownPlaces, namedPlace, placeCluster, voiceSaid } from "./cause-core";

/**
 * Root causes on the server: the hint catalogue (brain/causes), known places, and the
 * automatic per-voice proposal (C5). The pastor decides everything after a proposal.
 */

export type CauseType = {
  id: string;
  thing: string;
  state: string;
  topics: string[];
  keywords: string[];
  healthRisk: boolean;
  howToCheck: string;
  harvestWhen: string;
  care: string;
  /** chiShona and isiNdebele drafts of thing, state and how to check. */
  local: Record<"sn" | "nd", CauseText>;
};

const list = (value: string | undefined) =>
  (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

function section(body: string, heading: string): string {
  const match = new RegExp(`^## ${heading}\\s*\\n([^]*?)(?=^## |$(?![\\s\\S]))`, "m").exec(body);
  return match ? match[1].trim() : "";
}

let cached: CauseType[] | null = null;

/** The hint catalogue. Files without a thing (the README) are skipped. */
export function loadCauseTypes(): CauseType[] {
  if (cached) return cached;
  cached = loadFolder("causes")
    .filter((file) => file.data.thing && file.data.state)
    .map((file) => ({
      id: file.data.id || file.id,
      thing: file.data.thing,
      state: file.data.state,
      topics: list(file.data.topics),
      keywords: list(file.data.keywords).map((word) => word.toLowerCase()),
      healthRisk: /^yes/i.test(file.data.health_risk ?? ""),
      howToCheck: section(file.body, "How to check"),
      harvestWhen: section(file.body, "Harvest when"),
      care: section(file.body, "Care in the wording"),
      local: {
        sn: { thing: file.data.thing_sn ?? "", state: file.data.state_sn ?? "", howToCheck: section(file.body, "How to check \\(sn\\)") },
        nd: { thing: file.data.thing_nd ?? "", state: file.data.state_nd ?? "", howToCheck: section(file.body, "How to check \\(nd\\)") },
      },
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
  return cached;
}

export function causeType(id: string | null | undefined): CauseType | undefined {
  return id ? loadCauseTypes().find((type) => type.id === id) : undefined;
}

/** "{physical thing} {state} in {place}" (C21). */
export function nameFor(thing: string, state: string, place: string): string {
  return `${thing.trim()} ${state.trim()} in ${place.trim()}`;
}

/** The single best catalogue type for the words among types that list this topic, or null on no match or a tie. */
export function keywordType(said: string, topicId: string): string | null {
  const hay = said.toLowerCase();
  const scores = loadCauseTypes()
    .filter((type) => type.topics.includes(topicId))
    .map((type) => ({ id: type.id, score: type.keywords.reduce((sum, word) => sum + (hay.includes(word) ? 1 : 0), 0) }))
    .sort((a, b) => b.score - a.score);
  const [best, next] = scores;
  if (!best || best.score === 0 || best.score === next?.score) return null;
  return best.id;
}

const sameThing = (a: Cause, typeId: string | null, thing: string | undefined) =>
  (typeId && a.typeId === typeId) || (thing && a.thing && a.thing.trim().toLowerCase() === thing.trim().toLowerCase());

/** An existing cause for this thing at this place, any status (a rejected one blocks re-proposal). */
export function findCause(church: Pick<Church, "causes">, place: string, typeId: string | null, thing?: string): Cause | undefined {
  return (church.causes ?? []).find((cause) => cause.place === place && sameThing(cause, typeId, thing));
}

/**
 * C5: link a new voice to a cause, or propose one. The type id comes from the model or the
 * keywords; the server finds the place and builds the name. Mutates `church.causes` and
 * `voice.causeId`. Returns the cause linked, if any.
 */
export function proposeCause(church: Church, voice: Voice, typeId: string | null, now = Date.now(), places = knownPlaces(church)): Cause | undefined {
  const type = causeType(typeId);
  if (!type || !type.topics.includes(voice.topicId)) return undefined;
  const place = namedPlace(voiceSaid(voice), places);
  if (!place) return undefined;
  const existing = findCause(church, place, type.id, type.thing);
  if (existing) {
    if (existing.status === "rejected") return undefined;
    voice.causeId = existing.id;
    return existing;
  }
  const cause: Cause = {
    id: newId("cause"),
    typeId: type.id,
    thing: type.thing,
    state: type.state,
    place,
    name: nameFor(type.thing, type.state, place),
    status: "proposed",
    origin: "keyword",
    topics: type.topics,
    howToCheck: type.howToCheck,
    healthRisk: type.healthRisk,
    local: type.local,
    createdAt: now,
  };
  church.causes = [...(church.causes ?? []), cause];
  voice.causeId = cause.id;
  return cause;
}

