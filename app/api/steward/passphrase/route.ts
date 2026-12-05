import { hashPassphrase, sessionCookie, stewardOf, stewardRow, verifyPassphrase, cookieFor } from "@/lib/auth";
import { cf } from "@/lib/cf";
import { allow, tooMany, refuse } from "@/lib/rate-limit";
import { json } from "@/lib/http";
import { DEMO_LOCKED, isSharedDemoChurch } from "@/lib/demo";
import { rotateChurchKey } from "@/lib/nostr";
import { mutateChurch, BASE_SCOPE } from "@/lib/store";

export const dynamic = "force-dynamic";

const MIN_LENGTH = 8;

/**
 * Change the steward passphrase. Bumps steward_epoch, which signs out every other session.
 * With `handover: true` this is the whole handover: in the same write the church also gets a
 * new key, so the outgoing pastor's 24 words stop working (Restore refuses retired keys).
 * Every seed stays: the record is in D1, the key only signs.
 */
export async function POST(request: Request) {
  const churchId = await stewardOf(request);
  if (!churchId) return refuse(request, 401, "signIn", { error: "sign in" });
  if (isSharedDemoChurch(churchId)) return refuse(request, 403, "demoLocked", { error: DEMO_LOCKED });
  if (!(await allow("PASSPHRASE_LIMIT", churchId))) return tooMany(request);
  const body = (await request.json().catch(() => null)) as { current?: unknown; next?: unknown; handover?: unknown } | null;
  const handover = body?.handover === true;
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
  const key = handover ? await rotateChurchKey(churchId) : null;
  const result = key
    ? await cf()
        .env.DB.prepare("UPDATE churches SET steward_hash = ?, steward_salt = ?, steward_epoch = ?, nostr_key_enc = ?, updated_at = ? WHERE id = ? AND steward_epoch = ?")
        .bind(hash, salt, epoch, key.enc, Date.now(), churchId, row.steward_epoch)
        .run()
    : await cf()
        .env.DB.prepare("UPDATE churches SET steward_hash = ?, steward_salt = ?, steward_epoch = ?, updated_at = ? WHERE id = ? AND steward_epoch = ?")
        .bind(hash, salt, epoch, Date.now(), churchId, row.steward_epoch)
        .run();
  if ((result.meta.changes ?? 0) !== 1) return refuse(request, 409, "busy", { error: "busy" });
  if (key) {
    await mutateChurch(churchId, BASE_SCOPE, (church) => {
      const retired = new Set(church.retiredKeys ?? []);
      if (key.oldPubkey) retired.add(key.oldPubkey);
      if (church.pubkey && church.pubkey !== key.pubkey) retired.add(church.pubkey);
      church.retiredKeys = [...retired];
      church.pubkey = key.pubkey;
      church.handover = { at: Date.now(), from: "", to: "", note: "Passphrase and church key changed." };
    });
    key.announce();
  }
  const response = json({ ok: true, rotated: Boolean(key) });
  response.headers.append("Set-Cookie", cookieFor(request, await sessionCookie(churchId, epoch)));
  return response;
}
