import { refuse } from "@/lib/rate-limit";
import { requireSteward, validChurchId } from "@/lib/auth";
import { loadChurch } from "@/lib/store";
import { spoken, type HarvestGoal } from "@/lib/domain";
import { toolboxFor } from "@/lib/facts";
import { suggestGoals, type GoalSuggestion } from "@/lib/harvest-goal";
import { completeJson } from "@/lib/llm";
import { topicById } from "@/lib/topics";
import { json } from "@/lib/http";
import { churchScope } from "@/lib/demo";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { churchId?: string; topicId?: string } | null;
  if (!validChurchId(body?.churchId)) return refuse(request, 400, "missing", { error: "missing" });
  const denied = await requireSteward(request, body.churchId);
  if (denied) return denied;
  const church = await loadChurch(body.churchId, await churchScope(request));
  const topicId = body?.topicId || "";
  if (!church || !topicId) return refuse(request, 400, "missing", { error: "missing" });
  const fallback = suggestGoals(church, topicId);
  const topic = topicById(topicId);
  const box = toolboxFor(topic.issueId);
  const voices = church.voices
    .filter((voice) => voice.topicId === topic.id)
    .slice(-4)
    .map((voice) => spoken(voice.text));
  const similar = church.seeds
    .filter((seed) => seed.topicId === topic.id && seed.stage === "harvest")
    .slice(0, 2)
    .map((seed) => seed.goal?.line || seed.winLine);
  const live = await completeJson(
    "chat",
    JSON.stringify({
      instruction:
        "Suggest 2 harvest goals for one church seed. A harvest goal is the problem fully fixed, never a process step such as writing a letter or holding a meeting. Use the voices, the law, the responsible office, and similar past harvests. Each needs who delivers, what, a check anyone can verify, and one line. Community care only. Never oppose the government. Return JSON {\"goals\":[{\"who\":\"\",\"what\":\"\",\"measure\":\"\",\"byWhen\":\"\",\"line\":\"\"}]}",
      topicId,
      law: box.law[0] ?? "",
      office: box.who[0] ?? "",
      voices,
      similar,
      examples: fallback.map((goal) => goal.line),
    }),
  );
  const parsed = Array.isArray(live?.goals) ? live.goals.map(asGoal).filter((goal): goal is HarvestGoal => Boolean(goal)) : [];
  const goals: GoalSuggestion[] =
    parsed.length >= 2
      ? parsed.slice(0, 3).map((goal) => ({ ...goal, evidence: fallback[0]?.evidence ?? "Drawn from this church's history." }))
      : fallback;
  return json({ goals });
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
