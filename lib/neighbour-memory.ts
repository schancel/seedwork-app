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
  const next = [item, ...current.filter((entry) => (entry.seedId ?? "") !== (item.seedId ?? ""))];
  localStorage.setItem(memoryKey(churchId), JSON.stringify(next));
  return next;
}

/** The latest dated thing that happened on a seed on or after the day the neighbour spoke or followed. */
export function latestSince(seed: NeighbourSeed, at: number): NeighbourHistory | undefined {
  const from = dayOf(at);
  return [...seed.history].filter((entry) => entry.at >= from && entry.kind !== "planted").sort((a, b) => b.at - a.at)[0];
}
