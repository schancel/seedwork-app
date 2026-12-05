import { cf, secret } from "./cf";
import { namesAll, tokens } from "./tokens";
import { refuse } from "./rate-limit";
import { constantTimeEqual, fromB64, fromB64Url, hmacSha256, pbkdf2, PBKDF2_ITERATIONS, randomBytes, sha256Hex, toB64, toB64Url } from "./crypto";

/**
 * Steward auth. One passphrase per church (PBKDF2-SHA256), one signed session cookie.
 * Cookie value: `churchId.epoch.expiry.signature`, HMAC-SHA256 with SESSION_SECRET.
 * Changing the passphrase bumps `steward_epoch`, which ends every other session (handover).
 */
export const SESSION_COOKIE = "seedwork_steward";
const SESSION_DAYS = 30;
const CHURCH_ID = /^[a-z0-9][a-z0-9-]{0,62}$/;

export function validChurchId(id: unknown): id is string {
  return typeof id === "string" && CHURCH_ID.test(id);
}

function sessionSecret(): string {
  const value = secret("SESSION_SECRET");
  if (!value) throw new Error("SESSION_SECRET is not set");
  return value;
}

/** Hash stored as `pbkdf2-sha256$<iterations>$<base64 hash>`; the salt goes in steward_salt. */
export async function hashPassphrase(passphrase: string): Promise<{ hash: string; salt: string }> {
  const salt = randomBytes(16);
  const hash = await pbkdf2(passphrase, salt, PBKDF2_ITERATIONS);
  return { hash: `pbkdf2-sha256$${PBKDF2_ITERATIONS}$${toB64(hash)}`, salt: toB64(salt) };
}

export async function verifyPassphrase(passphrase: string, stored: string, salt: string): Promise<boolean> {
  const [scheme, iterations, expected] = stored.split("$");
  const rounds = Number(iterations);
  if (scheme !== "pbkdf2-sha256" || !Number.isInteger(rounds) || rounds < 1 || !expected) return false;
  const actual = await pbkdf2(passphrase, fromB64(salt), rounds);
  return constantTimeEqual(actual, fromB64(expected));
}

type StewardRow = { steward_hash: string | null; steward_salt: string | null; steward_epoch: number };

export async function stewardRow(churchId: string): Promise<StewardRow | null> {
  return cf()
    .env.DB.prepare("SELECT steward_hash, steward_salt, steward_epoch FROM churches WHERE id = ?")
    .bind(churchId)
    .first<StewardRow>();
}

/** True when `passphrase` is this church's current steward passphrase. */
export async function stewardPassphraseOk(churchId: string, passphrase: unknown): Promise<boolean> {
  if (typeof passphrase !== "string" || !passphrase || passphrase.length > 512) return false;
  const row = await stewardRow(churchId);
  if (!row?.steward_hash || !row.steward_salt) return false;
  return verifyPassphrase(passphrase, row.steward_hash, row.steward_salt);
}

/** Sign out every session of this church's steward (bumps steward_epoch). */
export async function endStewardSessions(churchId: string): Promise<void> {
  await cf().env.DB.prepare("UPDATE churches SET steward_epoch = steward_epoch + 1 WHERE id = ?").bind(churchId).run();
}

/** Sign out every session of this mentor (bumps mentors.epoch). */
export async function endMentorSessions(mentorId: string): Promise<void> {
  await cf().env.DB.prepare("UPDATE mentors SET epoch = epoch + 1 WHERE id = ?").bind(mentorId).run();
}

/**
 * Signed session cookies. Value: `subject.epoch.expiry.signature`. The signature covers
 * a purpose prefix, so a steward cookie never passes as a mentor cookie or the reverse.
 * The steward purpose is empty so existing steward sessions stay valid.
 */
async function signedCookie(name: string, purpose: string, subject: string, epoch: number): Promise<string> {
  const expiry = Date.now() + SESSION_DAYS * 86400000;
  const payload = `${subject}.${epoch}.${expiry}`;
  const signature = toB64Url(await hmacSha256(sessionSecret(), `${purpose}${payload}`));
  return `${name}=${payload}.${signature}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}

function cleared(name: string): string {
  return `${name}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

/** The Set-Cookie header value for a new steward session. */
export async function sessionCookie(churchId: string, epoch: number): Promise<string> {
  return signedCookie(SESSION_COOKIE, "", churchId, epoch);
}

export function clearedCookie(): string {
  return cleared(SESSION_COOKIE);
}

/**
 * Safari refuses `Secure` cookies on plain-http localhost (Chrome allows them), so a
 * local preview in Safari would sign in and then drop the session. Only for http
 * requests to a loopback host is `Secure` left off; every deployed (https) response keeps it.
 */
export function cookieFor(request: Request, cookie: string): string {
  const url = new URL(request.url);
  const loopback = url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]";
  return url.protocol === "http:" && loopback ? cookie.replace("; Secure", "") : cookie;
}

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

