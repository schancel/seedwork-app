import { cf, secret } from "./cf";
import { constantTimeEqual, fromB64, fromB64Url, hmacSha256, pbkdf2, PBKDF2_ITERATIONS, randomBytes, toB64, toB64Url } from "./crypto";
import type { Church } from "./domain";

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

/** The Set-Cookie header value for a new steward session. */
export async function sessionCookie(churchId: string, epoch: number): Promise<string> {
  const expiry = Date.now() + SESSION_DAYS * 86400000;
  const payload = `${churchId}.${epoch}.${expiry}`;
  const signature = toB64Url(await hmacSha256(sessionSecret(), payload));
  return `${SESSION_COOKIE}=${payload}.${signature}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}

export function clearedCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

/** The church this request's steward session is for, or null. Checks signature, expiry and the current epoch. */
export async function stewardOf(request: Request): Promise<string | null> {
  const value = readCookie(request, SESSION_COOKIE);
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 4) return null;
  const [churchId, epochText, expiryText, signature] = parts;
  if (!validChurchId(churchId)) return null;
  const epoch = Number(epochText);
  const expiry = Number(expiryText);
  if (!Number.isInteger(epoch) || !Number.isFinite(expiry) || expiry <= Date.now()) return null;
  let expected: Uint8Array;
  let given: Uint8Array;
  try {
    expected = await hmacSha256(sessionSecret(), `${churchId}.${epochText}.${expiryText}`);
    given = fromB64Url(signature);
  } catch {
    return null;
  }
  if (!constantTimeEqual(expected, given)) return null;
  const row = await stewardRow(churchId);
  if (!row || row.steward_epoch !== epoch) return null;
  return churchId;
}

/** Null when the request is from this church's steward, otherwise a 401 or 403 response to return. */
export async function requireSteward(request: Request, churchId: string): Promise<Response | null> {
  const steward = await stewardOf(request);
  if (!steward) return Response.json({ error: "sign in" }, { status: 401 });
  if (steward !== churchId) return Response.json({ error: "forbidden" }, { status: 403 });
  return null;
}

/** For steward tools that are not tied to one church in the request body (LLM helpers). */
export async function requireAnySteward(request: Request): Promise<Response | null> {
  if (await stewardOf(request)) return null;
  return Response.json({ error: "sign in" }, { status: 401 });
}

/**
 * What a cultivator may see. Drops helpers' WhatsApp numbers and the voice
 * place, time and area fields, none of which the cultivator pages render.
 */
export function publicView(church: Church): Church {
  return {
    ...church,
    voices: church.voices.map((voice) => {
      const { area: _area, where: _where, when: _when, ...rest } = voice;
      return rest;
    }),
    seeds: church.seeds.map((seed) => ({
      ...seed,
      helpers: seed.helpers.map((helper) => {
        const { whatsapp: _whatsapp, ...rest } = helper;
        return rest;
      }),
    })),
  };
}

/** The full church for its own steward, the public view for everyone else. */
export async function viewFor(request: Request, church: Church): Promise<Church> {
  return (await stewardOf(request)) === church.id ? church : publicView(church);
}
