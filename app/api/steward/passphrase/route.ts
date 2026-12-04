import { hashPassphrase, sessionCookie, stewardOf, stewardRow, verifyPassphrase, cookieFor } from "@/lib/auth";
import { cf } from "@/lib/cf";
import { allow, tooMany, refuse } from "@/lib/rate-limit";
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
  if (!churchId) return refuse(request, 401, "signIn", { error: "sign in" });
  if (isSharedDemoChurch(churchId)) return refuse(request, 403, "demoLocked", { error: DEMO_LOCKED });
  if (!(await allow("PASSPHRASE_LIMIT", churchId))) return tooMany(request);
  const body = (await request.json().catch(() => null)) as { current?: unknown; next?: unknown } | null;
  const current = typeof body?.current === "string" ? body.current : "";
  const next = typeof body?.next === "string" ? body.next : "";
  if (next.length < MIN_LENGTH || next.length > 512) {
    return refuse(request, 400, "passphraseShort", { vars: { min: MIN_LENGTH } });
  }
  const row = await stewardRow(churchId);
  if (!row?.steward_hash || !row.steward_salt || !(await verifyPassphrase(current, row.steward_hash, row.steward_salt))) {
    return refuse(request, 403, "currentPassphraseWrong");
  }
  const { hash, salt } = await hashPassphrase(next);
  const epoch = row.steward_epoch + 1;
  const result = await cf()
    .env.DB.prepare("UPDATE churches SET steward_hash = ?, steward_salt = ?, steward_epoch = ?, updated_at = ? WHERE id = ? AND steward_epoch = ?")
    .bind(hash, salt, epoch, Date.now(), churchId, row.steward_epoch)
    .run();
  if ((result.meta.changes ?? 0) !== 1) return refuse(request, 409, "busy", { error: "busy" });
  const response = json({ ok: true });
  response.headers.append("Set-Cookie", cookieFor(request, await sessionCookie(churchId, epoch)));
  return response;
}
