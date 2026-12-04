import { getChurch, saveChurch } from "@/lib/cache";
import { nextStage } from "@/lib/domain";
import type { Outcome } from "@/lib/domain";
import { completeJson } from "@/lib/llm";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function followUp(outcome: Outcome): string {
  if (outcome === "worked") return "What changed that you could point to?";
  if (outcome === "partly") return "What moved, even a little?";
  return "What did you learn about the fit of this step?";
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    churchId?: string;
    op?: string;
    topicId?: string;
    name?: string;
    need?: "voice" | "hands";
    seedId?: string;
    tacticId?: string;
    text?: string;
    outcome?: Outcome;
    note?: string;
    answer?: string;
    nickname?: string;
    whatsapp?: string;
    kind?: "posted" | "help";
  } | null;
  const church = body?.churchId ? getChurch(body.churchId) : null;
  if (!church || !body) return NextResponse.json({ error: "missing" }, { status: 400 });

  if (body.op === "plant") {
    const topic = church.topics.find((item) => item.id === body.topicId) ?? church.topics[0];
    const seed = {
      id: `seed-${Date.now().toString(36)}`,
      topicId: topic.id,
      name: (body.name || topic.title).trim(),
      summary: topic.summary,
      stage: "seed" as const,
      need: body.need === "voice" ? ("voice" as const) : ("hands" as const),
      helpers: [],
      createdAt: Date.now(),
    };
    church.seeds.unshift(seed);
    saveChurch(church);
    const link = `/c/${church.id}/seed/${seed.id}`;
    return NextResponse.json({
      church,
      seedId: seed.id,
      draft: `${church.name} planted “${seed.name}”. Add your voice: ${link}`,
    });
  }

  const seed = church.seeds.find((item) => item.id === body.seedId);
  if (!seed) return NextResponse.json({ error: "seed" }, { status: 404 });

  if (body.op === "action") {
    const text = (body.text || "A next step").trim();
    seed.action = {
      tacticId: body.tacticId || "community-meeting",
      text,
      draft: `You’re invited. ${text} ${church.name}.`,
    };
    saveChurch(church);
    return NextResponse.json({ church });
  }

  if (body.op === "join") {
    seed.helpers.unshift({
      id: `h-${Date.now().toString(36)}`,
      nickname: body.nickname?.trim() || "A neighbour",
      whatsapp: body.whatsapp?.trim() || undefined,
      kind: body.kind === "posted" ? "posted" : "help",
      createdAt: Date.now(),
    });
    saveChurch(church);
    return NextResponse.json({ church });
  }

  if (body.op === "question") {
    const outcome = body.outcome ?? "partly";
    const live = await completeJson("reflect", JSON.stringify({ phase: "questions", outcome, note: body.note, problem: seed.name }));
    const question = Array.isArray(live?.questions) && typeof live.questions[0] === "string" ? live.questions[0] : followUp(outcome);
    return NextResponse.json({ question });
  }

  if (body.op === "happened") {
    const outcome = body.outcome ?? "partly";
    const note = body.note?.trim() ?? "";
    const live = await completeJson(
      "reflect",
      JSON.stringify({ phase: "lesson", outcome, note, answer: body.answer, problem: seed.name }),
    );
    const summary =
      typeof live?.summary === "string"
        ? live.summary
        : `${outcome === "worked" ? "This step worked." : outcome === "partly" ? "This step partly worked." : "This step did not move it."} ${note}`.trim();
    const previous = seed.stage;
    seed.stage = nextStage(seed.stage);
    church.lessons.unshift({
      id: `lesson-${Date.now().toString(36)}`,
      tacticId: seed.action?.tacticId || "community-meeting",
      seedId: seed.id,
      outcome,
      note,
      summary,
      createdAt: Date.now(),
    });
    saveChurch(church);
    return NextResponse.json({ church, summary, stage: seed.stage, previous });
  }

  return NextResponse.json({ error: "op" }, { status: 400 });
}
