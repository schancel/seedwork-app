import { stewardOf } from "@/lib/auth";
import { mentorNudge, questionContext } from "@/lib/mentor";
import { createQuestion, seedQuestions, stewardLinks } from "@/lib/mentor-store";
import { allow, tooMany } from "@/lib/rate-limit";
import { loadChurch } from "@/lib/store";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_QUESTION = 2000;

/** Steward only: questions asked about one seed, with any answers. */
export async function GET(request: Request) {
  const churchId = await stewardOf(request);
  if (!churchId) return NextResponse.json({ error: "sign in" }, { status: 401 });
  const seedId = new URL(request.url).searchParams.get("seedId") ?? "";
  const links = await stewardLinks(churchId);
  const names = new Map(links.filter((link) => link.status === "active" && link.mentorId).map((link) => [link.mentorId!, link.mentorName ?? ""]));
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
  }));
  const mentors = links.filter((link) => link.status === "active").map((link) => ({ id: link.mentorId!, name: link.mentorName ?? "" }));
  return NextResponse.json({ mentors, questions }, { headers: NO_STORE });
}

/**
 * Steward only. `{ seedId, body, includeVoices, mentorId? }` asks an active mentor.
 * The stored context is the seed summary; neighbours' words only when includeVoices is true.
 */
export async function POST(request: Request) {
  const churchId = await stewardOf(request);
  if (!churchId) return NextResponse.json({ error: "sign in" }, { status: 401 });
  if (!(await allow("QUESTION_LIMIT", churchId))) return tooMany();
  const body = (await request.json().catch(() => null)) as { seedId?: unknown; body?: unknown; includeVoices?: unknown; mentorId?: unknown } | null;
  const text = typeof body?.body === "string" ? body.body.trim().slice(0, MAX_QUESTION) : "";
  if (!text) return NextResponse.json({ error: "Write a question first." }, { status: 400 });
  const church = await loadChurch(churchId);
  const seed = church?.seeds.find((item) => item.id === body?.seedId);
  if (!church || !seed) return NextResponse.json({ error: "seed" }, { status: 404 });
  const mentors = (await stewardLinks(churchId)).filter((link) => link.status === "active" && link.mentorId);
  const mentor = typeof body?.mentorId === "string" ? mentors.find((link) => link.mentorId === body.mentorId) : mentors.length === 1 ? mentors[0] : undefined;
  if (!mentor?.mentorId) return NextResponse.json({ error: mentors.length ? "Choose a mentor." : "Invite a mentor first." }, { status: 400 });
  const id = await createQuestion({
    churchId,
    seedId: seed.id,
    mentorId: mentor.mentorId,
    body: text,
    context: questionContext(church, seed, body?.includeVoices === true),
  });
  return NextResponse.json({ id, nudge: mentorNudge(new URL(request.url).origin) });
}
