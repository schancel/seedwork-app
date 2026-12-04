import type { Topic } from "./domain";

export const TOPICS: Topic[] = [
  { id: "water", title: "Clean water", summary: "dirty, untreated water reaching homes", issueId: "water" },
  { id: "sewage", title: "Sewage in the streets", summary: "sewage in the streets and rivers", issueId: "sewage" },
  { id: "ambulance", title: "No ambulance", summary: "no working ambulance at the local hospital", issueId: "ambulance" },
  { id: "medicine", title: "Clinic medicine", summary: "missing medicine at the clinic", issueId: "medicine" },
  { id: "wetlands", title: "Monavale wetlands", summary: "new building on the wetland edge", issueId: "wetlands" },
  { id: "power", title: "Electricity cuts", summary: "long electricity cuts", issueId: "power" },
  { id: "refuse", title: "Refuse", summary: "rubbish left in the lanes", issueId: "refuse" },
  { id: "roads", title: "Potholes", summary: "potholes blocking the way to care", issueId: "roads" },
  { id: "school-fees", title: "School fees", summary: "a learner sent home over fees", issueId: "school-fees" },
];

/** Issue ids used in seedwork-brain, mapped onto this app's topic ids. */
export const TOPIC_ALIASES: Record<string, string> = {
  "clean-water": "water",
  ambulances: "ambulance",
  "health-medicine-shortages": "medicine",
  "wetlands-monavale": "wetlands",
  "electricity-outages": "power",
  "refuse-collection": "refuse",
  "roads-potholes": "roads",
  "school-fees": "school-fees",
};

export function canonicalTopic(id: string, text = ""): string {
  if (TOPIC_ALIASES[id]) return TOPIC_ALIASES[id];
  if (TOPICS.some((topic) => topic.id === id)) return id;
  return matchTopic(`${id} ${text}`);
}

const WORDS: Record<string, string[]> = {
  water: ["water", "tap", "boil", "chlorine", "mud", "brown", "potable", "drink"],
  sewage: ["sewage", "sewer", "smell", "drain", "mukuvisi", "waste", "manhole"],
  ambulance: ["ambulance", "hospital", "emergency", "labour", "lift"],
  medicine: ["medicine", "clinic", "tablet", "pharmacy", "antibiotic", "nurse", "natpharm"],
  wetlands: ["wetland", "vlei", "monavale", "ramsar", "frog", "developer"],
  power: ["power", "electric", "outage", "zesa", "dark"],
  refuse: ["refuse", "rubbish", "garbage", "dump", "trash"],
  roads: ["pothole", "road", "kombi", "wheel"],
  "school-fees": ["school", "fee", "fees", "learner", "beam", "levy"],
};

export function matchTopic(text: string): string {
  const hay = text.toLowerCase();
  let best = "water";
  let score = 0;
  for (const [id, words] of Object.entries(WORDS)) {
    const n = words.reduce((sum, word) => sum + (hay.includes(word) ? 1 : 0), 0);
    if (n > score) {
      score = n;
      best = id;
    }
  }
  return best;
}

/** A seed the pastor planted outside the built-in list. Seed-only: no voice is ever matched to it. */
export const OTHER_TOPIC: Topic = { id: "other", title: "Something else", summary: "", issueId: "other" };

export function topicById(id: string): Topic {
  if (id === OTHER_TOPIC.id) return OTHER_TOPIC;
  return TOPICS.find((topic) => topic.id === id) ?? TOPICS[0];
}

export function topicScore(topicId: string, text: string): number {
  const words = WORDS[topicId] ?? [];
  const hay = text.toLowerCase();
  return words.reduce((sum, word) => sum + (hay.includes(word) ? 1 : 0), 0);
}
