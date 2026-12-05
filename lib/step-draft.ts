import type { Church, Seed } from "./domain";
import { spoken } from "./domain";
import { voiceCount } from "./seed-facts";
import { toolboxFor } from "./facts";
import { topicById } from "./topics";

export type DraftKind = "record" | "meeting" | "letter" | "followup" | "message";

export function draftKind(tacticId: string, text: string): DraftKind {
  const hay = `${tacticId} ${text}`.toLowerCase();
  if (/follow-up|follow up|deadline|remind|chase/.test(hay)) return "followup";
  if (/letter|petition|delegat|written-request|written request|respectful page|ward-meeting|quiet-visit|office/.test(hay)) return "letter";
  if (/meeting|get-together|get together|invite|town-hall|church hall/.test(hay)) return "meeting";
  if (/record|voice|dates|listen|hear|household|living with/.test(hay)) return "record";
  return "message";
}

export function fallbackDraft(church: Church, seed: Seed, step: string, tacticId: string): string {
  const topic = topicById(seed.topicId);
  const box = toolboxFor(topic.issueId);
  const count = voiceCount(church, seed.topicId);
  const office = box.who[0] ?? "the office in charge";
  const law = box.law[0] ?? "The office in charge can say what it is meant to provide.";
  const earlier = [...seed.history].reverse().find((entry) => entry.kind === "step");
  const earlierWhen = earlier ? new Date(earlier.at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "the last visit";
  const kind = draftKind(tacticId, step);
  if (kind === "record") {
    return `${church.name} is keeping a simple record of ${topic.summary}. ${count} neighbours have already spoken. Please send what you are living with, and the date. Harvest when: ${seed.winLine}`;
  }
  if (kind === "meeting") {
    return `${church.name} invites you to a short meeting about ${seed.name}. Purpose: ${step}. Date, time and place: [Thursday 6pm, church hall]. ${count} households have spoken. Please bring what you have seen.`;
  }
  const ask = seed.goal?.line || seed.winLine;
  const check = seed.goal?.measure || ask;
  if (kind === "letter") {
    return `Dear ${office}, ${church.name} writes with respect about ${seed.name}. ${law} ${count} households are living with this. We ask: ${ask}`;
  }
  if (kind === "followup") {
    return `${church.name} is following up on ${earlier?.text ?? step} (${earlierWhen}). Please check: ${check}. Our ask is unchanged: ${ask}`;
  }
  return `${church.name} is taking this step for ${seed.name}: ${step}. ${count} neighbours have spoken. Toward: ${ask}. If you can help, reply I'm in.`;
}

export function draftContext(church: Church, seed: Seed, step: string, tacticId: string) {
  const topic = topicById(seed.topicId);
  const box = toolboxFor(topic.issueId);
  const quotes = church.voices
    .filter((voice) => voice.topicId === seed.topicId)
    .slice(0, 2)
    .map((voice) => spoken(voice.text));
  return {
    kind: draftKind(tacticId, step),
    church: church.name,
    seed: seed.name,
    topic: topic.title,
    step,
    winLine: seed.winLine,
    goal: seed.goal?.line || seed.winLine,
    measure: seed.goal?.measure || seed.winLine,
    delivers: seed.goal?.who || "",
    voices: voiceCount(church, seed.topicId),
    law: box.law[0] ?? "",
    office: box.who[0] ?? "",
    quotes,
  };
}
