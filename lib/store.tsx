"use client";

import { useEffect, useState } from "react";
import { buildDemoBucket } from "./demo-data";
import { classifyText, type ClassGuess } from "./fallback";
import { uid } from "./format";
import type {
  Campaign,
  ChurchBucket,
  Lesson,
  Milestone,
  Outcome,
  Persisted,
  Post,
  Profile,
  Signup,
} from "./types";

const MODE_KEY = "seedwork.mode";
const ROLE_KEY = "seedwork.role";
const LIVE_KEY = "seedwork.live.v1";
const DEMO_KEY = "seedwork.demo.v1";

type Mode = "demo" | "live";
type Role = "pastor" | "guest";

let hydrated = false;
let mode: Mode = "live";
let role: Role = "pastor";
let live: Persisted = emptyPersisted();
let demo: Persisted = emptyPersisted();
let demoChurchId = "";
let relayNote = "";
const listeners = new Set<() => void>();

function emptyBucket(): ChurchBucket {
  return {
    churchName: "",
    pastorName: "",
    posts: [],
    nodes: [],
    campaigns: [],
    signups: [],
    lessons: [],
    updates: [],
  };
}

function emptyPersisted(): Persisted {
  return { profile: null, churches: {} };
}

function emit() {
  listeners.forEach((listener) => listener());
}

function active(): Persisted {
  return mode === "demo" ? demo : live;
}

function read(key: string): Persisted {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return emptyPersisted();
    const parsed = JSON.parse(raw) as Persisted;
    if (!parsed || typeof parsed !== "object" || !parsed.churches) return emptyPersisted();
    return parsed;
  } catch {
    return emptyPersisted();
  }
}

function persist() {
  try {
    localStorage.setItem(MODE_KEY, mode);
    localStorage.setItem(ROLE_KEY, role);
    localStorage.setItem(mode === "demo" ? DEMO_KEY : LIVE_KEY, JSON.stringify(active()));
  } catch {
    /* in-memory fallback already holds the data */
  }
  emit();
}

async function nostr() {
  return import("./nostr");
}

export async function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  const tools = await nostr();
  try {
    mode = localStorage.getItem(MODE_KEY) === "demo" ? "demo" : "live";
    role = localStorage.getItem(ROLE_KEY) === "guest" ? "guest" : "pastor";
  } catch {
    mode = "live";
    role = "pastor";
  }
  live = read(LIVE_KEY);
  demo = read(DEMO_KEY);
  const profile = tools.demoProfile();
  demoChurchId = profile.churchId;
  if (!demo.profile || !demo.churches[profile.churchId]) {
    demo = { profile, churches: { [profile.churchId]: buildDemoBucket(profile.churchId) } };
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(demo));
    } catch {
      /* memory holds the demo */
    }
  }
  hydrated = true;
  emit();
}

function mutate(churchId: string, change: (bucket: ChurchBucket) => void) {
  const data = active();
  if (!data.churches[churchId]) data.churches[churchId] = emptyBucket();
  change(data.churches[churchId]);
  persist();
}

function rememberNode(bucket: ChurchBucket, guess: ClassGuess) {
  if (bucket.nodes.some((node) => node.id === guess.nodeId)) return;
  bucket.nodes.push({
    id: guess.nodeId,
    title: guess.title,
    summary: guess.summary,
    issueId: guess.issueId,
    createdAt: Date.now(),
  });
}

export async function enterDemo() {
  await hydrate();
  const tools = await nostr();
  const profile = tools.demoProfile();
  demoChurchId = profile.churchId;
  demo = { profile, churches: { [profile.churchId]: buildDemoBucket(profile.churchId) } };
  mode = "demo";
  role = "pastor";
  relayNote = "This demo stays on this phone, so the story does not leave the room.";
  persist();
}

export function exitDemo() {
  mode = "live";
  role = "pastor";
  relayNote = "";
  try {
    localStorage.setItem(MODE_KEY, "live");
    localStorage.setItem(ROLE_KEY, "pastor");
  } catch {
    /* ignore */
  }
  emit();
}

export async function openChurchLink(churchId: string) {
  await hydrate();
  const tools = await nostr();
  const demoId = tools.demoProfile().churchId;
  demoChurchId = demoId;
  if (churchId !== demoId) return;
  if (!demo.churches[demoId]) {
    const profile = tools.demoProfile();
    demo = { profile, churches: { [demoId]: buildDemoBucket(demoId) } };
  }
  mode = "demo";
  if (role !== "pastor" || localStorage.getItem(ROLE_KEY) !== "pastor") {
    role = "guest";
  }
  relayNote = "This demo stays on this phone, so the story does not leave the room.";
  persist();
}

