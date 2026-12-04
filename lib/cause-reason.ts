import { lintName, placeShapeOk, type LookOutcome } from "./cause-core";
import { causeType, findCause, keywordType, loadCauseTypes, nameFor, placeCluster, voiceSaid } from "./causes";
import { spoken, type Cause, type CauseEvidence, type Church, type Voice } from "./domain";
import { newId } from "./ids";
import { publicTextProblem } from "./public-text";
import { completeJson, hasModel } from "./llm";
import { gatherNews, type NewsItem } from "./news";

/**
 * "Look for a shared cause" on one place (user decision, addendum to the IMPCD spec):
 * the model reasons over the place's last 30 days of voices, the catalogue hints and local
 * news, and returns structured fields only. The name is built from thing + state + place,
 * never free model text. With no key, the catalogue keywords propose instead, with no news.
 */

export type Reasoned = {
  typeId: string | null;
  thing: string;
  state: string;
  place: string;
  topics: string[];
  confidence: "possible" | "likely-if-checked";
  reasoning: string;
  howToCheck: string;
  evidence: CauseEvidence[];
  healthRisk: boolean;
  origin: "reasoned" | "keyword";
};

const MAX_VOICES = 40;
const str = (value: unknown, max: number) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "");
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** At most two short sentences. */
function twoSentences(text: string): string {
  const parts = text.match(/[^.!?]+[.!?]*/g) ?? [];
  return parts
    .slice(0, 2)
    .map((part) => part.trim())
    .join(" ")
    .slice(0, 300);
}

/**
 * Check the model's answer. Null when it names no cause, a different place, a topic not raised
 * there, or any banned word (safety gate: the whole answer is discarded). Evidence keeps only
 * news that was supplied, matched by id or URL, with our own headline, date and source.
 */
export function validateReasoned(raw: Record<string, unknown> | null, place: string, raisedTopics: string[], news: NewsItem[]): Reasoned | null {
  if (!raw || raw.none === true) return null;
  const thing = capital(str(raw.thing, 60));
  const state = str(raw.state, 40).toLowerCase();
  if (!thing || !state) return null;
  const said = str(raw.place, 60);
  if (said && said.toLowerCase() !== place.toLowerCase()) return null;
  const topics = (Array.isArray(raw.topicsExplained) ? raw.topicsExplained : []).filter((id): id is string => typeof id === "string" && raisedTopics.includes(id));
  if (!topics.length) return null;
  const reasoning = twoSentences(str(raw.reasoning, 600));
  const howToCheck = str(raw.howToCheck, 240);
  if (![thing, state, reasoning, howToCheck].every(lintName)) return null;
  /* The name it builds passes the same public-text gate as a name the pastor types. */
  if (publicTextProblem("causeName", nameFor(thing, state, place))) return null;
  const cited = Array.isArray(raw.evidence) ? raw.evidence : [];
  const evidence: CauseEvidence[] = [];
  for (const entry of cited) {
    const key = typeof entry === "string" ? entry : typeof entry === "object" && entry ? str((entry as Record<string, unknown>).id, 20) || str((entry as Record<string, unknown>).url, 500) : "";
    const found = news.find((item) => item.id === key || item.url === key);
    if (found && !evidence.some((item) => item.url === found.url)) evidence.push({ url: found.url, headline: found.headline, date: found.date, source: found.source });
  }
  const hint = causeType(typeof raw.hintId === "string" ? raw.hintId : null);
  return {
    typeId: hint?.id ?? null,
    thing,
    state,
    place,
    topics: [...new Set(topics)],
    confidence: raw.confidence === "likely-if-checked" ? "likely-if-checked" : "possible",
    reasoning,
    howToCheck,
    evidence: evidence.slice(0, 3),
    healthRisk: hint?.healthRisk ?? false,
    origin: "reasoned",
  };
}

