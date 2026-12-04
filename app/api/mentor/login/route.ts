import { mentorCookie, mentorRow, validMentorId, verifyMentorPassphrase, cookieFor } from "@/lib/auth";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

const WRONG = () => json({ error: "That mentor name or passphrase is not right." }, { status: 401 });

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { mentorId?: unknown; passphrase?: unknown } | null;
  const mentorId = typeof body?.mentorId === "string" ? body.mentorId.trim().toLowerCase() : "";
  const passphrase = typeof body?.passphrase === "string" ? body.passphrase : "";
  if (!validMentorId(mentorId) || !passphrase || passphrase.length > 512) return WRONG();
  if (!(await allow("LOGIN_LIMIT", `mentor:${mentorId}|${clientIp(request)}`))) return tooMany();
  if (!(await allow("LOGIN_ID_LIMIT", `mentor:${mentorId}`))) return tooMany();
  const row = await mentorRow(mentorId);
  if (!row || !(await verifyMentorPassphrase(passphrase, row.pass_hash))) return WRONG();
  const response = json({ mentorId: row.id, name: row.name });
  response.headers.append("Set-Cookie", cookieFor(request, await mentorCookie(row.id, row.epoch)));
  return response;
}
