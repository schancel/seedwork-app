import fs from "node:fs";
import path from "node:path";
import type { Church } from "./domain";
import { buildDemoChurch, historyStamp } from "./demo-church";
import { ensureSubkey } from "./sign";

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

const FILE = path.join(process.cwd(), "data", "church-cache.json");

type Bag = { churches: Record<string, Church>; historyStamp?: string };

function bag(): Bag {
  const g = globalThis as { __seedwork?: Bag };
  if (!g.__seedwork) g.__seedwork = load();
  return g.__seedwork;
}

function fresh(): Bag {
  return { churches: { hills: stamp(buildDemoChurch()) }, historyStamp: historyStamp() };
}

function load(): Bag {
  const stampNow = historyStamp();
  try {
    if (fs.existsSync(FILE)) {
      const parsed = JSON.parse(fs.readFileSync(FILE, "utf8")) as Bag;
      const hills = parsed?.churches?.hills;
      if (hills && hills.demoVersion === 3 && parsed.historyStamp === stampNow) return parsed;
    }
  } catch {
    /* reseed */
  }
  const next = fresh();
  persist(next);
  return next;
}

function persist(next: Bag) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(next));
}

function stamp(church: Church): Church {
  const { pubkey } = ensureSubkey(church.id);
  church.pubkey = pubkey;
  return church;
}

export function getChurch(id: string): Church | null {
  const current = bag();
  if (current.historyStamp !== historyStamp()) {
    const next = fresh();
    (globalThis as { __seedwork?: Bag }).__seedwork = next;
    persist(next);
  }
  const found = bag().churches[id];
  if (!found) return null;
  if (wakeDue(found)) persist(bag());
  return structuredClone(found);
}

export function saveChurch(church: Church) {
  bag().churches[church.id] = church;
  persist(bag());
}

export function resetDemo(): Church {
  const next = fresh();
  (globalThis as { __seedwork?: Bag }).__seedwork = next;
  persist(next);
  return structuredClone(next.churches.hills);
}

export function publicChurch(church: Church): Church {
  return church;
}
