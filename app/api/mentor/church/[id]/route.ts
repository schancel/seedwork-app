import { refuse } from "@/lib/rate-limit";
import { mentorOf, validChurchId } from "@/lib/auth";
import { mentorSeeds } from "@/lib/mentor";
import { activeLink } from "@/lib/mentor-store";
import { loadChurch } from "@/lib/store";
import { json } from "@/lib/http";
import { churchScope } from "@/lib/demo";

export const dynamic = "force-dynamic";

/** Mentor only, and only when the steward shares detail: the seed list. No voices or helpers. */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const mentor = await mentorOf(request);
  if (!mentor) return refuse(request, 401, "signIn", { error: "sign in" });
  const link = validChurchId(id) ? await activeLink(mentor.id, id) : null;
  if (!link?.shareDetail) return refuse(request, 403, "forbidden", { error: "forbidden" });
  const church = await loadChurch(id, await churchScope(request));
  if (!church) return refuse(request, 404, "unknown", { error: "unknown" });
  return json({ name: church.name, seeds: mentorSeeds(church) });
}
