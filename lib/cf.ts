import { getCloudflareContext } from "@opennextjs/cloudflare";

/** The Worker bindings (DB, PHOTOS, IMAGES, secrets) and execution context for this request. */
export function cf(): { env: CloudflareEnv; ctx: ExecutionContext } {
  const { env, ctx } = getCloudflareContext();
  return { env, ctx: ctx as ExecutionContext };
}

/** A string secret or var from the Worker env, falling back to process.env (next dev, tests). */
export function secret(name: keyof CloudflareEnv): string | undefined {
  let value: unknown;
  try {
    value = cf().env[name];
  } catch {
    /* outside a request */
  }
  if (typeof value !== "string") value = process.env[name];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

/**
 * Keep work running after the response is sent. A bare `void promise` is killed
 * when a Worker returns; waitUntil keeps it alive. Failures are logged, never thrown.
 */
export function background(p: Promise<unknown>): void {
  const guarded = p.catch((error: unknown) => {
    console.error("background task failed", error instanceof Error ? error.message : error);
  });
  try {
    cf().ctx.waitUntil(guarded);
  } catch {
    /* No request context: the promise still runs on its own. */
  }
}
