import { hashPassphrase, sessionCookie, stewardOf, stewardRow, verifyPassphrase, cookieFor } from "@/lib/auth";
import { cf } from "@/lib/cf";
import { allow, tooMany } from "@/lib/rate-limit";
import { json } from "@/lib/http";
import { DEMO_LOCKED, isSharedDemoChurch } from "@/lib/demo";

export const dynamic = "force-dynamic";

const MIN_LENGTH = 8;

/**
 * Change the steward passphrase. Bumps steward_epoch, which signs out every
 * other session: this is how a church hands over to a new steward.
 */
export async function POST(request: Request) {
  const churchId = await stewardOf(request);
  if (!churchId) return json({ error: "sign in" }, { status: 401 });
  if (isSharedDemoChurch(churchId)) return json({ error: DEMO_LOCKED }, { status: 403 });
  if (!(await allow("PASSPHRASE_LIMIT", churchId))) return tooMany();
  const body = (await request.json().catch(() => null)) as { current?: unknown; next?: unknown } | null;
  const current = typeof body?.current === "string" ? body.current : "";
  const next = typeof body?.next === "string" ? body.next : "";
  if (next.length < MIN_LENGTH || next.length > 512) {
    return json({ error: `Use at least ${MIN_LENGTH} characters.` }, { status: 400 });
  }
  const row = await stewardRow(churchId);
  if (!row?.steward_hash || !row.steward_salt || !(await verifyPassphrase(current, row.steward_hash, row.steward_salt))) {
    return json({ error: "The current passphrase is not right." }, { status: 403 });
  }
  const { hash, salt } = await hashPassphrase(next);
  const epoch = row.steward_epoch + 1;
  const result = await cf()
    .env.DB.prepare("UPDATE churches SET steward_hash = ?, steward_salt = ?, steward_epoch = ?, updated_at = ? WHERE id = ? AND steward_epoch = ?")
    .bind(hash, salt, epoch, Date.now(), churchId, row.steward_epoch)
    .run();
  if ((result.meta.changes ?? 0) !== 1) return json({ error: "busy" }, { status: 409 });
  const response = json({ ok: true });
  response.headers.append("Set-Cookie", cookieFor(request, await sessionCookie(churchId, epoch)));
  return response;
}
