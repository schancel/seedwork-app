import { requireAnySteward } from "@/lib/auth";
import { loadLessons, loadTactics } from "@/lib/brain";
import { fallbackChat } from "@/lib/fallback";
import { asStrings, completeJson } from "@/lib/llm";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const denied = await requireAnySteward(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as {
    tacticId?: string;
    problem?: string;
    message?: string;
    history?: { role?: string; text?: string }[];
  } | null;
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
  if (!reply) return NextResponse.json({ source: "cached", ...cached });
  const options = asStrings(live?.options, 3);
  return NextResponse.json({
    source: "live",
    reply,
    options: options.length ? options : cached.options,
  });
}
