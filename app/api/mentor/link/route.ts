import { mentorOf } from "@/lib/auth";
import { normaliseCode, redeemInvite } from "@/lib/mentor-store";
import { allow, clientIp, tooMany, refuse } from "@/lib/rate-limit";
import { loadChurch } from "@/lib/store";
import { json } from "@/lib/http";
import { churchScope } from "@/lib/demo";

export const dynamic = "force-dynamic";

/** Mentor only: `{ code }` redeems a steward's one-time invite and makes the link active. */
export async function POST(request: Request) {
  const mentor = await mentorOf(request);
  if (!mentor) return refuse(request, 401, "signIn", { error: "sign in" });
  if (!(await allow("LOGIN_LIMIT", `invite:${mentor.id}|${clientIp(request)}`))) return tooMany(request);
  const body = (await request.json().catch(() => null)) as { code?: unknown } | null;
  const code = typeof body?.code === "string" ? normaliseCode(body.code) : "";
  if (code.length !== 12) return refuse(request, 400, "badInviteCode");
  const churchId = await redeemInvite(mentor.id, code);
  if (!churchId) return refuse(request, 400, "badInviteCode");
  const church = await loadChurch(churchId, await churchScope(request));
  return json({ churchName: church?.name ?? "" });
}
