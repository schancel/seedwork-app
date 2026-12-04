import { cf } from "./cf";
import { makeT, requestLocale, tEn, type MessageKey, type Vars } from "./i18n";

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

/**
 * An API refusal: `{ error, code }`. The client translates `code` (errors.<code>); `error` is the
 * message in the reader's language (seedwork_lang cookie, then Accept-Language), unless `error`
 * is given: machine codes ("sign in", "unknown", …) keep their old value for compatibility.
 */
export function refuse(
  request: Request | null,
  status: number,
  code: string,
  options: { vars?: Vars; error?: string; headers?: Record<string, string> } = {},
): Response {
  const t = request ? makeT(requestLocale(request)) : tEn;
  const error = options.error ?? t(`errors.${code}` as MessageKey, options.vars);
  return Response.json({ error, code }, { status, headers: { "Cache-Control": "no-store", ...options.headers } });
}

export function tooMany(request: Request | null = null): Response {
  return refuse(request, 429, "tooManyTries", { headers: { "Retry-After": "60" } });
}
