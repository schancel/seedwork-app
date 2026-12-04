// STUB: replaced by the D1/auth branch
import type { D1Database, ExecutionContext, ImagesBinding, R2Bucket } from "@cloudflare/workers-types";

export type CloudflareEnv = {
  DB: D1Database;
  PHOTOS: R2Bucket;
  IMAGES: ImagesBinding;
};

export function cf(): { env: CloudflareEnv; ctx: ExecutionContext } {
  throw new Error("STUB: lib/cf.ts is replaced by the D1/auth branch");
}

export function background(p: Promise<unknown>): void {
  void p.catch(() => undefined);
}
