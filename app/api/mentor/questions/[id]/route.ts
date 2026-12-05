import { refuse } from "@/lib/rate-limit";
import { mentorOf } from "@/lib/auth";
import { answerQuestion, keepAnswer, mentorQuestion, shareLesson, withdrawLesson } from "@/lib/mentor-store";
import { guidePlaces } from "@/lib/mentor";
import { publicLesson } from "@/lib/public-text";
import { OpError } from "@/lib/op-error";
import { loadChurch } from "@/lib/store";
import { json } from "@/lib/http";
import { churchScope } from "@/lib/demo";

export const dynamic = "force-dynamic";

const MAX_ANSWER = 4000;

async function view(request: Request, mentorId: string, id: string) {
  const question = await mentorQuestion(mentorId, id);
  if (!question) return null;
  const church = await loadChurch(question.churchId, await churchScope(request));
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
    editedAt: question.editedAt,
  };
}

/** Mentor only, and only while the link to that church is active. */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const mentor = await mentorOf(request);
  if (!mentor) return refuse(request, 401, "signIn", { error: "sign in" });
  const question = await view(request, mentor.id, id);
  if (!question) return refuse(request, 404, "unknown", { error: "unknown" });
  return json(question);
}

/**
 * `{ op: "withdraw" }` takes the answer back out of the shared guide.
 * `{ op: "answer", answer }` saves the answer (and can change it).
 * `{ op: "keep", keep }` marks it worth keeping.
 * `{ op: "share", title }` adds a kept answer to the guide every companion reads.
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const mentor = await mentorOf(request);
  if (!mentor) return refuse(request, 401, "signIn", { error: "sign in" });
  const question = await mentorQuestion(mentor.id, id);
  if (!question) return refuse(request, 404, "unknown", { error: "unknown" });
  const body = (await request.json().catch(() => null)) as { op?: unknown; answer?: unknown; keep?: unknown; title?: unknown } | null;

  if (body?.op === "answer") {
    const answer = typeof body.answer === "string" ? body.answer.trim().slice(0, MAX_ANSWER) : "";
    if (!answer) return refuse(request, 400, "writeAnswer");
    await answerQuestion(mentor.id, id, answer);
  } else if (body?.op === "keep" && typeof body.keep === "boolean") {
    if (question.status !== "answered") return refuse(request, 400, "answerFirst");
    /* An answer in the shared guide stays kept until it is taken out of the guide. */
    if (!body.keep && question.shared) return refuse(request, 400, "withdrawFirst");
    await keepAnswer(mentor.id, id, body.keep);
  } else if (body?.op === "share") {
    if (!question.keep || !question.answer) return refuse(request, 400, "keepFirst");
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
    if (!title) return refuse(request, 400, "lessonTitle");
    /* The one public-text gate (lib/public-text) on every field the guide publishes: the title (no blame, no quote of the question, no place) and the answer (round 4, H2). */
    let lesson;
    try {
      lesson = publicLesson({ title, body: question.answer }, { question: question.body, places: guidePlaces(await loadChurch(question.churchId, await churchScope(request))) });
    } catch (error) {
      if (error instanceof OpError && error.key) return refuse(request, 400, error.key);
      throw error;
    }
    await shareLesson(id, lesson);
  } else if (body?.op === "withdraw") {
    await withdrawLesson(mentor.id, id);
  } else {
    return refuse(request, 400, "op", { error: "op" });
  }
  return json(await view(request, mentor.id, id));
}
