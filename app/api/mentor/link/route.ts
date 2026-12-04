import { mentorOf } from "@/lib/auth";
import { normaliseCode, redeemInvite } from "@/lib/mentor-store";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";
import { loadChurch } from "@/lib/store";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Mentor only: `{ code }` redeems a steward's one-time invite and makes the link active. */
export async function POST(request: Request) {
  const mentor = await mentorOf(request);
  if (!mentor) return NextResponse.json({ error: "sign in" }, { status: 401 });
  if (!(await allow("LOGIN_LIMIT", `invite:${mentor.id}|${clientIp(request)}`))) return tooMany();
  const body = (await request.json().catch(() => null)) as { code?: unknown } | null;
  const code = typeof body?.code === "string" ? normaliseCode(body.code) : "";
  if (code.length !== 12) return NextResponse.json({ error: "That code is not right, has been used, or is more than 7 days old." }, { status: 400 });
  const churchId = await redeemInvite(mentor.id, code);
  if (!churchId) return NextResponse.json({ error: "That code is not right, has been used, or is more than 7 days old." }, { status: 400 });
  const church = await loadChurch(churchId);
  return NextResponse.json({ churchName: church?.name ?? "" });
}
