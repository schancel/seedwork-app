import type { Church, Seed } from "./domain";
import { growingSeeds, voiceCount } from "./domain";
import { topicById } from "./topics";

export type Offer = { tacticId: string; text: string };

const LADDER: Offer[] = [
  { tacticId: "prayer-and-listening", text: "Hear two more households before you decide." },
  { tacticId: "record-the-dates", text: "Write down what people are living with, and the dates." },
  { tacticId: "community-meeting", text: "Invite people to a first meeting in the church hall." },
  { tacticId: "written-request", text: "Hand one respectful page to the office in charge." },
  { tacticId: "quiet-visit", text: "Sit in and ask what is already known." },
  { tacticId: "ward-meeting-request", text: "Visit the office that is responsible." },
  { tacticId: "town-hall", text: "Hold a larger meeting and invite an official." },
];

export function tacticRecord(church: Church, tacticId: string): string {
  const rows = church.lessons.filter((lesson) => lesson.tacticId === tacticId);
  if (!rows.length) return "";
  const worked = rows.filter((lesson) => lesson.outcome === "worked").length;
  return `Worked ${worked} of ${rows.length} times.`;
}

export function suggestions(seed: Seed): { now: Offer; alternatives: Offer[] } {
  const hands = seed.need === "hands";
  const now = hands ? LADDER[2] : LADDER[0];
  const alternatives = hands ? [LADDER[1], LADDER[3]] : [LADDER[2], LADDER[4]];
  if (seed.stage === "plant") {
    return { now: LADDER[4], alternatives: [LADDER[3], LADDER[5]] };
  }
  return { now, alternatives };
}

export function pastorNext(church: Church): { title: string; sentence: string; href: string } {
  const growing = growingSeeds(church);
  const withHelp = growing.find((seed) => seed.helpers.length > 0 && seed.action);
  if (church.voices.length === 0) {
    return {
      title: "Share your church link",
      sentence: "People open it and speak without an account.",
      href: "/pastor/share",
    };
  }
  if (!growing.length) {
    return {
      title: "Plant your first seed",
      sentence: `${church.voices.length} voices are waiting for a name.`,
      href: "/pastor/plant",
    };
  }
  if (withHelp) {
    return {
      title: "Invite helpers to the first meeting",
      sentence: `${withHelp.helpers.length} people are ready for ${withHelp.action?.text ?? "the next gathering"}.`,
      href: `/pastor/seed/${withHelp.id}`,
    };
  }
  const seed = growing[0];
  return {
    title: "Tell us what happened",
    sentence: `${seed.name} is ready for your check-in.`,
    href: `/pastor/seed/${seed.id}/happened`,
  };
}

export function chooseTopic(church: Church): { topicId: string; sentence: string } {
  const ranked = [...church.topics].sort((a, b) => voiceCount(church, b.id) - voiceCount(church, a.id));
  const open = ranked.find((topic) => !growingSeeds(church).some((seed) => seed.topicId === topic.id)) ?? ranked[0];
  const topic = topicById(open.id);
  const count = voiceCount(church, topic.id);
  return {
    topicId: topic.id,
    sentence: `${count} voices are about ${topic.summary}.`,
  };
}
