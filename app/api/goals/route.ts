import { getChurch } from "@/lib/cache";
import type { HarvestGoal } from "@/lib/domain";
import { suggestGoals, type GoalSuggestion } from "@/lib/harvest-goal";
import { completeJson } from "@/lib/llm";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { churchId?: string; topicId?: string } | null;
  const church = body?.churchId ? getChurch(body.churchId) : null;
  const topicId = body?.topicId || "";
  if (!church || !topicId) return NextResponse.json({ error: "missing" }, { status: 400 });
  const fallback = suggestGoals(church, topicId);
  const live = await completeJson(
    "chat",
    JSON.stringify({
      instruction:
        "Suggest 2 concrete harvest goals for one church seed. Each needs who delivers, what, a check anyone can verify, and one line in the future tense. Community care only. Never oppose the government. Return JSON {\"goals\":[{\"who\":\"\",\"what\":\"\",\"measure\":\"\",\"byWhen\":\"\",\"line\":\"\"}]}",
      topicId,
      examples: fallback.map((goal) => goal.line),
    }),
  );
  const parsed = Array.isArray(live?.goals) ? live.goals.map(asGoal).filter((goal): goal is HarvestGoal => Boolean(goal)) : [];
  const goals: GoalSuggestion[] =
    parsed.length >= 2
      ? parsed.slice(0, 3).map((goal) => ({ ...goal, evidence: fallback[0]?.evidence ?? "Drawn from this church's history." }))
      : fallback;
  return NextResponse.json({ goals });
}

function asGoal(value: unknown): HarvestGoal | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const who = typeof row.who === "string" ? row.who.trim() : "";
  const what = typeof row.what === "string" ? row.what.trim() : "";
  const measure = typeof row.measure === "string" ? row.measure.trim() : "";
  const line = typeof row.line === "string" ? row.line.trim() : "";
  if (!who || !what || !measure || !line) return null;
  const byWhen = typeof row.byWhen === "string" && row.byWhen.trim() ? row.byWhen.trim() : undefined;
  return { who, what, measure, byWhen, line };
}
