// Secrets and vars are set with `wrangler secret put` (or .dev.vars locally), so `wrangler types`
// does not see them in wrangler.jsonc. Declare them here.
interface CloudflareEnv {
  SESSION_SECRET?: string;
  KEY_ENC_SECRET?: string;
  DEMO_STEWARD_PASSPHRASE?: string;
  TFF_API_KEY?: string;
  LLM_MODEL?: string;
  LLM_BASE_URL?: string;
}
