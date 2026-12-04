import { clearedMentorCookie, cookieFor, endMentorSessions, mentorOf } from "@/lib/auth";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Signs the mentor out on every device (bumps the mentor epoch). */
export async function POST(request: Request) {
  const mentor = await mentorOf(request);
  if (mentor) await endMentorSessions(mentor.id);
  const response = NextResponse.json({ ok: true });
  response.headers.append("Set-Cookie", cookieFor(request, clearedMentorCookie()));
  return response;
}
