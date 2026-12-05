import { requireAnySteward } from "@/lib/auth";
import { json } from "@/lib/http";
import { PUBLIC_KINDS, publicTextProblem, type PublicKind } from "@/lib/public-text";
import { refuse } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Kinds a screen may check before its final save. The guide title needs the question, so it is checked only on share. */
const CHECKABLE: ReadonlySet<PublicKind> = new Set(PUBLIC_KINDS.filter((kind) => kind !== "guideTitle"));

/**
 * Steward only. `{ kind, text }`: the same answer the final save will give, asked when the pastor
 * leaves a step (round 4, L10: a seed name that blames someone was refused only at the final Plant,
 * after the goal and need screens). Nothing is stored.
 */
export async function POST(request: Request) {
  const denied = await requireAnySteward(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as { kind?: unknown; text?: unknown } | null;
  const kind = body?.kind as PublicKind;
  if (typeof body?.text !== "string" || !CHECKABLE.has(kind)) return refuse(request, 400, "missing", { error: "missing" });
  const problem = publicTextProblem(kind, body.text.slice(0, 2000));
  if (problem) return refuse(request, 400, problem);
  return json({ ok: true });
}