export async function createChurch(churchName: string, displayName: string): Promise<Profile> {
  await hydrate();
  const tools = await nostr();
  const profile = tools.newProfile(churchName, displayName);
  live = {
    profile,
    churches: {
      [profile.churchId]: { ...emptyBucket(), churchName: churchName.trim(), pastorName: displayName.trim() },
    },
  };
  mode = "live";
  role = "pastor";
  relayNote = "";
  persist();
  void tools.publishProfileCard(profile).catch(() => {
    relayNote = "The shared network is quiet. Your church key is saved on this phone.";
    emit();
  });
  return profile;
}

export async function restoreChurch(phrase: string, churchName: string, displayName: string): Promise<Profile | null> {
  await hydrate();
  const tools = await nostr();
  const profile = tools.profileFromPhrase(phrase, churchName, displayName);
  if (!profile) return null;
  const existing = live.churches[profile.churchId];
  live = {
    profile,
    churches: {
      ...live.churches,
      [profile.churchId]: existing ?? { ...emptyBucket(), churchName: churchName.trim(), pastorName: displayName.trim() },
    },
  };
  if (existing) {
    existing.churchName = churchName.trim() || existing.churchName;
    existing.pastorName = displayName.trim() || existing.pastorName;
  }
  mode = "live";
  role = "pastor";
  persist();
  void syncChurch(profile.churchId);
  return profile;
}

export function addPost(
  churchId: string,
  input: {
    text: string;
    nickname?: string;
    author: "congregant" | "pastor";
    isPrivate: boolean;
    photoDataUrl?: string;
    photoCaption?: string;
  },
): Post {
  let created: Post | null = null;
  mutate(churchId, (bucket) => {
    const guess = classifyText(input.text, bucket.nodes);
    rememberNode(bucket, guess);
    created = {
      id: uid("post"),
      churchId,
      author: input.author,
      nickname: input.nickname?.trim() || (input.author === "pastor" ? bucket.pastorName || "Pastor" : "A neighbour"),
      text: input.text.trim(),
      photoDataUrl: input.photoDataUrl,
      photoCaption: input.photoCaption,
      isPrivate: input.isPrivate,
      publicExcerpt: false,
      createdAt: Date.now(),
      nodeId: guess.nodeId,
      shared: "local",
    };
    bucket.posts.unshift(created);
  });
  if (!created) throw new Error("Could not save the post");
  return created;
}

export function patchPost(churchId: string, postId: string, patch: Partial<Post>) {
  mutate(churchId, (bucket) => {
    const post = bucket.posts.find((item) => item.id === postId);
    if (post) Object.assign(post, patch);
  });
}

export function applyClassification(churchId: string, postId: string, guess: ClassGuess) {
  mutate(churchId, (bucket) => {
    rememberNode(bucket, guess);
    const post = bucket.posts.find((item) => item.id === postId);
    if (post) post.nodeId = guess.nodeId;
  });
}

export async function broadcastPost(churchId: string, postId: string, asPastor: boolean) {
  if (mode === "demo") return;
  const tools = await nostr();
  const data = active();
  const bucket = data.churches[churchId];
  const post = bucket?.posts.find((item) => item.id === postId);
  const pastorPubkey = data.profile?.churchId === churchId ? data.profile.pubkey : tools.pubkeyFromChurchId(churchId);
  if (!post || !pastorPubkey) return;
  const signer = asPastor && data.profile ? data.profile : tools.guestProfile();
  let photoUrl = post.photoUrl;
  if (post.photoDataUrl && !post.isPrivate) {
    photoUrl = (await tools.uploadPhoto(post.photoDataUrl, signer)) ?? undefined;
  }
  const result = await tools.publishTestimony({
    secretKey: hexToSecret(signer.secretKeyHex),
    churchId,
    pastorPubkey,
    post: { ...post, photoUrl },
  });
  patchPost(churchId, postId, {
    photoUrl,
    eventId: result.id,
    shared: result.ok > 0 ? "relay" : "local",
  });
  if (result.ok === 0) {
    relayNote = "The shared network is quiet. This was saved on this phone.";
    emit();
  }
}

