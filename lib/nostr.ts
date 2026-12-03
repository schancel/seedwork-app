"use client";

import { finalizeEvent, getPublicKey, SimplePool, verifyEvent, type Event, type EventTemplate } from "nostr-tools";
import { accountFromSeedWords, generateSeedWords, validateWords } from "nostr-tools/nip06";
import * as nip19 from "nostr-tools/nip19";
import { nip44 } from "nostr-tools";
import { computeBlobSha256, createUploadAuth, uploadBlob } from "nostr-tools/nipb7";
import { bytesToHex, hexToBytes } from "nostr-tools/utils";
import type { Post, Profile } from "./types";

export const RELAYS = ["wss://relay.damus.io", "wss://nos.lol", "wss://relay.primal.net"];
export const BLOSSOM_SERVERS = ["https://blossom.primal.net", "https://nostr.build"];
export const DEMO_MNEMONIC = "celery fluid husband bus churn alone record immune hip permit funny veteran";

const memoryEvents: Event[] = [];

let pool: SimplePool | null = null;

function relays(): SimplePool {
  if (!pool) pool = new SimplePool();
  return pool;
}

export function wordsAreValid(phrase: string): boolean {
  try {
    return validateWords(phrase.trim().toLowerCase().replace(/\s+/g, " "));
  } catch {
    return false;
  }
}

export function profileFromPhrase(phrase: string, churchName: string, displayName: string): Profile | null {
  const mnemonic = phrase.trim().toLowerCase().replace(/\s+/g, " ");
  if (!wordsAreValid(mnemonic)) return null;
  try {
    const account = accountFromSeedWords(mnemonic);
    return {
      churchId: nip19.npubEncode(account.publicKey),
      pubkey: account.publicKey,
      secretKeyHex: bytesToHex(account.privateKey),
      mnemonic,
      churchName: churchName.trim(),
      displayName: displayName.trim(),
      createdAt: Date.now(),
    };
  } catch {
    return null;
  }
}

export function newProfile(churchName: string, displayName: string): Profile {
  const mnemonic = generateSeedWords();
  const profile = profileFromPhrase(mnemonic, churchName, displayName);
  if (!profile) throw new Error("Could not create a church key");
  return profile;
}

export function demoProfile(): Profile {
  const profile = profileFromPhrase(DEMO_MNEMONIC, "Hope Chapel, Glen View", "Pastor Rutendo Moyo");
  if (!profile) throw new Error("Demo key failed");
  profile.createdAt = Date.now() - 20 * 86400000;
  return profile;
}

function secretOf(profile: Profile): Uint8Array {
  return hexToBytes(profile.secretKeyHex);
}

function signer(profile: Profile) {
  return async (draft: EventTemplate) => finalizeEvent(draft, secretOf(profile));
}

export async function uploadPhoto(dataUrl: string, profile: Profile): Promise<string | null> {
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], "photo.jpg", { type: blob.type || "image/jpeg" });
    for (const server of BLOSSOM_SERVERS) {
      try {
        const hash = await computeBlobSha256(file);
        const auth = await createUploadAuth(signer(profile), hash, { servers: [server] });
        const descriptor = await uploadBlob(server, file, { auth, signal: AbortSignal.timeout(8000) });
        if (descriptor?.url) return descriptor.url;
      } catch {
        /* try the next host */
      }
    }
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("https://nostr.build/api/v2/upload/files", {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(8000),
      });
      if (response.ok) {
        const data = (await response.json()) as { data?: { url?: string }[]; url?: string };
        const url = data.data?.[0]?.url || data.url;
        if (url) return url;
      }
    } catch {
      /* local photo remains */
    }
  } catch {
    return null;
  }
  return null;
}

function baseTags(churchId: string): string[][] {
  return [
    ["t", "seedwork"],
    ["t", churchId],
    ["client", "seedwork"],
  ];
}

