import { mentorOf } from "@/lib/auth";
import { answerQuestion, keepAnswer, mentorQuestion, shareLesson } from "@/lib/mentor-store";
import { loadChurch } from "@/lib/store";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const MAX_ANSWER = 4000;

async function view(mentorId: string, id: string) {
  const question = await mentorQuestion(mentorId, id);
  if (!question) return null;
  const church = await loadChurch(question.churchId);
  return {
    id: question.id,
    churchName: church?.name ?? "",
    body: question.body,
    context: question.context,
    status: question.status,
    answer: question.answer,
    keep: question.keep,
    shared: question.shared,
    createdAt: question.createdAt,
    answeredAt: question.answeredAt,
  };
}

/** Mentor only, and only while the link to that church is active. */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const mentor = await mentorOf(request);
  if (!mentor) return NextResponse.json({ error: "sign in" }, { status: 401 });
  const question = await view(mentor.id, id);
  if (!question) return NextResponse.json({ error: "unknown" }, { status: 404 });
  return NextResponse.json(question, { headers: { "Cache-Control": "no-store" } });
}

/**
 * `{ op: "answer", answer }` saves the answer (and can change it).
 * `{ op: "keep", keep }` marks it worth keeping.
 * `{ op: "share", title }` adds a kept answer to the guide every companion reads.
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const mentor = await mentorOf(request);
  if (!mentor) return NextResponse.json({ error: "sign in" }, { status: 401 });
  const question = await mentorQuestion(mentor.id, id);
  if (!question) return NextResponse.json({ error: "unknown" }, { status: 404 });
  const body = (await request.json().catch(() => null)) as { op?: unknown; answer?: unknown; keep?: unknown; title?: unknown } | null;

  if (body?.op === "answer") {
    const answer = typeof body.answer === "string" ? body.answer.trim().slice(0, MAX_ANSWER) : "";
    if (!answer) return NextResponse.json({ error: "Write an answer first." }, { status: 400 });
    await answerQuestion(mentor.id, id, answer);
  } else if (body?.op === "keep" && typeof body.keep === "boolean") {
    if (question.status !== "answered") return NextResponse.json({ error: "Answer it first." }, { status: 400 });
    await keepAnswer(mentor.id, id, body.keep);
  } else if (body?.op === "share") {
    if (!question.keep || !question.answer) return NextResponse.json({ error: "Mark the answer worth keeping first." }, { status: 400 });
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
    if (!title) return NextResponse.json({ error: "Give the lesson a short title." }, { status: 400 });
    await shareLesson(id, title, question.answer);
  } else {
    return NextResponse.json({ error: "op" }, { status: 400 });
  }
  return NextResponse.json(await view(mentor.id, id));
}
