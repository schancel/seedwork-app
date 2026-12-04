import { mentorCookie, mentorRow, mentorRowByName, validMentorId, verifyMentorPassphrase, cookieFor } from "@/lib/auth";
import { allow, clientIp, tooMany, refuse } from "@/lib/rate-limit";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

const WRONG = (request: Request) => refuse(request, 401, "wrongMentorLogin");

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { mentorId?: unknown; passphrase?: unknown } | null;
  /* The mentor ID (jane-moyo) or the exact display name ("Bishop S. Ndlovu") when only one mentor has it. */
  const typed = typeof body?.mentorId === "string" ? body.mentorId.trim().replace(/\s+/g, " ").slice(0, 120) : "";
  const passphrase = typeof body?.passphrase === "string" ? body.passphrase : "";
  if (!typed || !passphrase || passphrase.length > 512) return WRONG(request);
  const key = typed.toLowerCase();
  if (!(await allow("LOGIN_LIMIT", `mentor:${key}|${clientIp(request)}`))) return tooMany(request);
  if (!(await allow("LOGIN_ID_LIMIT", `mentor:${key}`))) return tooMany(request);
  const row = (validMentorId(key) ? await mentorRow(key) : null) ?? (await mentorRowByName(typed));
  if (!row || !(await verifyMentorPassphrase(passphrase, row.pass_hash))) return WRONG(request);
  const response = json({ mentorId: row.id, name: row.name });
  response.headers.append("Set-Cookie", cookieFor(request, await mentorCookie(row.id, row.epoch)));
  return response;
}
