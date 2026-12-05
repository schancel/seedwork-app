import { placeShapeOk, suburbOf } from "./cause-core";
import { gateOps, type PublicKind } from "./public-text";
import type { Cause, Church } from "./domain";
import { newId } from "./ids";
import { OpError } from "./op-error";

/**
 * The /api/cause operations (C7). Steward only. Each runs inside mutateChurch, so no side
 * effects: nothing about a cause is ever published to Nostr.
 */
export type CauseBody = {
  churchId?: string;
  op?: string;
  causeId?: string;
  voiceId?: string;
  name?: string;
  place?: string;
  /** create: what the neighbours' reports about it are on (required; the card defaults it to the place's most-raised topic). */
  topicId?: string;
};

export type CauseResult = { warn?: boolean; causeId?: string };

function findCause(church: Church, id: string | undefined): Cause {
  const cause = church.causes?.find((item) => item.id === id);
  if (!cause) throw new OpError(404, "cause", "cause");
  return cause;
}

function findVoice(church: Church, id: string | undefined) {
  const voice = church.voices.find((item) => item.id === id);
  if (!voice) throw new OpError(404, "voice", "cause");
  return voice;
}

type Handler = (church: Church, body: CauseBody, now: number) => CauseResult;

/** Confirm a possible cause with all its links, in one tap. */
const confirm: Handler = (church, body) => {
  const cause = findCause(church, body.causeId);
  if (cause.status === "rejected") throw new OpError(400, "rejected", "cause");
  cause.status = "confirmed";
  return { causeId: cause.id };
};

/** Reject a cause: its links are cleared (and kept for Undo), and this thing at this place is never proposed again. */
const reject: Handler = (church, body) => {
  const cause = findCause(church, body.causeId);
  if (church.seeds.some((seed) => seed.causeId === cause.id)) throw new OpError(400, "planted", "cause");
  cause.status = "rejected";
  const unlinked: string[] = [];
  for (const voice of church.voices) {
    if (voice.causeId !== cause.id) continue;
    delete voice.causeId;
    unlinked.push(voice.id);
  }
  cause.unlinked = unlinked;
  return { causeId: cause.id };
};

/** Undo a confirm or a reject: the cause is possible again; a reject's links come back where still free. */
const undo: Handler = (church, body) => {
  const cause = findCause(church, body.causeId);
  if (cause.status === "confirmed" && church.seeds.some((seed) => seed.causeId === cause.id)) throw new OpError(400, "planted", "cause");
  if (cause.status === "rejected") {
    const back = new Set(cause.unlinked ?? []);
    for (const voice of church.voices) if (back.has(voice.id) && !voice.causeId) voice.causeId = cause.id;
  }
  delete cause.unlinked;
  cause.status = "proposed";
  return { causeId: cause.id };
};

const unlink: Handler = (church, body) => {
  const voice = findVoice(church, body.voiceId);
  delete voice.causeId;
  return {};
};

/** Link or move a voice by hand. Works even where the brain would not propose (the pastor decides). */
const link: Handler = (church, body) => {
  const voice = findVoice(church, body.voiceId);
  const cause = findCause(church, body.causeId);
  if (cause.status === "rejected") throw new OpError(400, "rejected", "cause");
  voice.causeId = cause.id;
  return { causeId: cause.id };
};

/**
 * The pastor names a cause. The place must fit the suburb shape (G4, blocking); a section number
 * ("Kuwadzana 2") is accepted and the suburb kept. A name with blame in it never gets here (round 3, H1).
 * The topic is required (round 4, H3): with a place and a topic, "which seed is this?" (seedFor) has
 * an answer, so a cause whose work is already growing opens it instead of starting a second seed.
 * Without one the cause would stay proposed, but the op refuses instead: every cause has a topic.
 */
const create: Handler = (church, body, now) => {
  const name = (body.name ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  const place = (body.place ?? "").replace(/\s+/g, " ").trim();
  if (!name) throw new OpError(400, "name", "causeName");
  if (!placeShapeOk(place)) throw new OpError(400, "place", "causePlace");
  const topicId = body.topicId;
  if (!topicId || !church.topics.some((topic) => topic.id === topicId)) throw new OpError(400, "topic", "causeTopic");
  /* The name already passed the public-text gate (causeName: no blame, actors, parties or officials). */
  const cause: Cause = { id: newId("cause"), typeId: null, place: suburbOf(place), name, status: "confirmed", origin: "pastor", topics: [topicId], createdAt: now };
  church.causes = [...(church.causes ?? []), cause];
  return { causeId: cause.id };
};

/** A cause name is the naming rule's own case; the place must also be clean (it is shown in names). */
export const CAUSE_TEXT: Readonly<Record<string, PublicKind>> = { name: "causeName", place: "place" };

/** Every cause op behind the public-text gate (lib/public-text gateOps). */
export const CAUSE_OPS: Record<string, Handler> = gateOps<CauseBody, Handler>(CAUSE_TEXT, { confirm, reject, undo, unlink, link, create });
