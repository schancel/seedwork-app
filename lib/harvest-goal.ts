import type { Church, HarvestGoal, Seed } from "./domain";
import { harvestAt } from "./domain";
import { topicById } from "./topics";

export type GoalSuggestion = HarvestGoal & { evidence: string };

const LINES: Record<string, HarvestGoal[]> = {
  water: [
    { who: "City of Harare", what: "clear tap water", measure: "taps run clear for 4 weeks in a row", byWhen: "4 weeks", line: "Taps run clear in this suburb for 4 weeks in a row" },
    { who: "City of Harare", what: "the published tap days", measure: "the posted days happen for a full month", byWhen: "1 month", line: "The published tap days happen for a full month" },
  ],
  sewage: [
    { who: "City of Harare", what: "the broken sewer line", measure: "the named manholes stay closed after two rains", byWhen: "after two rains", line: "The named manholes stay closed after two rains" },
    { who: "Harare Water", what: "the repaired sewer", measure: "the burst stays dry for seven days after the repair", line: "The broken sewer line is repaired and stays dry" },
  ],
  ambulance: [
    { who: "City of Harare", what: "a working ambulance", measure: "one car answers a night call from this suburb", line: "One working ambulance answers a night call from this suburb" },
    { who: "City of Harare", what: "emergency cover", measure: "a night call from this suburb gets an ambulance", line: "This suburb has a working ambulance at night" },
  ],
  medicine: [
    { who: "City Health", what: "essential clinic medicines", measure: "the named list is on the shelf for 4 weeks", byWhen: "4 weeks", line: "The named medicines stay on the clinic shelf for 4 weeks" },
    { who: "the clinic", what: "the clinic shelf", measure: "the essential list is on the shelf", line: "The clinic shelf holds the essential medicines" },
  ],
  wetlands: [
    { who: "the City of Harare", what: "the vlei edge", measure: "no new plots are marked for 8 weeks", byWhen: "8 weeks", line: "No new plots are marked on the vlei edge for 8 weeks" },
    { who: "the Environmental Management Agency", what: "the vlei edge", measure: "the edge stays free of new building", line: "The vlei edge stays free of new building" },
  ],
  power: [
    { who: "the power utility", what: "night power on the clinic road", measure: "the lights stay on for 14 nights", byWhen: "14 nights", line: "The clinic road keeps its power at night" },
    { who: "the power utility", what: "night lighting", measure: "the clinic road stays lit for 14 nights", byWhen: "14 nights", line: "The clinic road stays lit for 14 nights in a row" },
  ],
  refuse: [
    { who: "City of Harare", what: "weekly refuse collection", measure: "collected every Tuesday for 4 weeks in a row", byWhen: "4 weeks", line: "Refuse collected every Tuesday in Hills for 4 weeks in a row" },
    { who: "City of Harare", what: "the paid collection day", measure: "the weekday on the receipt is kept for a month", byWhen: "1 month", line: "The paid refuse day is kept for a full month" },
  ],
  roads: [
    { who: "City of Harare", what: "the clinic road", measure: "a car can pass after two rains", byWhen: "after two rains", line: "The clinic road is repaired" },
    { who: "the ward office", what: "the worst streets", measure: "three streets stay passable after rain", line: "The three worst streets are passable after rain" },
  ],
  "school-fees": [
    { who: "the school", what: "the levy", measure: "a learner sent home is back in class the same week", line: "The learner stays in class" },
    { who: "the school", what: "the test", measure: "the learner sits the test", line: "The learner stays in class and sits the test" },
  ],
};

export function evidenceFor(church: Church, topicId: string): string {
  const similar = church.seeds.find((seed) => seed.topicId === topicId && seed.stage === "harvest");
  if (!similar) return "No similar harvest in this church yet.";
  const days = Math.max(1, Math.round((harvestAt(similar) - similar.createdAt) / 86400000));
  return `Similar: ${similar.name}, harvested in ${days} days.`;
}

export function suggestGoals(church: Church, topicId: string): GoalSuggestion[] {
  const topic = topicById(topicId);
  const base = LINES[topic.id] ?? LINES[topic.issueId] ?? LINES.water;
  const evidence = evidenceFor(church, topic.id);
  return base.slice(0, 3).map((goal) => ({ ...goal, evidence }));
}

export function goalFromLine(topicId: string, line: string): HarvestGoal {
  /* A seed outside the list ("other") names no office: the pastor's line is the whole goal. */
  const sample: Partial<HarvestGoal> = LINES[topicId]?.[0] ?? (topicId === "other" ? {} : LINES.water[0]);
  return { who: sample.who ?? "", what: sample.what ?? "", measure: line, byWhen: sample.byWhen, line };
}

export function backfillGoal(seed: Seed): HarvestGoal {
  if (seed.goal?.who && seed.goal.what && seed.goal.measure) return seed.goal;
  const sample = (LINES[seed.topicId] ?? LINES.water)[0];
  const line = seed.winLine || sample.line;
  return {
    who: sample.who,
    what: sample.what,
    measure: seed.winLine || sample.measure,
    byWhen: line === sample.line ? sample.byWhen : undefined,
    line,
  };
}

export function goalSentence(goal: HarvestGoal | undefined, winLine: string): string {
  return goal?.line || winLine;
}

const ACTIVITY_START = /^(meet|meeting|write|send|hand|deliver|submit|visit|ask|talk|call|hold|attend|petition|report|discuss|go|march|invite|organise|organize|collect|gather)\b/i;
const ACTIVITY_WORD = /\b(meeting|meet with|letter|petition|promise[sd]?|appointment|delegation|report to|hear us|listen to us|agree to meet)\b/i;
const OUTCOME_WORD = /\b(fixed|repaired|mended|working|works|runs?|running|cleared|collected|stays?|kept|restored|back|open|lit|on the shelf|in class|clean|clear|dry|passable)\b/i;

/**
 * True when a harvest goal reads like an activity (a meeting, a letter, a promise) rather than the
 * problem fixed. It is advice only: a word list misses and misfires, so the pastor always decides.
 */
export function looksLikeActivity(line: string): boolean {
  const text = line.trim();
  if (!text) return false;
  if (ACTIVITY_START.test(text)) return true;
  return ACTIVITY_WORD.test(text) && !OUTCOME_WORD.test(text);
}
