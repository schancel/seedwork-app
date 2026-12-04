import { getChurch, saveChurch } from "@/lib/cache";
import { outcomeCopy, type Outcome } from "@/lib/domain";
import { goalFromLine } from "@/lib/harvest-goal";
import { approveMilestone, completeMilestone, freshPlan, joinTask } from "@/lib/milestones";
import { completeJson } from "@/lib/llm";
import { publishNote } from "@/lib/sign";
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
    winLine?: string;
    goal?: { who?: string; what?: string; measure?: string; byWhen?: string; line?: string };
    need?: "voice" | "hands";
    until?: number;
    story?: string;
    seedId?: string;
    tacticId?: string;
    text?: string;
    outcome?: Outcome;
    note?: string;
    answer?: string;
    draft?: string;
    nickname?: string;
    whatsapp?: string;
    kind?: "posted" | "help";
    taskId?: string;
  } | null;
  const church = body?.churchId ? getChurch(body.churchId) : null;
  if (!church || !body) return NextResponse.json({ error: "missing" }, { status: 400 });

  if (body.op === "plant") {
    const topic = church.topics.find((item) => item.id === body.topicId) ?? church.topics[0];
    const winLine = (body.winLine || body.goal?.line || "").trim();
    const shaped = goalFromLine(topic.id, winLine || topic.title);
    const goal = {
      who: body.goal?.who?.trim() || shaped.who,
      what: body.goal?.what?.trim() || shaped.what,
      measure: body.goal?.measure?.trim() || winLine || shaped.measure,
      byWhen: body.goal?.byWhen?.trim() || undefined,
      line: winLine || topic.title,
    };
    const id = `seed-${Date.now().toString(36)}`;
    const seed = {
      id,
      topicId: topic.id,
      name: (body.name || topic.title).trim(),
      summary: topic.summary,
      winLine: goal.line,
      goal,
      stage: "seed" as const,
      need: body.need === "voice" ? ("voice" as const) : ("hands" as const),
      helpers: [],
      history: [
        {
          id: `planted-${Date.now().toString(36)}`,
          at: Date.now(),
          kind: "planted" as const,
          text: `Planted. Harvest when: ${winLine || topic.title}.`,
        },
      ],
      milestones: freshPlan(id, Date.now()),
      createdAt: Date.now(),
    };
    church.seeds.unshift(seed);
    saveChurch(church);
    void publishNote(church.id, "plant", `${seed.name}: ${seed.winLine}`, `${goal.who} delivers ${goal.what}. Check: ${goal.measure}.`);
    const link = `/c/${church.id}/seed/${seed.id}`;
    return NextResponse.json({
      church,
      seedId: seed.id,
      draft: `${church.name} planted “${seed.name}”. Add your voice: ${link}`,
    });
  }

  const seed = church.seeds.find((item) => item.id === body.seedId);
  if (!seed) return NextResponse.json({ error: "seed" }, { status: 404 });

  if (body.op === "approve") {
    const title = body.text?.trim();
    const milestone = approveMilestone(seed, title);
    if (!milestone) return NextResponse.json({ error: "milestone" }, { status: 400 });
    saveChurch(church);
    void publishNote(church.id, "step", `${seed.name}: approved ${milestone.title}`);
    return NextResponse.json({ church, milestone });
  }

  if (body.op === "task") {
    const task = joinTask(seed, body.taskId || "", body.nickname || "A neighbour");
    if (!task) return NextResponse.json({ error: "task" }, { status: 400 });
    saveChurch(church);
    return NextResponse.json({ church, done: task.done, goal: task.goal, unit: task.unit, title: task.title });
  }

  if (body.op === "action") {
    const text = (body.text || "A next step").trim();
    seed.action = {
      tacticId: body.tacticId || "community-meeting",
      text,
      draft: body.draft?.trim() || `You’re invited. ${text} ${church.name}.`,
    };
    if (body.taskId) {
      for (const milestone of seed.milestones ?? []) {
        const task = milestone.tasks.find((item) => item.id === body.taskId);
        if (task) task.draft = seed.action.draft;
      }
    }
    saveChurch(church);
    void publishNote(church.id, "step", `${seed.name}: ${text}`);
    return NextResponse.json({ church });
  }

  if (body.op === "fallow") {
    const until = typeof body.until === "number" ? body.until : Date.now() + 14 * 86400000;
    seed.fallowUntil = until;
    seed.fallowNote = body.note?.trim() || undefined;
    seed.history.push({ id: `fallow-${Date.now().toString(36)}`, at: Date.now(), kind: "fallow", text: seed.fallowNote || "Resting." });
    saveChurch(church);
    void publishNote(church.id, "fallow", `${seed.name} resting until ${new Date(until).toDateString()}`);
    return NextResponse.json({ church, until });
  }

  if (body.op === "wake") {
    seed.fallowUntil = null;
    seed.history.push({ id: `woke-${Date.now().toString(36)}`, at: Date.now(), kind: "woke", text: "The pastor woke this seed." });
    saveChurch(church);
    void publishNote(church.id, "wake", `${seed.name} is awake.`);
    return NextResponse.json({ church });
  }

  if (body.op === "harvest") {
    const story = (body.story || body.note || seed.winLine).trim();
    seed.stage = "harvest";
    seed.story = story;
    seed.fallowUntil = null;
    seed.history.push({ id: `harvest-${Date.now().toString(36)}`, at: Date.now(), kind: "harvest", text: story });
    saveChurch(church);
    void publishNote(church.id, "harvest", `${seed.name}: ${story}`);
    return NextResponse.json({ church });
  }

  if (body.op === "replant") {
    seed.stage = "plant";
    seed.fallowUntil = null;
    seed.history.push({
      id: `replant-${Date.now().toString(36)}`,
      at: Date.now(),
      kind: "replant",
      text: "Replanted. The earlier story stays.",
    });
    saveChurch(church);
    void publishNote(church.id, "replant", `${seed.name} replanted.`);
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
    const copy = outcomeCopy(outcome);
    const bare = /^(worked|partly|didnt|didn't|did not)$/i.test(note);
    const summary = bare || !note ? copy.sentence : note;
    const previous = seed.stage;
    completeMilestone(seed, outcome, summary);
    seed.stage = seed.stage === "harvest" ? "harvest" : seed.stage === "seed" ? "sprout" : seed.stage === "sprout" ? "plant" : "plant";
    seed.history.push({ id: `step-${Date.now().toString(36)}`, at: Date.now(), kind: "step", text: summary, outcome });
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
    void publishNote(church.id, "step", `${seed.name}: ${summary}`);
    return NextResponse.json({ church, summary, stage: seed.stage, previous });
  }

  return NextResponse.json({ error: "op" }, { status: 400 });
}
