import type { Church } from "./domain";
import { buildDemoChurch, historyStamp } from "./demo-church";
import { ensureSubkey } from "./sign";
import { jsonWritePaths, readJson, writeJson } from "./writable-json";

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

const PATHS = jsonWritePaths("church-cache.json");

type Bag = { churches: Record<string, Church>; historyStamp?: string };

function bag(): Bag {
  const g = globalThis as { __seedwork?: Bag };
  if (!g.__seedwork) g.__seedwork = load();
  return g.__seedwork;
}

function fresh(): Bag {
  return { churches: { hills: stamp(buildDemoChurch()) }, historyStamp: historyStamp() };
}

function savedBag(): Bag | null {
  const parsed = readJson<Bag>(PATHS);
  const hills = parsed?.churches?.hills;
  if (hills && hills.demoVersion === 4 && parsed.historyStamp === historyStamp()) return parsed;
  return null;
}

function load(): Bag {
  const saved = savedBag();
  if (saved) return saved;
  try {
    const next = fresh();
    persist(next);
    return next;
  } catch {
    /* History file missing or unreadable. Serve an empty bag rather than crashing the request. */
    return { churches: {}, historyStamp: historyStamp() };
  }
}

function persist(next: Bag) {
  writeJson(PATHS, next);
}

function stamp(church: Church): Church {
  const { pubkey } = ensureSubkey(church.id);
  church.pubkey = pubkey;
  return church;
}

export function getChurch(id: string): Church | null {
  let current = bag();
  if (current.historyStamp !== historyStamp()) {
    try {
      const next = fresh();
      (globalThis as { __seedwork?: Bag }).__seedwork = next;
      persist(next);
      current = next;
    } catch {
      current = bag();
    }
  }
  const found = current.churches[id];
  if (!found) return null;
  if (wakeDue(found)) persist(current);
  return structuredClone(found);
}

export function saveChurch(church: Church) {
  bag().churches[church.id] = church;
  persist(bag());
}

export function resetDemo(): Church {
  try {
    const next = fresh();
    (globalThis as { __seedwork?: Bag }).__seedwork = next;
    persist(next);
    return structuredClone(next.churches.hills);
  } catch {
    const hills = bag().churches.hills;
    if (hills) return structuredClone(hills);
    throw new Error("Demo church is unavailable");
  }
}

export function publicChurch(church: Church): Church {
  return church;
}
