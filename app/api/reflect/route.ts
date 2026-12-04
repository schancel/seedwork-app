import { requireAnySteward } from "@/lib/auth";
import { fallbackLesson, fallbackQuestions } from "@/lib/fallback";
import { asStrings, completeJson } from "@/lib/llm";
import type { Outcome } from "@/lib/types";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function outcomeOf(value: unknown): Outcome {
  if (value === "worked" || value === "partly" || value === "didnt") return value;
  return "partly";
}

export async function POST(request: Request) {
  const denied = await requireAnySteward(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as {
    phase?: string;
    outcome?: string;
    note?: string;
    tacticName?: string;
    problem?: string;
    answers?: { q?: string; a?: string }[];
  } | null;
  const outcome = outcomeOf(body?.outcome);
  const note = body?.note?.trim() ?? "";
  const tacticName = body?.tacticName?.trim() || "This response";
  const problem = body?.problem?.trim() || "the problem";
  const answers = (body?.answers ?? [])
    .filter((item) => item && typeof item.q === "string")
    .map((item) => ({ q: item.q!.trim(), a: (item.a ?? "").trim() }));

  if (body?.phase === "lesson") {
    const cached = fallbackLesson({ outcome, note, tacticName, problem, answers });
    const live = await completeJson("reflect", JSON.stringify({ phase: "lesson", outcome, note, tacticName, problem, answers }));
    const summary = typeof live?.summary === "string" ? live.summary.trim() : "";
    return NextResponse.json({ source: summary ? "live" : "cached", summary: summary || cached });
  }

  const cached = fallbackQuestions(outcome);
  const live = await completeJson("reflect", JSON.stringify({ phase: "questions", outcome, note, tacticName, problem }));
  const questions = asStrings(live?.questions, 2);
  return NextResponse.json({ source: questions.length ? "live" : "cached", questions: questions.length ? questions : cached });
}
