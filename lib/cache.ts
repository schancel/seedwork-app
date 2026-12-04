/**
 * TEMPORARY. Church state moved to D1 (lib/store.ts). This file only keeps
 * app/api/voice/route.ts compiling until the photo-pipeline branch, which
 * rewrites that route against lib/store.ts, is merged. Delete it then.
 * A synchronous read cannot reach D1, so these always fail at runtime.
 */
import type { Church } from "./domain";

export function getChurch(_id: string): Church | null {
  throw new Error("lib/cache.ts is retired; use loadChurch from lib/store.ts");
}

export function saveChurch(_church: Church): void {
  throw new Error("lib/cache.ts is retired; use mutateChurch from lib/store.ts");
}