/** No key: the catalogue type most of the place's voices point to by keywords; none on a tie. */
export function keywordReason(cluster: Voice[], place: string): Reasoned | null {
  const tally = new Map<string, number>();
  for (const voice of cluster) {
    const id = keywordType(voiceSaid(voice), voice.topicId);
    if (id) tally.set(id, (tally.get(id) ?? 0) + 1);
  }
  const ranked = [...tally.entries()].sort((a, b) => b[1] - a[1]);
  if (!ranked.length || ranked[0][1] === ranked[1]?.[1]) return null;
  const type = causeType(ranked[0][0]);
  if (!type) return null;
  return {
    typeId: type.id,
    thing: type.thing,
    state: type.state,
    place,
    topics: type.topics,
    confidence: "possible",
    reasoning: "",
    howToCheck: type.howToCheck,
    evidence: [],
    healthRisk: type.healthRisk,
    origin: "keyword",
  };
}

/** Ask the model (with news), or the keywords when there is no key. Null: no clear physical cause. */
export async function reasonCause(church: Church, place: string, now = Date.now()): Promise<Reasoned | null> {
  if (!placeShapeOk(place)) return null;
  const cluster = placeCluster(church, place, now);
  if (cluster.length < 2) return null;
  if (!hasModel()) return keywordReason(cluster, place);
  const counts = new Map<string, number>();
  for (const voice of cluster) counts.set(voice.topicId, (counts.get(voice.topicId) ?? 0) + 1);
  const topics = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const news = await gatherNews(place, topics, now);
  const live = await completeJson(
    "cause",
    JSON.stringify({
      place,
      voices: cluster.slice(0, MAX_VOICES).map((voice) => ({ topic: voice.topicId, text: spoken(voice.text).slice(0, 300) })),
      hints: loadCauseTypes().map((type) => ({ id: type.id, thing: type.thing, state: type.state, topics: type.topics })),
      news: news.map((item) => ({ id: item.id, headline: item.headline, date: item.date, source: item.source })),
    }),
  );
  return validateReasoned(live, place, topics, news);
}

export type ApplyOutcome = { outcome: "proposed" | "existing" | "rejected"; cause?: Cause };

/** The typed answer to "Look for a shared cause" (lib/cause-core LOOK_OUTCOMES). A rejected thing reads as none. */
export function lookOutcome(applied: ApplyOutcome["outcome"] | null): LookOutcome {
  return applied === "proposed" ? "new" : applied === "existing" ? "existing" : "none";
}

/**
 * Save a reasoned (or keyword) proposal. A rejected thing at this place is never proposed again.
 * The place's unlinked voices on the topics it explains are linked. Runs inside mutateChurch.
 */
export function applyReasoned(church: Church, reasoned: Reasoned, now = Date.now()): ApplyOutcome {
  const existing = findCause(church, reasoned.place, reasoned.typeId, reasoned.thing);
  if (existing?.status === "rejected") return { outcome: "rejected" };
  let cause = existing;
  if (!cause) {
    cause = {
      id: newId("cause"),
      typeId: reasoned.typeId,
      thing: reasoned.thing,
      state: reasoned.state,
      place: reasoned.place,
      name: nameFor(reasoned.thing, reasoned.state, reasoned.place),
      status: "proposed",
      origin: reasoned.origin,
      topics: reasoned.topics,
      reasoning: reasoned.reasoning || undefined,
      howToCheck: reasoned.howToCheck || undefined,
      evidence: reasoned.evidence.length ? reasoned.evidence : undefined,
      healthRisk: reasoned.healthRisk,
      confidence: reasoned.origin === "reasoned" ? reasoned.confidence : undefined,
      /* Catalogue text only: a reasoned name beyond the hints stays as the model's English words. */
      local: reasoned.origin === "keyword" ? causeType(reasoned.typeId)?.local : undefined,
      createdAt: now,
    };
    church.causes = [...(church.causes ?? []), cause];
  }
  const id = cause.id;
  const topics = cause.topics ?? reasoned.topics;
  for (const voice of placeCluster(church, reasoned.place, now)) {
    if (!voice.causeId && topics.includes(voice.topicId)) voice.causeId = id;
  }
  return { outcome: existing ? "existing" : "proposed", cause };
}