export async function publishTestimony(input: {
  secretKey: Uint8Array;
  churchId: string;
  pastorPubkey: string;
  post: Post;
}): Promise<{ id?: string; ok: number }> {
  const tags = baseTags(input.churchId);
  tags.push(["t", input.post.isPrivate ? "seedwork-private" : "seedwork-testimony"]);
  if (input.post.nodeId) tags.push(["l", input.post.nodeId]);
  let content = input.post.text.trim();
  if (input.post.photoUrl) {
    content = `${content}\n\nPhoto: ${input.post.photoUrl}`;
    tags.push(["r", input.post.photoUrl]);
    tags.push(["imeta", `url ${input.post.photoUrl}`]);
  }
  if (input.post.isPrivate) {
    const key = nip44.v2.utils.getConversationKey(input.secretKey, input.pastorPubkey);
    content = nip44.v2.encrypt(content, key);
    tags.push(["p", input.pastorPubkey]);
  }
  return publish(input.secretKey, {
    kind: input.post.isPrivate ? 14 : 1,
    created_at: Math.floor(input.post.createdAt / 1000),
    tags,
    content,
  });
}

export async function publishProfileCard(profile: Profile): Promise<void> {
  await publish(secretOf(profile), {
    kind: 0,
    created_at: Math.floor(Date.now() / 1000),
    tags: baseTags(profile.churchId),
    content: JSON.stringify({
      name: profile.churchName,
      display_name: profile.displayName,
      about: "A congregation listening to its neighbourhood.",
    }),
  });
}

export async function publishCampaignSnapshot(
  profile: Profile,
  snapshot: Record<string, unknown>,
  campaignId: string,
): Promise<void> {
  await publish(secretOf(profile), {
    kind: 30078,
    created_at: Math.floor(Date.now() / 1000),
    tags: [...baseTags(profile.churchId), ["d", `campaign:${campaignId}`], ["t", "seedwork-campaign"]],
    content: JSON.stringify(snapshot),
  });
}

export async function publishSignup(
  churchId: string,
  signup: { campaignId: string; nickname: string; action: string },
): Promise<void> {
  const guest = newProfile("Guest", "A neighbour");
  await publish(secretOf(guest), {
    kind: 1,
    created_at: Math.floor(Date.now() / 1000),
    tags: [...baseTags(churchId), ["t", "seedwork-signup"], ["l", signup.campaignId]],
    content: `I will help with this church effort.\nAction: ${signup.action}\nName: ${signup.nickname}`,
  });
}

export async function publishUpdate(profile: Profile, campaignId: string, text: string): Promise<void> {
  await publish(secretOf(profile), {
    kind: 1,
    created_at: Math.floor(Date.now() / 1000),
    tags: [...baseTags(profile.churchId), ["t", "seedwork-update"], ["l", campaignId]],
    content: text,
  });
}

async function publish(secretKey: Uint8Array, template: EventTemplate): Promise<{ id?: string; ok: number }> {
  let event: Event;
  try {
    event = finalizeEvent(template, secretKey);
    if (!verifyEvent(event)) return { ok: 0 };
  } catch {
    return { ok: 0 };
  }
  memoryEvents.push(event);
  try {
    const pubs = relays().publish(RELAYS, event, { maxWait: 4000 });
    const results = await Promise.allSettled(pubs);
    const ok = results.filter((result) => result.status === "fulfilled").length;
    return { id: event.id, ok };
  } catch {
    return { id: event.id, ok: 0 };
  }
}

export type Pulled = {
  online: boolean;
  testimonies: { event: Event; text: string; isPrivate: boolean }[];
  profile?: { churchName?: string; displayName?: string };
  campaigns: { id: string; content: Record<string, unknown>; createdAt: number }[];
  signups: { campaignId: string; nickname: string; action: string; eventId: string; createdAt: number }[];
  updates: { campaignId: string; text: string; eventId: string; createdAt: number }[];
};

