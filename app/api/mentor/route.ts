import { mentorOf } from "@/lib/auth";
import { mentorTotals } from "@/lib/mentor";
import { activeLinks, mentorQuestions } from "@/lib/mentor-store";
import { loadChurch } from "@/lib/store";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Mentor only. One card per linked church, totals only (lib/mentor.ts mentorTotals),
 * plus this mentor's questions. Never neighbour text, photos, areas or helpers.
 */
export async function GET(request: Request) {
  const mentor = await mentorOf(request);
  /* Signed out is an answer, not an error, like /api/auth/me. */
  if (!mentor) return NextResponse.json({ mentor: null }, { headers: NO_STORE });
  const links = await activeLinks(mentor.id);
  const churches = [];
  const names = new Map<string, string>();
  for (const link of links) {
    const church = await loadChurch(link.churchId);
    if (!church) continue;
    names.set(church.id, church.name);
    churches.push({ ...mentorTotals(church), shareDetail: link.shareDetail });
  }
  const questions = (await mentorQuestions(mentor.id)).map((question) => ({
    id: question.id,
    churchName: names.get(question.churchId) ?? "",
    seed: question.context.seed,
    body: question.body,
    status: question.status,
    createdAt: question.createdAt,
  }));
  return NextResponse.json({ mentor, churches, questions }, { headers: NO_STORE });
}
