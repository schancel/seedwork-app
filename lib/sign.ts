import { finalizeEvent, generateSecretKey, getPublicKey, SimplePool } from "nostr-tools";
import { bytesToHex, hexToBytes } from "nostr-tools/utils";
import { jsonWritePaths, readJson, writeJson } from "./writable-json";

/**
 * MVP: the server holds a church sub-key and counter-signs cultivator posts.
 * Hardened version: the steward approves a delegated signer, and this file
 * no longer stores a long-lived secret.
 */
type KeyFile = Record<string, { hex: string; pubkey: string }>;

const PATHS = jsonWritePaths("subkeys.json");
const RELAYS = ["wss://relay.damus.io", "wss://nos.lol", "wss://relay.primal.net"];

/** Keys generated in this instance, even when every disk write fails. */
let memory: KeyFile = {};

function read(): KeyFile {
  const parsed = readJson<KeyFile>(PATHS);
  if (parsed) memory = { ...parsed, ...memory };
  return memory;
}

function write(all: KeyFile) {
  memory = { ...memory, ...all };
  writeJson(PATHS, memory);
}

export function ensureSubkey(churchId: string): { pubkey: string } {
  const all = read();
  if (all[churchId]?.pubkey) return { pubkey: all[churchId].pubkey };
  const secret = generateSecretKey();
  all[churchId] = { hex: bytesToHex(secret), pubkey: getPublicKey(secret) };
  write(all);
  return { pubkey: all[churchId].pubkey };
}

export async function publishNote(churchId: string, tag: string, text: string, goal?: string): Promise<void> {
  await publishVoice(churchId, goal ? `${text}\nHarvest goal: ${goal}` : text, tag);
}

export async function publishVoice(churchId: string, text: string, topicId: string): Promise<void> {
  const all = read();
  const key = all[churchId] ?? null;
  if (!key) return;
  try {
    const event = finalizeEvent(
      {
        kind: 1,
        created_at: Math.floor(Date.now() / 1000),
        tags: [
          ["t", "seedwork"],
          ["t", churchId],
          ["t", topicId],
        ],
        content: text,
      },
      hexToBytes(key.hex),
    );
    const pool = new SimplePool();
    await Promise.race([
      Promise.allSettled(pool.publish(RELAYS, event)),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]);
    pool.close(RELAYS);
  } catch {
    /* The local cache is what the demo reads. */
  }
}

export async function uploadPhoto(bytes: Uint8Array, type: string): Promise<string | null> {
  try {
    const form = new FormData();
    form.append("file", new Blob([Buffer.from(bytes)], { type }), "photo.jpg");
    const response = await fetch("https://nostr.build/api/v2/upload/files", {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { data?: { url?: string }[]; url?: string };
    return data.data?.[0]?.url || data.url || null;
  } catch {
    return null;
  }
}
