import { dayOf, type NeighbourHistory, type NeighbourSeed } from "./neighbour";

/**
 * What this phone keeps after a neighbour speaks into a seed or follows one: the seed (or
 * none, for a voice the pastor has but no seed yet) and when. Never their words. Each entry
 * is forgotten 30 days after it was made. Nothing here is sent anywhere.
 */
export type Remembered = { seedId: string | null; seedName: string | null; at: number; followed?: boolean };

export const MEMORY_DAYS = 30;
const DAY = 86400000;

export const memoryKey = (churchId: string) => `seedwork.spoken.${churchId}`;

const PHONE_KEY = "seedwork.phone";

/**
 * A random key this phone makes once and keeps, sent with each voice so that repeat sends count
 * once in "you and N others". It is not derived from anything about the phone or the person, and
 * the server keeps only a hash of it.
 */
export function phoneKey(): string {
  try {
    const kept = localStorage.getItem(PHONE_KEY);
    if (kept && /^[\w-]{16,64}$/.test(kept)) return kept;
    const made = crypto.randomUUID();
    localStorage.setItem(PHONE_KEY, made);
    return made;
  } catch {
    return "";
  }
}

function clean(value: unknown, now: number): Remembered | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const at = typeof item.at === "number" ? item.at : 0;
  if (!at || now - at > MEMORY_DAYS * DAY) return null;
  return {
    seedId: typeof item.seedId === "string" ? item.seedId : null,
    seedName: typeof item.seedName === "string" ? item.seedName : null,
    at,
    ...(item.followed === true ? { followed: true } : {}),
  };
}

/** Newest first, one entry per seed (and one for "no seed yet"). Older single-entry records are read too; any words they kept are dropped. */
export function readRemembered(churchId: string, now = Date.now()): Remembered[] {
  const raw = localStorage.getItem(memoryKey(churchId));
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    localStorage.removeItem(memoryKey(churchId));
    return [];
  }
  const items = (Array.isArray(parsed) ? parsed : [parsed]).map((item) => clean(item, now)).filter((item): item is Remembered => item !== null);
  const seen = new Set<string>();
  const kept = items
    .sort((a, b) => b.at - a.at)
    .filter((item) => {
      const key = item.seedId ?? "";
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  localStorage.setItem(memoryKey(churchId), JSON.stringify(kept));
  return kept;
}

export function remember(churchId: string, item: Remembered, now = Date.now()): Remembered[] {
  const current = readRemembered(churchId, now);
  /* Speaking into a seed this phone follows keeps it followed. */
  const followed = item.followed || current.some((entry) => item.seedId && entry.seedId === item.seedId && entry.followed);
  const next = [{ ...item, ...(followed ? { followed: true } : {}) }, ...current.filter((entry) => (entry.seedId ?? "") !== (item.seedId ?? ""))];
  localStorage.setItem(memoryKey(churchId), JSON.stringify(next));
  return next;
}

/** The latest dated thing that happened on a seed on or after the day the neighbour spoke or followed. */
export function latestSince(seed: NeighbourSeed, at: number): NeighbourHistory | undefined {
  const from = dayOf(at);
  return [...seed.history].filter((entry) => entry.at >= from && entry.kind !== "planted").sort((a, b) => b.at - a.at)[0];
}

/* What this phone did on a seed page, kept so the page reads the same after a reload (round 2, M3, M4). */

const handsKey = (churchId: string) => `seedwork.hands.${churchId}`;

/** Seed id -> the helper id the server stored when this phone lent a hand there. */
export function lentHands(churchId: string): Record<string, string> {
  try {
    const parsed = JSON.parse(localStorage.getItem(handsKey(churchId)) ?? "{}") as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
  } catch {
    return {};
  }
}

/** Keep the helper id the server returned. The nickname stays on the server only. */
export function rememberHand(churchId: string, seedId: string, helperId: string): void {
  localStorage.setItem(handsKey(churchId), JSON.stringify({ ...lentHands(churchId), [seedId]: helperId }));
}

/** Whether this phone follows the seed: a remembered entry marked followed, still within 30 days. */
export function isFollowing(churchId: string, seedId: string, now = Date.now()): boolean {
  return readRemembered(churchId, now).some((item) => item.seedId === seedId && item.followed === true);
}

export const AREA_CHOICE_KEY = "seedwork.area";

/** The rough-area box is ticked unless the neighbour unticked it on this phone. */
export function areaChoice(): boolean {
  try {
    return localStorage.getItem(AREA_CHOICE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function rememberAreaChoice(on: boolean): void {
  try {
    if (on) localStorage.removeItem(AREA_CHOICE_KEY);
    else localStorage.setItem(AREA_CHOICE_KEY, "off");
  } catch {
    /* Private mode: the choice lasts for this page only. */
  }
}
