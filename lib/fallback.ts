import type { GapSheet, Outcome, ProblemNode, Tactic } from "./types";

export type ClassGuess = {
  nodeId: string;
  title: string;
  summary: string;
  issueId?: string;
  isNew: boolean;
};

const RULES: { id: string; title: string; summary: string; words: string[] }[] = [
  {
    id: "clinic-medicines",
    title: "The clinic has no medicine",
    summary: "People are leaving the clinic without the medicines they came for.",
    words: [
      "clinic",
      "hospital",
      "medicine",
      "medicines",
      "tablet",
      "tablets",
      "paracetamol",
      "antibiotic",
      "antibiotics",
      "amoxicillin",
      "pharmacy",
      "nurse",
      "nurses",
      "sister",
      "diabetes",
      "pressure",
      "pain",
      "fever",
      "iron",
      "drug",
      "drugs",
      "cupboard",
      "stock",
    ],
  },
  {
    id: "water",
    title: "Water is not coming",
    summary: "Taps are dry and households are queuing or buying water.",
    words: ["water", "tap", "taps", "borehole", "dry", "bucket", "drum"],
  },
  {
    id: "school-fees",
    title: "School fees and levies",
    summary: "Children are home or blocked from exams because a charge is unpaid.",
    words: ["school", "fee", "fees", "levy", "levies", "exam", "exams", "teacher"],
  },
  {
    id: "roads",
    title: "The road to care",
    summary: "A bad stretch of road is keeping people from the clinic or home.",
    words: ["road", "roads", "pothole", "potholes", "ambulance", "kombi", "flood", "floods"],
  },
];

function score(text: string, words: string[]): number {
  const hay = text.toLowerCase();
  let n = 0;
  for (const word of words) {
    if (hay.includes(word)) n += 1;
  }
  return n;
}

export function classifyText(text: string, nodes: Pick<ProblemNode, "id" | "title" | "issueId">[]): ClassGuess {
  const ranked = RULES.map((rule) => ({ rule, score: score(text, rule.words) })).sort((a, b) => b.score - a.score);
  const best = ranked[0];
  if (best && best.score > 0) {
    const existing = nodes.find((node) => node.id === best.rule.id || node.issueId === best.rule.id);
    return {
      nodeId: existing?.id ?? best.rule.id,
      title: existing?.title ?? best.rule.title,
      summary: best.rule.summary,
      issueId: best.rule.id,
      isNew: !existing,
    };
  }

  const title = text.replace(/\s+/g, " ").trim().slice(0, 72) || "A new concern";
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32) || "concern";
  const existing = nodes.find((node) => node.title.toLowerCase() === title.toLowerCase());
  return {
    nodeId: existing?.id ?? slug,
    title: existing?.title ?? title,
    summary: "People in the church have named this in their own words.",
    isNew: !existing,
  };
}

function section(markdown: string, heading: string): string[] {
  const parts = markdown.split(/^##\s+/m);
  const block = parts.find((part) => part.toLowerCase().startsWith(heading.toLowerCase()));
  if (!block) return [];
  return block
    .split("\n")
    .slice(1)
    .join("\n")
    .split("\n")
    .map((line) => line.replace(/^[-*]\s+/, "").trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
}

export function gapFromGuide(markdown: string, testimonies: string[]): GapSheet {
  const promised = section(markdown, "What the service is meant to provide").slice(0, 5);
  const questions = section(markdown, "Questions that stay respectful").slice(0, 5);
  const caution =
    section(markdown, "Care in the wording").slice(0, 2).join(" ") ||
    "Describe what people are living. Do not invent motives or statute numbers.";
  const lived =
    testimonies.slice(0, 4).map((line) => line.replace(/\s+/g, " ").trim()) ||
    section(markdown, "What people are living").slice(0, 3);
  return {
    source: "cached",
    lived: lived.length ? lived : ["People have named this hurt in their own words."],
    promised: promised.length ? promised : ["Check with the office that runs this service what they are meant to provide."],
    questions: questions.length ? questions : ["What is already known, and who can reply?"],
    caution,
  };
}

export function fallbackChat(message: string, tactic: Tactic | null, problem: string): { reply: string; options: string[] } {
  const name = tactic?.name ?? "this response";
  const outcome = tactic?.good_outcome ?? "the congregation knows more than it did";
  const risk = tactic ? `${tactic.risk} risk, about ${tactic.people_needed} people, ${tactic.time_needed}` : "the people and time it will take";
  const replies = [
    `You chose “${name}” for ${problem}. A hope written beside that choice is: ${outcome}. What would you want to be true a week from now?`,
    `The card you picked asks for ${risk}. Does that match the strength of the congregation this week, or is it heavier than it looks?`,
    `Before any visit or letter, some pastors check that the list is specific: names of items, dates, and the place. A general complaint travels less far. Is your list that specific yet?`,
    `You wrote: “${message.slice(0, 180)}”. The companion cannot tell you what is right. It can only hold the trade-off in view. What are you unwilling to risk with your people?`,
  ];
  const index = Math.abs(hash(message + name)) % replies.length;
  return {
    reply: replies[index] ?? replies[0],
    options: [
      "Is the list specific enough?",
      "Is this too heavy for this week?",
      "What do I still not know?",
    ],
  };
}

export function fallbackQuestions(outcome: Outcome): string[] {
  if (outcome === "worked") {
    return [
      "What changed that you could point to?",
      "Who needs to hear what happened, including the people who serve the community?",
    ];
  }
  if (outcome === "partly") {
    return [
      "What moved, even a little?",
      "What is still sitting there, in one sentence?",
    ];
  }
  return [
    "What did you learn about the fit of this approach?",
    "Is there another option on the menu you want to weigh, or is it time to listen more?",
  ];
}

export function fallbackLesson(input: {
  outcome: Outcome;
  note: string;
  tacticName: string;
  problem: string;
  answers: { q: string; a: string }[];
}): string {
  const note = input.note.trim();
  const heard = input.answers
    .map((answer) => answer.a.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(" ");
  const head =
    input.outcome === "worked"
      ? `${input.tacticName} helped with ${input.problem}.`
      : input.outcome === "partly"
        ? `${input.tacticName} moved ${input.problem} only part of the way.`
        : `${input.tacticName} did not move ${input.problem} this time.`;
  const detail = [note, heard].filter(Boolean).join(" ");
  return `${head} ${detail} The church can remember this without turning it into a rule. The pastor still chooses next time.`.replace(/\s+/g, " ").trim();
}

function hash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) h = (h * 31 + value.charCodeAt(i)) | 0;
  return h;
}
