import { requireSteward, stewardOf, validChurchId } from "@/lib/auth";
import type { Church } from "@/lib/domain";
import { completeJson } from "@/lib/llm";
import { publish } from "@/lib/nostr";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";
import { followUp, OpError, outcomeOf, PUBLIC_OPS, SEED_OPS, type OpResult, type SeedBody } from "@/lib/seed-ops";
import { ConflictError, loadChurch, mutateChurch } from "@/lib/store";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as SeedBody | null;
  if (!body || !validChurchId(body.churchId) || typeof body.op !== "string") {
    return NextResponse.json({ error: "missing" }, { status: 400 });
  }
  const { churchId, op } = body;
  if (op !== "question" && !Object.hasOwn(SEED_OPS, op)) return NextResponse.json({ error: "op" }, { status: 400 });

  let steward = false;
  if (PUBLIC_OPS.has(op)) {
    steward = (await stewardOf(request)) === churchId;
    if (!steward && !((await allow("SEED_IP_LIMIT", clientIp(request))) && (await allow("SEED_CHURCH_LIMIT", churchId)))) return tooMany();
  } else {
    const denied = await requireSteward(request, churchId);
    if (denied) return denied;
    steward = true;
  }

  if (op === "question") {
    const church = await loadChurch(churchId);
    const seed = church?.seeds.find((item) => item.id === body.seedId);
    if (!seed) return NextResponse.json({ error: "seed" }, { status: 404 });
    const outcome = outcomeOf(body.outcome);
    const live = await completeJson("reflect", JSON.stringify({ phase: "questions", outcome, note: body.note, problem: seed.name }));
    const question = Array.isArray(live?.questions) && typeof live.questions[0] === "string" ? live.questions[0] : followUp(outcome);
    return NextResponse.json({ question });
  }

  let saved: { church: Church; result: OpResult } | null;
  try {
    saved = await mutateChurch(churchId, (church) => SEED_OPS[op](church, body));
  } catch (error) {
    if (error instanceof OpError) return NextResponse.json({ error: error.code }, { status: error.status });
    if (error instanceof ConflictError) return NextResponse.json({ error: "busy" }, { status: 409 });
    throw error;
  }
  if (!saved) return NextResponse.json({ error: "unknown" }, { status: 404 });

  const { church, result } = saved;
  if (result.note) publish(church.id, result.note.tag, result.note.text);
  /* Only the steward gets the church back; a neighbour gets the op fields alone. */
  return NextResponse.json(steward ? { church, ...result.fields } : result.fields);
}
