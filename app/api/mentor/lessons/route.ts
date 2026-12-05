import { refuse } from "@/lib/rate-limit";
import { mentorOf, stewardOf } from "@/lib/auth";
import { keptLessons } from "@/lib/mentor-store";
import { loadChurch } from "@/lib/store";
import { json } from "@/lib/http";
import { churchScope } from "@/lib/demo";

export const dynamic = "force-dynamic";

/** Kept answers. A mentor sees their own; a steward sees their church's. Nobody else. */
export async function GET(request: Request) {
  const mentor = await mentorOf(request);
  const churchId = mentor ? null : await stewardOf(request);
  if (!mentor && !churchId) return refuse(request, 401, "signIn", { error: "sign in" });
  const rows = await keptLessons(mentor ? { mentorId: mentor.id } : { churchId: churchId! });
  const names = new Map<string, string>();
  for (const row of rows) {
    if (!names.has(row.churchId)) names.set(row.churchId, (await loadChurch(row.churchId, await churchScope(request)))?.name ?? "");
  }
  return json(
    {
      viewer: mentor ? "mentor" : "steward",
      lessons: rows.map((row) => ({
        id: row.id,
        churchName: names.get(row.churchId) ?? "",
        seed: row.context.seed,
        question: row.body,
        answer: row.answer,
        shared: row.shared,
        answeredAt: row.answeredAt,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
