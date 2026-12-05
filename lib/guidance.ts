import type { Church, Seed } from "./domain";
import { growingSeeds } from "./domain";
import { topicById } from "./topics";
import { milestoneLabel, readiness, voiceCount } from "./seed-facts";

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

function norm(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function alreadyLogged(seed: Seed, text: string): boolean {
  const key = norm(text);
  if (!key) return false;
  return seed.history.some((entry) => {
    const hay = norm(entry.text);
    return hay === key || hay.includes(key);
  });
}

export function openStep(seed: Seed): Offer {
  const milestone = seed.milestones?.find((item) => item.status === "now") ?? seed.milestones?.find((item) => item.status === "proposed");
  const task = milestone?.tasks[0];
  if (task) return { tacticId: task.tacticId || "written-request", text: task.title };
  if (seed.action && !alreadyLogged(seed, seed.action.text)) {
    return { tacticId: seed.action.tacticId, text: seed.action.text };
  }
  const fresh = LADDER.find((offer) => !alreadyLogged(seed, offer.text));
  return fresh ?? LADDER[0];
}

export function suggestions(seed: Seed): { now: Offer; alternatives: Offer[] } {
  const now = openStep(seed);
  const seen = new Set<string>([norm(now.text)]);
  const alternatives: Offer[] = [];
  for (const offer of LADDER) {
    const key = norm(offer.text);
    if (seen.has(key) || alreadyLogged(seed, offer.text)) continue;
    seen.add(key);
    alternatives.push(offer);
    if (alternatives.length === 2) break;
  }
  return { now, alternatives };
}

export function pastorNext(church: Church): { title: string; sentence: string; href: string } {
  const ready = church.topics.find((topic) => {
    const meter = readiness(church, topic.id);
    const planted = growingSeeds(church).some((seed) => seed.topicId === topic.id);
    return meter.ready && !planted;
  });
  if (church.voices.length === 0) {
    return {
      title: "Share your church link",
      sentence: "People open it and speak without an account.",
      href: "/pastor/share",
    };
  }
  if (ready) {
    const count = voiceCount(church, ready.id);
    return {
      title: `Plant ${ready.title}`,
      sentence: `${count} voices over several weeks are ready.`,
      href: `/pastor/plant?topic=${ready.id}`,
    };
  }
  const seed = growingSeeds(church)[0];
  if (!seed) {
    return {
      title: "See the wins",
      sentence: "Every growing seed has been harvested or is resting.",
      href: "/pastor/seeds",
    };
  }
  /* Follow the seed's real state: a milestone in progress asks what happened; a proposal asks for approval. */
  const focus = seed.milestones?.find((item) => item.status === "now") ?? seed.milestones?.find((item) => item.status === "proposed");
  if (focus?.status === "proposed" || (!focus && !seed.action)) {
    return {
      title: focus ? `Approve the next milestone for ${seed.name}` : `Name the first step for ${seed.name}`,
      sentence: focus ? `Suggested: ${milestoneLabel(focus.title)}.` : "A seed needs one step before it can grow.",
      href: `/pastor/seed/${seed.id}`,
    };
  }
  return {
    title: "Tell us what happened",
    sentence: `${seed.name} can take the next step on the path.`,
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
