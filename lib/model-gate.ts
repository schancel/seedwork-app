import { stewardOf } from "./auth";
import { json, MAX_MODEL_BODY, readJson } from "./http";
import { allow, tooMany } from "./rate-limit";

/**
 * The model routes (chat, reflect, gap, classify): a signed-in steward, at most
 * MODEL_LIMIT calls a minute per church, and a JSON body of at most 16 KB.
 */
export async function modelRequest<T>(request: Request): Promise<{ body: T | null; denied?: undefined } | { denied: Response }> {
  const churchId = await stewardOf(request);
  if (!churchId) return { denied: json({ error: "sign in" }, { status: 401 }) };
  if (!(await allow("MODEL_LIMIT", churchId))) return { denied: tooMany() };
  const body = await readJson<T>(request, MAX_MODEL_BODY);
  if (body === "too large") return { denied: json({ error: "That is too long to send." }, { status: 413 }) };
  return { body };
}
