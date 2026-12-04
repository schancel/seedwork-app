// Secrets and vars are set with `wrangler secret put` (or .dev.vars locally), so `wrangler types`
// does not see them in wrangler.jsonc. Declare them here.
interface CloudflareEnv {
  SESSION_SECRET?: string;
  KEY_ENC_SECRET?: string;
  DEMO_STEWARD_PASSPHRASE?: string;
  /** "1" shows the demo sign-in codes on the sign-in pages. Turn off before real churches use it. */
  SHOW_DEMO_CREDENTIALS?: string;
  DEMO_MENTOR_ID?: string;
  DEMO_MENTOR_PASSPHRASE?: string;
  TFF_API_KEY?: string;
  LLM_MODEL?: string;
    LLM_FALLBACK_MODELS?: string;
  LLM_BASE_URL?: string;
  /** Public local-news search used as evidence for reasoned causes (lib/news.ts). */
  NEWS_SEARCH_URL?: string;
}
