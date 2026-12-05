import { refuse } from "@/lib/rate-limit";
import { requireSteward, validChurchId } from "@/lib/auth";
import { loadChurch } from "@/lib/store";
import { draftContext, fallbackDraft } from "@/lib/step-draft";
import { completeJson } from "@/lib/llm";
import { json } from "@/lib/http";
import { churchScope } from "@/lib/demo";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    churchId?: string;
    seedId?: string;
    tacticId?: string;
    step?: string;
  } | null;
  if (!validChurchId(body?.churchId)) return refuse(request, 400, "missing", { error: "missing" });
  const denied = await requireSteward(request, body.churchId);
  if (denied) return denied;
  const church = await loadChurch(body.churchId, await churchScope(request));
  const seed = church?.seeds.find((item) => item.id === body?.seedId);
  const step = body?.step?.trim() ?? "";
  if (!church || !seed || !step) return refuse(request, 400, "missing", { error: "missing" });
  const tacticId = body?.tacticId || "written-request";
  const fallback = fallbackDraft(church, seed, step, tacticId);
  const live = await completeJson(
    "chat",
    JSON.stringify({
      instruction:
        "Write one short paragraph the pastor can send. Community care only. Never oppose the government. No list, no second paragraph. Return JSON {\"draft\": \"...\"}.",
      ...draftContext(church, seed, step, tacticId),
    }),
  );
  const draft = typeof live?.draft === "string" && live.draft.trim() ? live.draft.trim() : fallback;
  return json({ draft });
}
