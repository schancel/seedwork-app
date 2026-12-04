import { mentorCookie, mentorRow, validMentorId, verifyMentorPassphrase, cookieFor } from "@/lib/auth";
import { allow, clientIp, tooMany, refuse } from "@/lib/rate-limit";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

const WRONG = (request: Request) => refuse(request, 401, "wrongMentorLogin");

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { mentorId?: unknown; passphrase?: unknown } | null;
  const mentorId = typeof body?.mentorId === "string" ? body.mentorId.trim().toLowerCase() : "";
  const passphrase = typeof body?.passphrase === "string" ? body.passphrase : "";
  if (!validMentorId(mentorId) || !passphrase || passphrase.length > 512) return WRONG(request);
  if (!(await allow("LOGIN_LIMIT", `mentor:${mentorId}|${clientIp(request)}`))) return tooMany(request);
  if (!(await allow("LOGIN_ID_LIMIT", `mentor:${mentorId}`))) return tooMany(request);
  const row = await mentorRow(mentorId);
  if (!row || !(await verifyMentorPassphrase(passphrase, row.pass_hash))) return WRONG(request);
  const response = json({ mentorId: row.id, name: row.name });
  response.headers.append("Set-Cookie", cookieFor(request, await mentorCookie(row.id, row.epoch)));
  return response;
}
