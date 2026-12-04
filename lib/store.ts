import { hashPassphrase } from "./auth";
import { cf, secret } from "./cf";
import type { Church } from "./domain";
import { buildDemoChurch, HISTORY_STAMP } from "./import-history";
import { newChurchKey } from "./nostr";

/**
 * Church state lives in D1, one row per church, the whole Church as JSON in `doc`.
 * Every write is compare-and-swap on `version`, so two requests never overwrite each other.
 */
export const DEMO_CHURCH_ID = "hills";
const MAX_ATTEMPTS = 5;

/** Thrown by mutateChurch when every attempt lost the race. Routes answer 409. */
export class ConflictError extends Error {
  constructor() {
    super("The church changed while saving. Try again.");
  }
}

function db(): D1Database {
  return cf().env.DB;
}

function freshDemo(pubkey: string): Church {
  const church = buildDemoChurch();
  church.pubkey = pubkey;
  church.historyStamp = HISTORY_STAMP;
  return church;
}

/** Seed fallow logic: a rest whose date has passed ends on the next read. */
function wakeDue(church: Church, now = Date.now()): boolean {
  let changed = false;
  for (const seed of church.seeds) {
    if (typeof seed.fallowUntil === "number" && seed.fallowUntil <= now) {
      seed.history.push({ id: `woke-${seed.id}-${now}`, at: now, kind: "woke", text: "The rest ended." });
      seed.fallowUntil = null;
      changed = true;
    }
  }
  return changed;
}

/** Insert the hills demo row. A concurrent first request may win the insert; that is fine. */
async function seedDemo(): Promise<void> {
  const key = await newChurchKey();
  const church = freshDemo(key.pubkey);
  const passphrase = secret("DEMO_STEWARD_PASSPHRASE");
  const steward = passphrase ? await hashPassphrase(passphrase) : null;
  const now = Date.now();
  await db()
    .prepare(
      `INSERT OR IGNORE INTO churches (id, name, doc, version, steward_hash, steward_salt, steward_epoch, nostr_enabled, nostr_key_enc, created_at, updated_at)
       VALUES (?, ?, ?, 0, ?, ?, 0, 0, ?, ?, ?)`,
    )
    .bind(church.id, church.name, JSON.stringify(church), steward?.hash ?? null, steward?.salt ?? null, key.enc, now, now)
    .run();
}

type Row = { church: Church; version: number; dirty: boolean };

/** Read a church, seeding the demo on first access and applying due wake-ups in memory. */
async function readRow(id: string): Promise<Row | null> {
  let row = await db().prepare("SELECT doc, version FROM churches WHERE id = ?").bind(id).first<{ doc: string; version: number }>();
  if (!row && id === DEMO_CHURCH_ID) {
    await seedDemo();
    row = await db().prepare("SELECT doc, version FROM churches WHERE id = ?").bind(id).first<{ doc: string; version: number }>();
  }
  if (!row) return null;
  let church = JSON.parse(row.doc) as Church;
  let dirty = false;
  if (id === DEMO_CHURCH_ID && church.historyStamp !== HISTORY_STAMP) {
    church = freshDemo(church.pubkey);
    dirty = true;
  }
  if (wakeDue(church)) dirty = true;
  return { church, version: row.version, dirty };
}

/** Compare-and-swap write. True when this write won. */
async function write(id: string, church: Church, version: number): Promise<boolean> {
  const result = await db()
    .prepare("UPDATE churches SET doc = ?, name = ?, version = version + 1, updated_at = ? WHERE id = ? AND version = ?")
    .bind(JSON.stringify(church), church.name, Date.now(), id, version)
    .run();
  return (result.meta.changes ?? 0) === 1;
}

export async function loadChurch(id: string): Promise<Church | null> {
  const row = await readRow(id);
  if (!row) return null;
  /* A lost race here is harmless: the winner saved the same wake-up, or the next read retries it. */
  if (row.dirty) await write(id, row.church, row.version);
  return row.church;
}

/**
 * Apply `fn` to the latest church and save it with optimistic concurrency.
 * `fn` may run more than once, so keep side effects (Nostr, mail) outside it.
 * Throwing from `fn` aborts without writing. Null when the church does not exist.
 */
export async function mutateChurch<T>(id: string, fn: (church: Church) => T | Promise<T>): Promise<{ church: Church; result: T } | null> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const row = await readRow(id);
    if (!row) return null;
    const result = await fn(row.church);
    if (await write(id, row.church, row.version)) return { church: row.church, result };
  }
  throw new ConflictError();
}

/** Voices kept in the church doc. Older ones move to D1 voices_archive (migrations/0004). */
export const MAX_VOICES = 2000;

/**
 * Keep the newest MAX_VOICES voices in the doc and copy the rest to voices_archive.
 * Runs inside mutateChurch, so it may run more than once: the insert is idempotent
 * (primary key church_id, id) and happens before the doc that drops them is written.
 */
export async function capVoices(church: Church): Promise<void> {
  if (church.voices.length <= MAX_VOICES) return;
  church.voices.sort((a, b) => b.createdAt - a.createdAt);
  const overflow = church.voices.slice(MAX_VOICES);
  const insert = db().prepare("INSERT OR IGNORE INTO voices_archive (church_id, id, json, created_at) VALUES (?, ?, ?, ?)");
  for (let start = 0; start < overflow.length; start += 50) {
    await db().batch(overflow.slice(start, start + 50).map((voice) => insert.bind(church.id, voice.id, JSON.stringify(voice), voice.createdAt)));
  }
  church.voices.length = MAX_VOICES;
}

/** Rebuild the hills demo from the vendored history. Keeps the steward passphrase and church key. */
export async function resetDemo(): Promise<Church> {
  const current = await readRow(DEMO_CHURCH_ID);
  if (!current) throw new Error("Demo church is unavailable");
  const church = freshDemo(current.church.pubkey);
  await db()
    .prepare("UPDATE churches SET doc = ?, name = ?, version = version + 1, updated_at = ? WHERE id = ?")
    .bind(JSON.stringify(church), church.name, Date.now(), DEMO_CHURCH_ID)
    .run();
  return church;
}
