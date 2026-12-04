import { mentorOf } from "@/lib/auth";
import { mentorTotals } from "@/lib/mentor";
import { activeLinks, mentorQuestions } from "@/lib/mentor-store";
import { loadChurch } from "@/lib/store";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";


/**
 * Mentor only. One card per linked church, totals only (lib/mentor.ts mentorTotals),
 * plus this mentor's questions. Never neighbour text, photos, areas or helpers.
 */
export async function GET(request: Request) {
  const mentor = await mentorOf(request);
  /* Signed out is an answer, not an error, like /api/auth/me. */
  if (!mentor) return json({ mentor: null });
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
  return json({ mentor, churches, questions });
}
