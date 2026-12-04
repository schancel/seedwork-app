import fs from "node:fs";
import path from "node:path";
import type { Church } from "./domain";
import { buildDemoChurch } from "./demo-church";
import { ensureSubkey } from "./sign";

const FILE = path.join(process.cwd(), "data", "church-cache.json");

type Bag = { churches: Record<string, Church> };

function bag(): Bag {
  const g = globalThis as { __seedwork?: Bag };
  if (!g.__seedwork) g.__seedwork = load();
  return g.__seedwork;
}

function load(): Bag {
  try {
    if (fs.existsSync(FILE)) {
      const parsed = JSON.parse(fs.readFileSync(FILE, "utf8")) as Bag;
      if (parsed?.churches?.hills) return parsed;
    }
  } catch {
    /* reseed */
  }
  const demo = stamp(buildDemoChurch());
  const next = { churches: { hills: demo } };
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
  const found = bag().churches[id];
  return found ? structuredClone(found) : null;
}

export function saveChurch(church: Church) {
  bag().churches[church.id] = church;
  persist(bag());
}

export function resetDemo(): Church {
  const church = stamp(buildDemoChurch());
  saveChurch(church);
  return structuredClone(church);
}

export function publicChurch(church: Church): Church {
  return church;
}
