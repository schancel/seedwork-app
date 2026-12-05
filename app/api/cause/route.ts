import { requireSteward, validChurchId } from "@/lib/auth";
import { CAUSE_OPS, type CauseBody, type CauseResult } from "@/lib/cause-ops";
import { applyReasoned, lookOutcome, reasonCause, type ApplyOutcome } from "@/lib/cause-reason";
import { placeShapeOk, suburbOf } from "@/lib/cause-core";
import { loadCauseTypes } from "@/lib/causes";
import type { Church } from "@/lib/domain";
import { json } from "@/lib/http";
import { allow, refuse, tooMany } from "@/lib/rate-limit";
import { OpError } from "@/lib/op-error";
import { ConflictError, loadChurch, mutateChurch } from "@/lib/store";
import { churchScope } from "@/lib/demo";

export const dynamic = "force-dynamic";

/** Steward only: the hint catalogue fields the pastor screens show (health risk, harvest hint). */
export async function GET(request: Request) {
  const churchId = new URL(request.url).searchParams.get("churchId");
  if (!validChurchId(churchId)) return refuse(request, 400, "missing", { error: "missing" });
  const denied = await requireSteward(request, churchId);
  if (denied) return denied;
  return json({ types: loadCauseTypes().map((type) => ({ id: type.id, healthRisk: type.healthRisk, harvestWhen: type.harvestWhen, howToCheck: type.howToCheck })) });
}

/**
 * Steward only. Ops: confirm, reject, undo, unlink, link, create (lib/cause-ops.ts), and `reason`:
 * "Look for a shared cause" on one place (one model call and a few news searches, MODEL_LIMIT).
 * Nothing here is ever published to Nostr.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as CauseBody | null;
  if (!body || !validChurchId(body.churchId) || typeof body.op !== "string") return refuse(request, 400, "missing", { error: "missing" });
  const { churchId, op } = body;
  if (op !== "reason" && !Object.hasOwn(CAUSE_OPS, op)) return refuse(request, 400, "op", { error: "op" });
  const denied = await requireSteward(request, churchId);
  if (denied) return denied;
  if (!(await allow(op === "reason" ? "MODEL_LIMIT" : "SEED_CHURCH_LIMIT", churchId))) return tooMany(request);
  const scope = await churchScope(request);

  if (op === "reason") {
    const raw = (body.place ?? "").trim();
    if (!placeShapeOk(raw)) return refuse(request, 400, "causePlace");
    const place = suburbOf(raw);
    const church = await loadChurch(churchId, scope);
    if (!church) return refuse(request, 404, "unknown", { error: "unknown" });
    /* The model and the news run outside mutateChurch (it may retry); only the result is saved. */
    const reasoned = await reasonCause(church, place);
    if (!reasoned) return json({ church, outcome: lookOutcome(null) });
    let saved: { church: Church; result: ApplyOutcome } | null;
    try {
      saved = await mutateChurch(churchId, scope, (fresh) => applyReasoned(fresh, reasoned));
    } catch (error) {
      if (error instanceof ConflictError) return refuse(request, 409, "busy", { error: "busy" });
      throw error;
    }
    if (!saved) return refuse(request, 404, "unknown", { error: "unknown" });
    const { outcome, cause } = saved.result;
    return json({ church: saved.church, outcome: lookOutcome(outcome), causeId: outcome === "rejected" ? undefined : cause?.id });
  }

  let saved: { church: Church; result: CauseResult } | null;
  try {
    const now = Date.now();
    saved = await mutateChurch(churchId, scope, (church) => CAUSE_OPS[op](church, body, now));
  } catch (error) {
    if (error instanceof OpError) return refuse(request, error.status, error.key ?? error.code, error.key ? {} : { error: error.code });
    if (error instanceof ConflictError) return refuse(request, 409, "busy", { error: "busy" });
    throw error;
  }
  if (!saved) return refuse(request, 404, "unknown", { error: "unknown" });
  return json({ church: saved.church, ...saved.result });
}
