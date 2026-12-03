export type Outcome = "worked" | "partly" | "didnt";

export type Profile = {
  churchId: string;
  pubkey: string;
  secretKeyHex: string;
  mnemonic: string;
  churchName: string;
  displayName: string;
  createdAt: number;
};

export type Post = {
  id: string;
  churchId: string;
  author: "congregant" | "pastor";
  nickname: string;
  text: string;
  photoDataUrl?: string;
  photoUrl?: string;
  photoCaption?: string;
  isPrivate: boolean;
  publicExcerpt: boolean;
  createdAt: number;
  nodeId?: string;
  eventId?: string;
  shared: "local" | "relay";
};

export type ProblemNode = {
  id: string;
  title: string;
  summary: string;
  issueId?: string;
  createdAt: number;
};

export type Milestone = {
  id: string;
  label: string;
  done: boolean;
};

export type ChatTurn = {
  role: "pastor" | "companion";
  text: string;
};

export type Campaign = {
  id: string;
  churchId: string;
  nodeId: string;
  tacticId: string;
  pastorWords: string;
  createdAt: number;
  milestones: Milestone[];
  status: "active" | "recorded";
  chat: ChatTurn[];
};

export type Signup = {
  id: string;
  campaignId: string;
  nickname: string;
  action: string;
  createdAt: number;
  showedUp?: boolean;
};

export type Lesson = {
  id: string;
  tacticId: string;
  campaignId: string;
  nodeId: string;
  outcome: Outcome;
  note: string;
  answers: { q: string; a: string }[];
  summary: string;
  createdAt: number;
};

export type PastorUpdate = {
  id: string;
  campaignId: string;
  text: string;
  createdAt: number;
};

export type ChurchBucket = {
  churchName: string;
  pastorName: string;
  posts: Post[];
  nodes: ProblemNode[];
  campaigns: Campaign[];
  signups: Signup[];
  lessons: Lesson[];
  updates: PastorUpdate[];
  focusStepId?: string;
};

export type Persisted = {
  profile: Profile | null;
  churches: Record<string, ChurchBucket>;
};

export type Tactic = {
  id: string;
  name: string;
  visibility: string;
  risk: string;
  people_needed: string;
  time_needed: string;
  good_outcome: string;
  stage: string;
  body: string;
};

export type GapSheet = {
  source: "live" | "cached";
  lived: string[];
  promised: string[];
  questions: string[];
  caution: string;
};

export const HELP_ACTIONS = [
  "Attend the meeting",
  "Visit the official",
  "Sit in at the clinic",
  "Join the debate",
  "Come to the town hall",
] as const;

export const STEPS = [
  "Name the hurt",
  "See the links",
  "Speak the gap",
  "Build the campaign",
  "Act together",
  "Record the change",
] as const;
