import { mentorOf } from "@/lib/auth";
import { mentorNeed, mentorTotals } from "@/lib/mentor";
import { activeLinks, mentorQuestions } from "@/lib/mentor-store";
import { loadChurch } from "@/lib/store";
import { json } from "@/lib/http";
import { churchScope } from "@/lib/demo";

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
    const church = await loadChurch(link.churchId, await churchScope(request));
    if (!church) continue;
    names.set(church.id, church.name);
    churches.push({ ...mentorTotals(church), shareDetail: link.shareDetail, need: mentorNeed(church, link.shareDetail), waiting: 0 });
  }
  const raw = await mentorQuestions(mentor.id);
  const questions = raw.map((question) => ({
    id: question.id,
    churchName: names.get(question.churchId) ?? "",
    seed: question.context.seed,
    body: question.body,
    status: question.status,
    createdAt: question.createdAt,
  }));
  /* Where to step in: questions waiting first, then quiet seeds, then the church quiet longest. */
  const waiting = new Map<string, number>();
  for (const question of raw) if (question.status === "open") waiting.set(question.churchId, (waiting.get(question.churchId) ?? 0) + 1);
  for (const church of churches) church.waiting = waiting.get(church.churchId) ?? 0;
  churches.sort((a, b) => b.waiting - a.waiting || b.need.quiet - a.need.quiet || a.lastActivity - b.lastActivity);
  return json({ mentor, churches, questions });
}
