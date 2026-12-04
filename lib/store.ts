// STUB: replaced by the D1/auth branch
import type { Church } from "@/lib/domain";

export async function loadChurch(id: string): Promise<Church | null> {
  void id;
  throw new Error("STUB: lib/store.ts is replaced by the D1/auth branch");
}

export async function mutateChurch<T>(
  id: string,
  fn: (church: Church) => T | Promise<T>,
): Promise<{ church: Church; result: T } | null> {
  void id;
  void fn;
  throw new Error("STUB: lib/store.ts is replaced by the D1/auth branch");
}
