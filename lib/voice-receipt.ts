import { isClosed, type Church } from "./domain";
import { topicById } from "./topics";
import type { VoiceResponseInit } from "./voice-wire";

/** The growing seed a new voice on this topic joins, if any. */
export function liveSeed(church: Church, topicId: string, now = Date.now()) {
  return church.seeds.find(
    (item) =>
      item.topicId === topicId &&
      item.stage !== "harvest" &&
      !isClosed(item) &&
      !(typeof item.fallowUntil === "number" && item.fallowUntil > now),
  );
}

/**
 * What the sender sees after a voice is saved. The same shape whether or not the
 * photo was sent before: `duplicate` is never set, so the receipt cannot tell anyone
 * that this photo is already in the church's record.
 */
export function receiptFields(church: Church, topicId: string): VoiceResponseInit {
  const seed = liveSeed(church, topicId);
  const neighbours = church.voices.filter((item) => item.topicId === topicId).length;
  return {
    topicId,
    topicTitle: topicById(topicId).title,
    seedId: seed?.id,
    seedName: seed?.name,
    neighbours,
    others: Math.max(0, neighbours - 1),
  };
}
