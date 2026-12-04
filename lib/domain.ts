export type Stage = "seed" | "sprout" | "plant" | "harvest";
export type Need = "voice" | "hands";
export type Outcome = "worked" | "partly" | "didnt";

export type Voice = {
  id: string;
  text: string;
  topicId: string;
  seedId?: string;
  photo?: string;
  where?: string;
  when?: string;
  createdAt: number;
};

export type Helper = {
  id: string;
  nickname: string;
  whatsapp?: string;
  kind: "posted" | "help";
  createdAt: number;
};

export type SeedAction = {
  tacticId: string;
  text: string;
  draft: string;
};

export type Lesson = {
  id: string;
  tacticId: string;
  seedId: string;
  outcome: Outcome;
  note: string;
  summary: string;
  createdAt: number;
};

export type Seed = {
  id: string;
  topicId: string;
  name: string;
  summary: string;
  stage: Stage;
  need: Need;
  action?: SeedAction;
  helpers: Helper[];
  createdAt: number;
};

export type Topic = {
  id: string;
  title: string;
  summary: string;
  issueId: string;
};

export type Church = {
  id: string;
  name: string;
  pastorName: string;
  suburb: string;
  /** Public church key. The signing secret stays on the server. */
  pubkey: string;
  demo: boolean;
  topics: Topic[];
  voices: Voice[];
  seeds: Seed[];
  lessons: Lesson[];
};

export const STAGES: Stage[] = ["seed", "sprout", "plant", "harvest"];

export function nextStage(stage: Stage): Stage {
  const index = STAGES.indexOf(stage);
  return STAGES[Math.min(STAGES.length - 1, index + 1)] ?? "harvest";
}

export function voiceCount(church: Church, topicId: string): number {
  return church.voices.filter((voice) => voice.topicId === topicId).length;
}

export function growingSeeds(church: Church): Seed[] {
  return church.seeds.filter((seed) => seed.stage !== "harvest");
}
