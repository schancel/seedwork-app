import type { Church, HarvestGoal, Seed } from "./domain";
import { harvestAt } from "./domain";
import { toolboxFor } from "./facts";
import { topicById } from "./topics";

export type GoalSuggestion = HarvestGoal & { evidence: string };

const LINES: Record<string, HarvestGoal[]> = {
  water: [
    { who: "City of Harare", what: "clear tap water", measure: "taps run clear for 4 weeks in a row", byWhen: "4 weeks", line: "Taps run clear in this suburb for 4 weeks in a row" },
    { who: "City of Harare", what: "the published tap days", measure: "the posted days happen for a full month", byWhen: "1 month", line: "The published tap days happen for a full month" },
  ],
  sewage: [
    { who: "City of Harare", what: "the broken sewer line", measure: "the named manholes stay closed after two rains", byWhen: "after two rains", line: "The named manholes stay closed after two rains" },
    { who: "Harare Water", what: "the burst list", measure: "a dated list is accepted and a crew is named", line: "Harare Water accepts the burst list and names a crew" },
  ],
  ambulance: [
    { who: "City of Harare", what: "a working ambulance", measure: "one car answers a night call from this suburb", line: "One working ambulance answers a night call from this suburb" },
    { who: "City of Harare", what: "the fleet answer", measure: "a written count of working vehicles is given", line: "The city gives a written count of working ambulances" },
  ],
  medicine: [
    { who: "City Health", what: "essential clinic medicines", measure: "the named list is on the shelf for 4 weeks", byWhen: "4 weeks", line: "The named medicines stay on the clinic shelf for 4 weeks" },
    { who: "the clinic", what: "an October stock count", measure: "the count is accepted in writing", line: "City Health accepts a written count of the clinic shelf" },
  ],
  wetlands: [
    { who: "the City of Harare", what: "the vlei edge", measure: "no new plots are marked for 8 weeks", byWhen: "8 weeks", line: "No new plots are marked on the vlei edge for 8 weeks" },
    { who: "the Environmental Management Agency", what: "the Ramsar boundary", measure: "a written note confirms the edge is protected", line: "EMA confirms in writing that the vlei edge stays protected" },
  ],
  power: [
    { who: "the power utility", what: "the clinic feeder", measure: "two fault logs receive a reference number", line: "Two clinic-road fault logs receive a utility reference number" },
    { who: "the power utility", what: "night lighting", measure: "the clinic road stays lit for 14 nights", byWhen: "14 nights", line: "The clinic road stays lit for 14 nights in a row" },
  ],
  refuse: [
    { who: "City of Harare", what: "weekly refuse collection", measure: "collected every Tuesday for 4 weeks in a row", byWhen: "4 weeks", line: "Refuse collected every Tuesday in Hills for 4 weeks in a row" },
    { who: "City of Harare", what: "the paid collection day", measure: "the weekday on the receipt is kept for a month", byWhen: "1 month", line: "The paid refuse day is kept for a full month" },
  ],
  roads: [
    { who: "City of Harare", what: "the clinic road", measure: "a car can pass after two rains", byWhen: "after two rains", line: "A car can reach the clinic after two rains" },
    { who: "the ward office", what: "the worst streets", measure: "three streets are on the written works list", line: "Three worst streets are on the ward works list" },
  ],
  "school-fees": [
    { who: "the school", what: "the levy", measure: "a learner sent home is back in class the same week", line: "The school takes the levy in instalments and the learner stays in class" },
    { who: "the school", what: "a payment plan", measure: "the plan is written down and the test is sat", line: "A written payment plan lets the learner sit the test" },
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
  const sample = (LINES[topicId] ?? LINES.water)[0];
  return { who: sample.who, what: sample.what, measure: line, byWhen: sample.byWhen, line };
}

export function backfillGoal(seed: Seed): HarvestGoal {
  if (seed.goal?.who && seed.goal.what && seed.goal.measure) return seed.goal;
  const topic = topicById(seed.topicId);
  const office = toolboxFor(topic.issueId).who[0] ?? "the office in charge";
  const sample = (LINES[seed.topicId] ?? LINES.water)[0];
  return {
    who: office,
    what: sample.what,
    measure: seed.winLine || sample.measure,
    byWhen: sample.byWhen,
    line: seed.winLine || sample.line,
  };
}

export function goalSentence(goal: HarvestGoal | undefined, winLine: string): string {
  return goal?.line || winLine;
}
