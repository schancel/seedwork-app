import { entropyToMnemonic, mnemonicToEntropy, validateMnemonic } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english";
import { finalizeEvent, generateSecretKey, getPublicKey, SimplePool } from "nostr-tools";
import { background, cf, secret } from "./cf";
import { open, seal } from "./crypto";

/**
 * Each church has its own Nostr key. The secret is stored in D1 encrypted with
 * KEY_ENC_SECRET (AES-GCM) and never leaves the server except as the steward's
 * 24-word backup. Publishing is off until the steward turns it on.
 */
const RELAYS = ["wss://relay.damus.io", "wss://nos.lol", "wss://relay.primal.net"];
const PURPOSE = "seedwork-nostr-key";

function encSecret(): string {
  const value = secret("KEY_ENC_SECRET");
  if (!value) throw new Error("KEY_ENC_SECRET is not set");
  return value;
}

/** A fresh church key: the public key and the sealed secret for `churches.nostr_key_enc`. */
export async function newChurchKey(): Promise<{ pubkey: string; enc: string }> {
  const key = generateSecretKey();
  return { pubkey: getPublicKey(key), enc: await seal(encSecret(), PURPOSE, key) };
}

async function readKey(churchId: string): Promise<{ key: Uint8Array; enabled: boolean } | null> {
  const row = await cf()
    .env.DB.prepare("SELECT nostr_key_enc, nostr_enabled FROM churches WHERE id = ?")
    .bind(churchId)
    .first<{ nostr_key_enc: string | null; nostr_enabled: number }>();
  if (!row?.nostr_key_enc) return null;
  return { key: await open(encSecret(), PURPOSE, row.nostr_key_enc), enabled: row.nostr_enabled === 1 };
}

export async function nostrEnabled(churchId: string): Promise<boolean> {
  const row = await cf()
    .env.DB.prepare("SELECT nostr_enabled FROM churches WHERE id = ?")
    .bind(churchId)
    .first<{ nostr_enabled: number }>();
  return row?.nostr_enabled === 1;
}

export async function setNostrEnabled(churchId: string, enabled: boolean): Promise<void> {
  await cf()
    .env.DB.prepare("UPDATE churches SET nostr_enabled = ?, updated_at = ? WHERE id = ?")
    .bind(enabled ? 1 : 0, Date.now(), churchId)
    .run();
}

/** Post a kind-1 note from the church key. No-op unless the steward turned publishing on. Runs after the response. */
export function publish(churchId: string, tag: string, text: string): void {
  background(publishNow(churchId, tag, text));
}

async function publishNow(churchId: string, tag: string, text: string): Promise<void> {
  const found = await readKey(churchId);
  if (!found?.enabled) return;
  const event = finalizeEvent(
    {
      kind: 1,
      created_at: Math.floor(Date.now() / 1000),
      tags: [
        ["t", "seedwork"],
        ["t", churchId],
        ["t", tag],
      ],
      content: text,
    },
    found.key,
  );
  const pool = new SimplePool();
  try {
    await Promise.race([Promise.allSettled(pool.publish(RELAYS, event)), new Promise((resolve) => setTimeout(resolve, 5000))]);
  } finally {
    pool.close(RELAYS);
  }
}

/** The church key as a 24-word BIP39 phrase (the 32-byte secret is the entropy). */
export async function exportMnemonic(churchId: string): Promise<string | null> {
  const found = await readKey(churchId);
  return found ? entropyToMnemonic(found.key, wordlist) : null;
}

/** Validate a 24-word phrase and turn it back into the 32-byte key. Null when it is not a valid key. */
export function keyFromMnemonic(phrase: string): { key: Uint8Array; pubkey: string } | null {
  const words = phrase.trim().toLowerCase().split(/\s+/).join(" ");
  if (words.split(" ").length !== 24 || !validateMnemonic(words, wordlist)) return null;
  const key = mnemonicToEntropy(words, wordlist);
  try {
    return { key, pubkey: getPublicKey(key) };
  } catch {
    return null;
  }
}

/** Store a restored key for the church. */
export async function importKey(churchId: string, key: Uint8Array): Promise<void> {
  const enc = await seal(encSecret(), PURPOSE, key);
  await cf()
    .env.DB.prepare("UPDATE churches SET nostr_key_enc = ?, updated_at = ? WHERE id = ?")
    .bind(enc, Date.now(), churchId)
    .run();
}

/**
 * Handover: a fresh church key, sealed for D1, plus the key it replaces. When public posting is
 * on, the old key signs one last note naming the new public key, so readers of the public record
 * can tell that anything the old key signs later is not the church's.
 */
export async function rotateChurchKey(churchId: string): Promise<{ pubkey: string; enc: string; oldPubkey: string | null; announce: () => void }> {
  const old = await readKey(churchId);
  const fresh = await newChurchKey();
  const oldPubkey = old ? getPublicKey(old.key) : null;
  const announce = () => {
    if (!old?.enabled) return;
    background(publishWith(old.key, churchId, "handover", `This key was retired at a handover on ${new Date().toISOString().slice(0, 10)}. The church's new key is ${fresh.pubkey}.`));
  };
  return { pubkey: fresh.pubkey, enc: fresh.enc, oldPubkey, announce };
}

async function publishWith(key: Uint8Array, churchId: string, tag: string, text: string): Promise<void> {
  const event = finalizeEvent(
    {
      kind: 1,
      created_at: Math.floor(Date.now() / 1000),
      tags: [
        ["t", "seedwork"],
        ["t", churchId],
        ["t", tag],
      ],
      content: text,
    },
    key,
  );
  const pool = new SimplePool();
  try {
    await Promise.race([Promise.allSettled(pool.publish(RELAYS, event)), new Promise((resolve) => setTimeout(resolve, 5000))]);
  } finally {
    pool.close(RELAYS);
  }
}
