import { loadLessons, loadTactics } from "@/lib/brain";
import { fallbackChat } from "@/lib/fallback";
import { asStrings, completeJson } from "@/lib/llm";
import { json } from "@/lib/http";
import { modelRequest } from "@/lib/model-gate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const gate = await modelRequest<{
    tacticId?: string;
    problem?: string;
    message?: string;
    history?: { role?: string; text?: string }[];
  }>(request);
  if (gate.denied) return gate.denied;
  const body = gate.body;
  const tactic = loadTactics().find((item) => item.id === body?.tacticId) ?? null;
  const message = body?.message?.trim() ?? "";
  const problem = body?.problem?.trim() || "this problem";
  const cached = fallbackChat(message || problem, tactic, problem);
  const history = (body?.history ?? [])
    .filter((turn) => turn && typeof turn.text === "string")
    .slice(-8)
    .map((turn) => ({ role: turn.role === "pastor" ? "pastor" : "companion", text: turn.text }));

  const live = await completeJson(
    "chat",
    JSON.stringify({
      problem,
      chosen: tactic,
      lessons: (await loadLessons()).slice(0, 12).map((file) => file.body.slice(0, 600)),
      history,
      message,
    }),
  );
  const reply = typeof live?.reply === "string" ? live.reply.trim() : "";
  if (!reply) return json({ source: "cached", ...cached });
  const options = asStrings(live?.options, 3);
  return json({
    source: "live",
    reply,
    options: options.length ? options : cached.options,
  });
}
