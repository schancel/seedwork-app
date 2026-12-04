import { lintName, placeShapeOk } from "./cause-core";
import type { Cause, Church } from "./domain";
import { newId } from "./ids";
import { OpError } from "./seed-ops";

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

/** Reject a cause: its links are cleared, and this thing at this place is never proposed again. */
const reject: Handler = (church, body) => {
  const cause = findCause(church, body.causeId);
  if (church.seeds.some((seed) => seed.causeId === cause.id)) throw new OpError(400, "planted", "cause");
  cause.status = "rejected";
  for (const voice of church.voices) if (voice.causeId === cause.id) delete voice.causeId;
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
 * The pastor names a cause. The place must fit the suburb shape (G4, blocking). A name that hits
 * the banned list is saved anyway with `warn` (C7: a note, not a block; the pastor owns the voice).
 */
const create: Handler = (church, body, now) => {
  const name = (body.name ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  const place = (body.place ?? "").replace(/\s+/g, " ").trim();
  if (!name) throw new OpError(400, "name", "causeName");
  if (!placeShapeOk(place)) throw new OpError(400, "place", "causePlace");
  // A cause names a broken thing, never a person or a wrong: refused, not just warned (round 3, H1).
  if (!lintName(name)) throw new OpError(400, "name", "causeBlame");
  const cause: Cause = { id: newId("cause"), typeId: null, place, name, status: "confirmed", origin: "pastor", createdAt: now };
  church.causes = [...(church.causes ?? []), cause];
  return { causeId: cause.id, warn: !lintName(name) || undefined };
};

export const CAUSE_OPS: Record<string, Handler> = { confirm, reject, unlink, link, create };
