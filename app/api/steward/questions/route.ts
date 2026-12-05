import { stewardOf } from "@/lib/auth";
import { mentorNudge, questionContext } from "@/lib/mentor";
import { createQuestion, recentAnswers, seedQuestions, stewardLinks } from "@/lib/mentor-store";
import { allow, tooMany, refuse } from "@/lib/rate-limit";
import { loadChurch } from "@/lib/store";
import { json } from "@/lib/http";
import { churchScope } from "@/lib/demo";

export const dynamic = "force-dynamic";

const MAX_QUESTION = 2000;

/** Steward only: questions asked about one seed, with any answers. */
export async function GET(request: Request) {
  const churchId = await stewardOf(request);
  if (!churchId) return refuse(request, 401, "signIn", { error: "sign in" });
  const params = new URL(request.url).searchParams;
  const seedId = params.get("seedId") ?? "";
  const links = await stewardLinks(churchId);
  const names = new Map(links.filter((link) => link.status === "active" && link.mentorId).map((link) => [link.mentorId!, link.mentorName ?? ""]));
  /* Pastor home: answers from the last 14 days, so an answer does not wait inside one seed. */
  if (params.get("recent") === "1") {
    const answers = await recentAnswers(churchId, Date.now() - 14 * 86400000);
    return json({
      answers: answers.map((question) => ({ id: question.id, seedId: question.seedId, seed: question.context.seed, mentorName: names.get(question.mentorId) || "", answeredAt: question.answeredAt })),
    });
  }
  const questions = (await seedQuestions(churchId, seedId)).map((question) => ({
    id: question.id,
    body: question.body,
    status: question.status,
    answer: question.answer,
    /* A removed mentor's questions stay as the steward's history, without their name. */
    mentorName: names.get(question.mentorId) || "a former mentor",
    former: !names.has(question.mentorId),
    includedVoices: Array.isArray(question.context.voices),
    createdAt: question.createdAt,
    answeredAt: question.answeredAt,
    editedAt: question.editedAt,
  }));
  const mentors = links.filter((link) => link.status === "active").map((link) => ({ id: link.mentorId!, name: link.mentorName ?? "" }));
  return json({ mentors, questions });
}

/**
 * Steward only. `{ seedId, body, includeVoices, mentorId? }` asks an active mentor.
 * The stored context is the seed summary; neighbours' words only when includeVoices is true.
 */
export async function POST(request: Request) {
  const churchId = await stewardOf(request);
  if (!churchId) return refuse(request, 401, "signIn", { error: "sign in" });
  if (!(await allow("QUESTION_LIMIT", churchId))) return tooMany(request);
  const body = (await request.json().catch(() => null)) as { seedId?: unknown; body?: unknown; includeVoices?: unknown; mentorId?: unknown } | null;
  const text = typeof body?.body === "string" ? body.body.trim().slice(0, MAX_QUESTION) : "";
  if (!text) return refuse(request, 400, "writeQuestion");
  const church = await loadChurch(churchId, await churchScope(request));
  const seed = church?.seeds.find((item) => item.id === body?.seedId);
  if (!church || !seed) return refuse(request, 404, "seed", { error: "seed" });
  const mentors = (await stewardLinks(churchId)).filter((link) => link.status === "active" && link.mentorId);
  const mentor = typeof body?.mentorId === "string" ? mentors.find((link) => link.mentorId === body.mentorId) : mentors.length === 1 ? mentors[0] : undefined;
  if (!mentor?.mentorId) return refuse(request, 400, mentors.length ? "chooseMentor" : "inviteMentorFirst");
  const id = await createQuestion({
    churchId,
    seedId: seed.id,
    mentorId: mentor.mentorId,
    body: text,
    context: questionContext(church, seed, body?.includeVoices === true),
  });
  return json({ id, nudge: mentorNudge(new URL(request.url).origin) });
}
