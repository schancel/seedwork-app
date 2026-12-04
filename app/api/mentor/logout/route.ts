import { clearedMentorCookie, cookieFor, endMentorSessions, mentorOf } from "@/lib/auth";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Signs the mentor out on every device (bumps the mentor epoch). */
export async function POST(request: Request) {
  const mentor = await mentorOf(request);
  if (mentor) await endMentorSessions(mentor.id);
  const response = json({ ok: true });
  response.headers.append("Set-Cookie", cookieFor(request, clearedMentorCookie()));
  return response;
}