export async function pullChurch(profile: Profile | null, churchId: string): Promise<Pulled> {
  const empty: Pulled = { online: false, testimonies: [], campaigns: [], signups: [], updates: [] };
  let events: Event[] = [];
  try {
    events = await relays().querySync(
      RELAYS,
      { kinds: [0, 1, 14, 30078], "#t": ["seedwork", churchId], limit: 200 },
      { maxWait: 3500 },
    );
  } catch {
    events = [];
  }
  const local = memoryEvents.filter((event) => event.tags.some((tag) => tag[0] === "t" && tag[1] === churchId));
  const byId = new Map<string, Event>();
  for (const event of [...local, ...events]) byId.set(event.id, event);
  const merged = [...byId.values()];
  if (merged.length === 0 && events.length === 0) return empty;

  const pulled: Pulled = {
    online: events.length > 0,
    testimonies: [],
    campaigns: [],
    signups: [],
    updates: [],
  };

  for (const event of merged) {
    const tags = new Set(event.tags.filter((tag) => tag[0] === "t").map((tag) => tag[1]));
    if (event.kind === 0) {
      try {
        const meta = JSON.parse(event.content) as { name?: string; display_name?: string };
        pulled.profile = { churchName: meta.name, displayName: meta.display_name };
      } catch {
        /* ignore */
      }
      continue;
    }
    if (event.kind === 30078 && tags.has("seedwork-campaign")) {
      const id = event.tags.find((tag) => tag[0] === "d")?.[1]?.replace(/^campaign:/, "") ?? "";
      try {
        pulled.campaigns.push({
          id,
          content: JSON.parse(event.content) as Record<string, unknown>,
          createdAt: event.created_at * 1000,
        });
      } catch {
        /* ignore */
      }
      continue;
    }
    if (tags.has("seedwork-signup")) {
      const action = event.content.match(/Action:\s*(.+)/)?.[1]?.trim() ?? "Pass the update on";
      const nickname = event.content.match(/Name:\s*(.+)/)?.[1]?.trim() ?? "A neighbour";
      const campaignId = event.tags.find((tag) => tag[0] === "l")?.[1] ?? "";
      pulled.signups.push({
        campaignId,
        nickname,
        action,
        eventId: event.id,
        createdAt: event.created_at * 1000,
      });
      continue;
    }
    if (tags.has("seedwork-update")) {
      const campaignId = event.tags.find((tag) => tag[0] === "l")?.[1] ?? "";
      pulled.updates.push({ campaignId, text: event.content, eventId: event.id, createdAt: event.created_at * 1000 });
      continue;
    }
    if (event.kind === 14 || tags.has("seedwork-private")) {
      if (!profile || profile.churchId !== churchId) continue;
      try {
        const key = nip44.v2.utils.getConversationKey(secretOf(profile), event.pubkey);
        const text = nip44.v2.decrypt(event.content, key);
        pulled.testimonies.push({ event, text, isPrivate: true });
      } catch {
        /* not for this pastor, or already stored locally */
      }
      continue;
    }
    if (event.kind === 1) {
      pulled.testimonies.push({ event, text: event.content, isPrivate: false });
    }
  }
  return pulled;
}

export function guestProfile(): Profile {
  const secret = sessionGuestKey();
  const pubkey = getPublicKey(secret);
  return {
    churchId: nip19.npubEncode(pubkey),
    pubkey,
    secretKeyHex: bytesToHex(secret),
    mnemonic: "",
    churchName: "Guest",
    displayName: "A neighbour",
    createdAt: Date.now(),
  };
}

export function pubkeyFromChurchId(churchId: string): string | null {
  try {
    const decoded = nip19.decode(churchId);
    if (decoded.type === "npub") return decoded.data;
  } catch {
    return null;
  }
  return null;
}

export function sessionGuestKey(): Uint8Array {
  const existing = sessionStorage.getItem("seedwork.guest");
  if (existing) return hexToBytes(existing);
  const guest = newProfile("Guest", "A neighbour");
  sessionStorage.setItem("seedwork.guest", guest.secretKeyHex);
  return hexToBytes(guest.secretKeyHex);
}
