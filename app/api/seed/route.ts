import { requireSteward, stewardOf, validChurchId } from "@/lib/auth";
import type { Church } from "@/lib/domain";
import { completeJson } from "@/lib/llm";
import { publish } from "@/lib/nostr";
import { allow, clientIp, tooMany, refuse } from "@/lib/rate-limit";
import { followUp, OpError, outcomeOf, PUBLIC_OPS, SEED_OPS, type OpResult, type SeedBody } from "@/lib/seed-ops";
import { ConflictError, loadChurch, mutateChurch } from "@/lib/store";
import { json } from "@/lib/http";
import { churchScope, isSharedDemoChurch } from "@/lib/demo";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as SeedBody | null;
  if (!body || !validChurchId(body.churchId) || typeof body.op !== "string") {
    return refuse(request, 400, "missing", { error: "missing" });
  }
  const { churchId, op } = body;
  if (op !== "question" && !Object.hasOwn(SEED_OPS, op)) return refuse(request, 400, "op", { error: "op" });

  let steward = false;
  if (PUBLIC_OPS.has(op)) {
    steward = (await stewardOf(request)) === churchId;
    if (!steward && !((await allow("SEED_IP_LIMIT", clientIp(request))) && (await allow("SEED_CHURCH_LIMIT", churchId)))) return tooMany(request);
  } else {
    const denied = await requireSteward(request, churchId);
    if (denied) return denied;
    steward = true;
  }

  const scope = await churchScope(request);
  if (op === "question") {
    const church = await loadChurch(churchId, scope);
    const seed = church?.seeds.find((item) => item.id === body.seedId);
    if (!seed) return refuse(request, 404, "seed", { error: "seed" });
    const outcome = outcomeOf(body.outcome);
    const live = await completeJson("reflect", JSON.stringify({ phase: "questions", outcome, note: body.note, problem: seed.name }));
    const question = Array.isArray(live?.questions) && typeof live.questions[0] === "string" ? live.questions[0] : followUp(outcome);
    return json({ question });
  }

  let saved: { church: Church; result: OpResult } | null;
  try {
    const visitor = op === "plant" && isSharedDemoChurch(churchId);
    /* In a demo pastor session every op writes to that session's own copy (round 4, C). */
    saved = await mutateChurch(churchId, scope, (church) => {
      const result = SEED_OPS[op](church, body);
      /* In the shared demo a plant is a visitor's test, labelled as one (round 3, M8). */
      const planted = visitor ? church.seeds.find((seed) => seed.id === result.fields.seedId) : undefined;
      if (planted) planted.visitorPlant = true;
      return result;
    });
  } catch (error) {
    /* Short codes keep their old `error`; a long message (a cap) goes out in the reader's language. */
    if (error instanceof OpError) return refuse(request, error.status, error.key ?? error.code, error.key ? {} : { error: error.code });
    if (error instanceof ConflictError) return refuse(request, 409, "busy", { error: "busy" });
    throw error;
  }
  if (!saved) return refuse(request, 404, "unknown", { error: "unknown" });

  const { church, result } = saved;
  /* A demo session's copy is a test: nothing from it is published in the church's name. */
  if (result.note && !scope.demoSession) publish(church.id, result.note.tag, result.note.text);
  /* Only the steward gets the church back; a neighbour gets the op fields alone. */
  return json(steward ? { church, ...result.fields } : result.fields);
}