function hexToSecret(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function defaultMilestones(): Milestone[] {
  return [
    { id: uid("ms"), label: "People named the hurt", done: true },
    { id: uid("ms"), label: "The church chose one response", done: true },
    { id: uid("ms"), label: "The request or visit happened", done: false },
    { id: uid("ms"), label: "The congregation heard what came back", done: false },
  ];
}

export function chooseTactic(churchId: string, nodeId: string, tacticId: string): Campaign {
  const box: { campaign: Campaign | null } = { campaign: null };
  mutate(churchId, (bucket) => {
    const existing = bucket.campaigns.find((item) => item.nodeId === nodeId && item.status === "active");
    if (existing) {
      existing.tacticId = tacticId;
      box.campaign = existing;
      return;
    }
    const node = bucket.nodes.find((item) => item.id === nodeId);
    const created: Campaign = {
      id: uid("camp"),
      churchId,
      nodeId,
      tacticId,
      pastorWords: node ? `We are asking, with respect, about ${node.title.toLowerCase()}.` : "",
      createdAt: Date.now(),
      milestones: defaultMilestones(),
      status: "active",
      chat: [
        {
          role: "companion",
          text: "You picked one way to respond. What do you want to weigh before you move?",
        },
      ],
    };
    bucket.campaigns.unshift(created);
    box.campaign = created;
  });
  if (!box.campaign) throw new Error("Could not save the choice");
  void publishSnapshot(churchId, box.campaign.id);
  return box.campaign;
}

export function setPastorWords(churchId: string, campaignId: string, words: string) {
  mutate(churchId, (bucket) => {
    const campaign = bucket.campaigns.find((item) => item.id === campaignId);
    if (campaign) campaign.pastorWords = words;
  });
  void publishSnapshot(churchId, campaignId);
}

export function toggleMilestone(churchId: string, campaignId: string, milestoneId: string) {
  mutate(churchId, (bucket) => {
    const campaign = bucket.campaigns.find((item) => item.id === campaignId);
    const milestone = campaign?.milestones.find((item) => item.id === milestoneId);
    if (milestone) milestone.done = !milestone.done;
  });
  void publishSnapshot(churchId, campaignId);
}

export function addChat(churchId: string, campaignId: string, role: "pastor" | "companion", text: string) {
  mutate(churchId, (bucket) => {
    const campaign = bucket.campaigns.find((item) => item.id === campaignId);
    if (campaign) campaign.chat.push({ role, text });
  });
}

export function addUpdate(churchId: string, campaignId: string, text: string) {
  const update = { id: uid("up"), campaignId, text: text.trim(), createdAt: Date.now() };
  mutate(churchId, (bucket) => {
    bucket.updates.unshift(update);
  });
  void (async () => {
    if (mode === "demo") return;
    const data = active();
    if (!data.profile || data.profile.churchId !== churchId) return;
    const tools = await nostr();
    try {
      await tools.publishUpdate(data.profile, campaignId, text.trim());
    } catch {
      relayNote = "The update is on this phone. The shared network did not take it.";
      emit();
    }
  })();
}

export async function addSignup(churchId: string, campaignId: string, nickname: string, action: string): Promise<string> {
  const signup: Signup = {
    id: uid("sign"),
    campaignId,
    nickname: nickname.trim() || "A neighbour",
    action,
    createdAt: Date.now(),
  };
  mutate(churchId, (bucket) => {
    bucket.signups.unshift(signup);
  });
  if (mode !== "demo") {
    try {
      const tools = await nostr();
      await tools.publishSignup(churchId, signup);
    } catch {
      relayNote = "Your offer is saved on this phone. The shared network is quiet.";
      emit();
    }
  }
  return signup.id;
}

export function markShowedUp(churchId: string, signupId: string, showedUp = true) {
  mutate(churchId, (bucket) => {
    const signup = bucket.signups.find((item) => item.id === signupId);
    if (signup) signup.showedUp = showedUp;
  });
}

export function setFocusStep(churchId: string, stepId: string) {
  mutate(churchId, (bucket) => {
    bucket.focusStepId = stepId;
  });
}

export function saveLesson(input: {
  churchId: string;
  campaignId: string;
  nodeId: string;
  tacticId: string;
  outcome: Outcome;
  note: string;
  answers: { q: string; a: string }[];
  summary: string;
}): Lesson {
  const lesson: Lesson = {
    id: uid("lesson"),
    tacticId: input.tacticId,
    campaignId: input.campaignId,
    nodeId: input.nodeId,
    outcome: input.outcome,
    note: input.note.trim(),
    answers: input.answers,
    summary: input.summary.trim(),
    createdAt: Date.now(),
  };
  mutate(input.churchId, (bucket) => {
    bucket.lessons.unshift(lesson);
    const campaign = bucket.campaigns.find((item) => item.id === input.campaignId);
    if (campaign) campaign.status = "recorded";
  });
  return lesson;
}

async function publishSnapshot(churchId: string, campaignId: string) {
  if (mode === "demo") return;
  const data = active();
  const profile = data.profile;
  const bucket = data.churches[churchId];
  const campaign = bucket?.campaigns.find((item) => item.id === campaignId);
  if (!profile || profile.churchId !== churchId || !bucket || !campaign) return;
  const node = bucket.nodes.find((item) => item.id === campaign.nodeId);
  const tools = await nostr();
  try {
    await tools.publishCampaignSnapshot(
      profile,
      {
        churchName: bucket.churchName,
        pastorName: bucket.pastorName,
        nodeId: campaign.nodeId,
        problemTitle: node?.title ?? "",
        tacticId: campaign.tacticId,
        pastorWords: campaign.pastorWords,
        milestones: campaign.milestones,
        status: campaign.status,
      },
      campaign.id,
    );
  } catch {
    relayNote = "Saved on this phone. The shared page will catch up when the network allows.";
    emit();
  }
}

export async function syncChurch(churchId: string) {
  await hydrate();
  if (mode === "demo") {
    relayNote = "This demo stays on this phone, so the story does not leave the room.";
    emit();
    return;
  }
  const tools = await nostr();
  const data = active();
  const profile = data.profile?.churchId === churchId ? data.profile : null;
  try {
    const pulled = await tools.pullChurch(profile, churchId);
    const hadNetwork = pulled.online;
    mutate(churchId, (bucket) => {
      if (pulled.profile?.churchName && !bucket.churchName) bucket.churchName = pulled.profile.churchName;
      if (pulled.profile?.displayName && !bucket.pastorName) bucket.pastorName = pulled.profile.displayName;
      for (const item of pulled.testimonies) {
        if (bucket.posts.some((post) => post.eventId === item.event.id)) continue;
        const text = item.text.replace(/\n\nPhoto:\s*\S+/, "").trim();
        const photoUrl = item.text.match(/Photo:\s*(\S+)/)?.[1];
        const guess = classifyText(text, bucket.nodes);
        rememberNode(bucket, guess);
        bucket.posts.push({
          id: uid("post"),
          churchId,
          author: "congregant",
          nickname: "A neighbour",
          text,
          photoUrl,
          isPrivate: item.isPrivate,
          publicExcerpt: false,
          createdAt: item.event.created_at * 1000,
          nodeId: guess.nodeId,
          eventId: item.event.id,
          shared: "relay",
        });
      }
      for (const signup of pulled.signups) {
        if (bucket.signups.some((item) => item.id === signup.eventId)) continue;
        bucket.signups.push({
          id: signup.eventId,
          campaignId: signup.campaignId,
          nickname: signup.nickname,
          action: signup.action,
          createdAt: signup.createdAt,
        });
      }
      for (const update of pulled.updates) {
        if (bucket.updates.some((item) => item.id === update.eventId || item.text === update.text)) continue;
        bucket.updates.push({
          id: update.eventId,
          campaignId: update.campaignId,
          text: update.text,
          createdAt: update.createdAt,
        });
      }
      for (const remote of pulled.campaigns) {
        if (bucket.campaigns.some((item) => item.id === remote.id)) continue;
        const content = remote.content;
        const nodeId = typeof content.nodeId === "string" ? content.nodeId : "concern";
        if (!bucket.nodes.some((node) => node.id === nodeId) && typeof content.problemTitle === "string") {
          bucket.nodes.push({
            id: nodeId,
            title: content.problemTitle,
            summary: "",
            createdAt: remote.createdAt,
          });
        }
        bucket.campaigns.push({
          id: remote.id,
          churchId,
          nodeId,
          tacticId: typeof content.tacticId === "string" ? content.tacticId : "written-request",
          pastorWords: typeof content.pastorWords === "string" ? content.pastorWords : "",
          createdAt: remote.createdAt,
          milestones: Array.isArray(content.milestones) ? (content.milestones as Milestone[]) : defaultMilestones(),
          status: content.status === "recorded" ? "recorded" : "active",
          chat: [],
        });
      }
      bucket.posts.sort((a, b) => b.createdAt - a.createdAt);
    });
    relayNote = hadNetwork ? "" : "The shared network is quiet. Everything on this phone is still here.";
    emit();
  } catch {
    relayNote = "The shared network is quiet. Everything on this phone is still here.";
    emit();
  }
}

export function useSeedwork() {
  const [ready, setReady] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let on = true;
    void hydrate().then(() => {
      if (on) setReady(true);
    });
    const listener = () => setTick((value) => value + 1);
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (!event.key?.startsWith("seedwork.")) return;
      hydrated = false;
      void hydrate().then(() => setTick((value) => value + 1));
    };
    window.addEventListener("storage", onStorage);
    return () => {
      on = false;
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const data = ready ? active() : emptyPersisted();
  return {
    ready,
    tick,
    mode: ready ? mode : ("live" as Mode),
    role: ready ? role : ("pastor" as Role),
    relayNote,
    demoChurchId,
    profile: data.profile,
    churches: data.churches,
  };
}

export function churchOf(churches: Record<string, ChurchBucket>, id: string | null | undefined): ChurchBucket | null {
  if (!id) return null;
  return churches[id] ?? null;
}