/** Subject and epoch of a well-signed, unexpired cookie, or null. The caller checks the epoch against D1. */
async function readSigned(request: Request, name: string, purpose: string): Promise<{ subject: string; epoch: number; signature: string } | null> {
  const value = readCookie(request, name);
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 4) return null;
  const [subject, epochText, expiryText, signature] = parts;
  if (!validChurchId(subject)) return null;
  const epoch = Number(epochText);
  const expiry = Number(expiryText);
  if (!Number.isInteger(epoch) || !Number.isFinite(expiry) || expiry <= Date.now()) return null;
  let expected: Uint8Array;
  let given: Uint8Array;
  try {
    expected = await hmacSha256(sessionSecret(), `${purpose}${subject}.${epochText}.${expiryText}`);
    given = fromB64Url(signature);
  } catch {
    return null;
  }
  if (!constantTimeEqual(expected, given)) return null;
  return { subject, epoch, signature };
}

/** The church this request's steward session is for, or null. Checks signature, expiry and the current epoch. */
export async function stewardOf(request: Request): Promise<string | null> {
  const session = await readSigned(request, SESSION_COOKIE, "");
  if (!session) return null;
  const row = await stewardRow(session.subject);
  if (!row || row.steward_epoch !== session.epoch) return null;
  return session.subject;
}

/**
 * This steward session: its church and an id for the session itself (a hash of the cookie's
 * signature, so the cookie cannot be rebuilt from it). The shared demo keeps each session's writes
 * apart by this id (lib/store ChurchScope).
 */
export async function stewardSession(request: Request): Promise<{ churchId: string; sessionId: string } | null> {
  const session = await readSigned(request, SESSION_COOKIE, "");
  if (!session) return null;
  const row = await stewardRow(session.subject);
  if (!row || row.steward_epoch !== session.epoch) return null;
  return { churchId: session.subject, sessionId: (await sha256Hex(`session\u0000${session.signature}`)).slice(0, 32) };
}

/* Mentors: a separate sign-in. Mentor ids follow the church id pattern. */

export const MENTOR_COOKIE = "seedwork_mentor";
const MENTOR_PURPOSE = "mentor\u0000";

export const validMentorId = validChurchId;

/** Mentor hashes carry their salt: `pbkdf2-sha256$<iterations>$<base64 salt>$<base64 hash>`. */
export async function hashMentorPassphrase(passphrase: string): Promise<string> {
  const { hash, salt } = await hashPassphrase(passphrase);
  const [scheme, iterations, digest] = hash.split("$");
  return `${scheme}$${iterations}$${salt}$${digest}`;
}

export async function verifyMentorPassphrase(passphrase: string, stored: string): Promise<boolean> {
  const [scheme, iterations, salt, digest] = stored.split("$");
  if (!salt || !digest) return false;
  return verifyPassphrase(passphrase, `${scheme}$${iterations}$${digest}`, salt);
}

export type MentorRow = { id: string; name: string; pass_hash: string; epoch: number };

export async function mentorRow(mentorId: string): Promise<MentorRow | null> {
  return cf().env.DB.prepare("SELECT id, name, pass_hash, epoch FROM mentors WHERE id = ?").bind(mentorId).first<MentorRow>();
}

/** The one mentor whose display name is exactly `name` (case and spacing ignored), or null if none or several. */
export async function mentorRowByName(name: string): Promise<MentorRow | null> {
  const db = cf().env.DB;
  const { results } = await db
    .prepare("SELECT id, name, pass_hash, epoch FROM mentors WHERE lower(name) = lower(?) LIMIT 2")
    .bind(name.trim().replace(/\s+/g, " "))
    .all<MentorRow>();
  if (results.length) return results.length === 1 ? results[0] : null;
  /* Word match (round 3, L8): "Bishop Ndlovu" signs in as "Bishop S. Ndlovu" when only one mentor's name holds every word. */
  const words = tokens(name);
  const longest = words.reduce((best, word) => (word.length > best.length ? word : best), "");
  if (longest.length < 3) return null;
  const { results: near } = await db
    .prepare("SELECT id, name, pass_hash, epoch FROM mentors WHERE lower(name) LIKE ? LIMIT 20")
    .bind(`%${longest.replace(/[%_]/g, "")}%`)
    .all<MentorRow>();
  const matched = near.filter((row) => namesAll(row.name, name));
  return matched.length === 1 ? matched[0] : null;
}

export async function mentorCookie(mentorId: string, epoch: number): Promise<string> {
  return signedCookie(MENTOR_COOKIE, MENTOR_PURPOSE, mentorId, epoch);
}

export function clearedMentorCookie(): string {
  return cleared(MENTOR_COOKIE);
}

/** The signed-in mentor, or null. Checks signature, expiry and the current epoch. */
export async function mentorOf(request: Request): Promise<{ id: string; name: string } | null> {
  const session = await readSigned(request, MENTOR_COOKIE, MENTOR_PURPOSE);
  if (!session) return null;
  const row = await mentorRow(session.subject);
  if (!row || row.epoch !== session.epoch) return null;
  return { id: row.id, name: row.name };
}


/** Null when the request is from this church's steward, otherwise a 401 or 403 response to return. */
export async function requireSteward(request: Request, churchId: string): Promise<Response | null> {
  const steward = await stewardOf(request);
  if (!steward) return refuse(request, 401, "signIn", { error: "sign in" });
  if (steward !== churchId) return refuse(request, 403, "forbidden", { error: "forbidden" });
  return null;
}

/** For steward tools that are not tied to one church in the request body (LLM helpers). */
export async function requireAnySteward(request: Request): Promise<Response | null> {
  if (await stewardOf(request)) return null;
  return refuse(request, 401, "signIn", { error: "sign in" });
}
