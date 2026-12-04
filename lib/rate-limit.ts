import { cf } from "./cf";

/** Every Workers Rate Limiting binding in wrangler.jsonc. */
type Limiter = "LOGIN_LIMIT" | "LOGIN_ID_LIMIT" | "VOICE_LIMIT" | "VOICE_CHURCH_LIMIT" | "SEED_IP_LIMIT" | "SEED_CHURCH_LIMIT" | "QUESTION_LIMIT" | "PASSPHRASE_LIMIT" | "MODEL_LIMIT";

/** The caller's IP as Cloudflare saw it. "unknown" outside Cloudflare (next dev). */
export function clientIp(request: Request): string {
  return request.headers.get("cf-connecting-ip")?.trim() || "unknown";
}

/**
 * True when this key may proceed. Uses the Workers Rate Limiting binding
 * (wrangler.jsonc `ratelimits`); allows when the binding is absent (next dev, tests)
 * or errors, so a limiter outage never takes the app down.
 */
export async function allow(limiter: Limiter, key: string): Promise<boolean> {
  let binding: RateLimit | undefined;
  try {
    binding = (cf().env as Partial<Pick<CloudflareEnv, Limiter>>)[limiter];
  } catch {
    return true;
  }
  if (!binding) return true;
  try {
    const { success } = await binding.limit({ key });
    return success;
  } catch (error) {
    console.warn(`${limiter} failed; allowing`, error instanceof Error ? error.message : error);
    return true;
  }
}

export function tooMany(): Response {
  return Response.json({ error: "Too many tries. Wait a minute and try again." }, { status: 429, headers: { "Retry-After": "60", "Cache-Control": "no-store" } });
}
