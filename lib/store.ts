import { hashPassphrase } from "./auth";
import { cf, secret } from "./cf";
import type { Church } from "./domain";
import { buildDemoChurch, HISTORY_STAMP } from "./import-history";
import { newChurchKey } from "./nostr";

/**
 * Church state lives in D1, one row per church, the whole Church as JSON in `doc`.
 * Every write is compare-and-swap on `version`, so two requests never overwrite each other.
 *
 * The shared demo (round 4, C): many visitors sign in with the same printed codes, so a write made in
 * one demo pastor session goes to that session's own copy, row `hills#<session>`, copied from the
 * demo on its first write. Reads in that session see the copy; anonymous visitors and every other
 * session see the demo as built. Every read and write names its scope (lib/demo churchScope), so no
 * route can forget which row it means.
 */
export const DEMO_CHURCH_ID = "hills";
const MAX_ATTEMPTS = 5;

/** Which copy of a church a request reads and writes. Made per request by lib/demo churchScope. */
export type ChurchScope = { readonly demoSession: string | null };

/** The church row itself: every church but the shared demo, and the demo for anyone outside a demo pastor session. */
export const BASE_SCOPE: ChurchScope = { demoSession: null };

/** A session's own copy of the demo is dropped after this long without a write. */
export const OVERLAY_DAYS = 7;

const OVERLAY_ID = /^[a-f0-9]{16,64}$/;

/** The row a scope reads for this church: the session's copy of the demo, or the church row. */
export function rowId(id: string, scope: ChurchScope): string {
  return id === DEMO_CHURCH_ID && scope.demoSession && OVERLAY_ID.test(scope.demoSession) ? `${id}#${scope.demoSession}` : id;
}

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

type Row = { church: Church; version: number; dirty: boolean; row: string; copy: boolean };

/**
 * Read a church as this scope sees it, seeding the demo on first access and applying due wake-ups in
 * memory. `row` is the row a write goes to; `copy` is true when that row does not exist yet (a demo
 * session's first write inserts its copy).
 */
async function readRow(id: string, scope: ChurchScope): Promise<Row | null> {
  const target = rowId(id, scope);
  if (target !== id) {
    const own = await db().prepare("SELECT doc, version FROM churches WHERE id = ?").bind(target).first<{ doc: string; version: number }>();
    const church = own ? (JSON.parse(own.doc) as Church) : null;
    /* A copy made from an older build of the demo is dropped: the session starts again from the demo. */
    if (own && church && church.historyStamp === HISTORY_STAMP) {
      const dirty = wakeDue(church);
      return { church, version: own.version, dirty, row: target, copy: false };
    }
    const base = await readBase(id);
    return base && { ...base, dirty: false, row: target, copy: true };
  }
  const base = await readBase(id);
  return base && { ...base, row: id, copy: false };
}

async function readBase(id: string): Promise<{ church: Church; version: number; dirty: boolean } | null> {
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

/** Compare-and-swap write to the row this read came from. True when this write won. */
async function write(row: Pick<Row, "row" | "copy" | "version">, church: Church): Promise<boolean> {
  const now = Date.now();
  if (row.copy) {
    /* A demo session's first write: its own copy. Copies idle for OVERLAY_DAYS go at the same time. */
    await db()
      .prepare("DELETE FROM churches WHERE id LIKE ? AND updated_at < ?")
      .bind(`${DEMO_CHURCH_ID}#%`, now - OVERLAY_DAYS * 86400000)
      .run();
    const result = await db()
      .prepare("INSERT OR IGNORE INTO churches (id, name, doc, version, steward_epoch, nostr_enabled, created_at, updated_at) VALUES (?, ?, ?, 1, 0, 0, ?, ?)")
      .bind(row.row, church.name, JSON.stringify(church), now, now)
      .run();
    return (result.meta.changes ?? 0) === 1;
  }
  const result = await db()
    .prepare("UPDATE churches SET doc = ?, name = ?, version = version + 1, updated_at = ? WHERE id = ? AND version = ?")
    .bind(JSON.stringify(church), church.name, now, row.row, row.version)
    .run();
  return (result.meta.changes ?? 0) === 1;
}

export async function loadChurch(id: string, scope: ChurchScope): Promise<Church | null> {
  const row = await readRow(id, scope);
  if (!row) return null;
  /* A lost race here is harmless: the winner saved the same wake-up, or the next read retries it. A session's copy is never made by a read. */
  if (row.dirty && !row.copy) await write(row, row.church);
  return row.church;
}

/**
 * Apply `fn` to the latest church and save it with optimistic concurrency.
 * `fn` may run more than once, so keep side effects (Nostr, mail) outside it.
 * Throwing from `fn` aborts without writing. Null when the church does not exist.
 */
export async function mutateChurch<T>(id: string, scope: ChurchScope, fn: (church: Church) => T | Promise<T>): Promise<{ church: Church; result: T } | null> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const row = await readRow(id, scope);
    if (!row) return null;
    const result = await fn(row.church);
    if (await write(row, row.church)) return { church: row.church, result };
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

/**
 * Rebuild the hills demo from the vendored history. Keeps the steward passphrase and church key.
 * A demo session's own copy goes too, so the session sees the demo as built again.
 */
export async function resetDemo(scope: ChurchScope): Promise<Church> {
  const own = rowId(DEMO_CHURCH_ID, scope);
  if (own !== DEMO_CHURCH_ID) await db().prepare("DELETE FROM churches WHERE id = ?").bind(own).run();
  const current = await readBase(DEMO_CHURCH_ID);
  if (!current) throw new Error("Demo church is unavailable");
  const church = freshDemo(current.church.pubkey);
  await db()
    .prepare("UPDATE churches SET doc = ?, name = ?, version = version + 1, updated_at = ? WHERE id = ?")
    .bind(JSON.stringify(church), church.name, Date.now(), DEMO_CHURCH_ID)
    .run();
  return church;
}
