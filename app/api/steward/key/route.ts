import { stewardOf, stewardPassphraseOk } from "@/lib/auth";
import { exportMnemonic, importKey, keyFromMnemonic, nostrEnabled, setNostrEnabled } from "@/lib/nostr";
import { allow, tooMany, refuse } from "@/lib/rate-limit";
import { ConflictError, loadChurch, mutateChurch, BASE_SCOPE } from "@/lib/store";
import { json } from "@/lib/http";
import { DEMO_LOCKED, isSharedDemoChurch } from "@/lib/demo";

export const dynamic = "force-dynamic";


/** Steward only: the church public key and whether Nostr publishing is on. */
export async function GET(request: Request) {
  const churchId = await stewardOf(request);
  if (!churchId) return refuse(request, 401, "signIn", { error: "sign in" });
  const church = await loadChurch(churchId, BASE_SCOPE);
  return json({ pubkey: church?.pubkey ?? "", nostrEnabled: await nostrEnabled(churchId) });
}

/**
 * Steward only.
 * `{ op: "reveal", passphrase }` returns the 24-word church key.
 * `{ op: "restore", mnemonic, passphrase }` replaces the church key with a saved one.
 * Both need the current steward passphrase, so a stolen session cookie alone cannot take the key.
 * `{ op: "nostr", enabled }` turns publishing to public relays on or off.
 */
export async function POST(request: Request) {
  const churchId = await stewardOf(request);
  if (!churchId) return refuse(request, 401, "signIn", { error: "sign in" });
  const body = (await request.json().catch(() => null)) as { op?: unknown; mnemonic?: unknown; enabled?: unknown; passphrase?: unknown } | null;

  if (isSharedDemoChurch(churchId) && (body?.op === "restore" || (body?.op === "nostr" && body.enabled === true))) {
    return refuse(request, 403, "demoLocked", { error: DEMO_LOCKED });
  }
  if (body?.op === "reveal" || body?.op === "restore") {
    if (!(await allow("PASSPHRASE_LIMIT", churchId))) return tooMany(request);
    if (!(await stewardPassphraseOk(churchId, body.passphrase))) {
      return refuse(request, 403, "passphraseWrong");
    }
  }

  if (body?.op === "reveal") {
    const mnemonic = await exportMnemonic(churchId);
    if (!mnemonic) return refuse(request, 404, "noKey");
    return json({ mnemonic });
  }

  if (body?.op === "restore") {
    const restored = typeof body.mnemonic === "string" ? keyFromMnemonic(body.mnemonic) : null;
    if (!restored) return refuse(request, 400, "badKeyWords");
    /* Words retired at a handover never come back: that is what makes a handover real. */
    const current = await loadChurch(churchId, BASE_SCOPE);
    if (current?.retiredKeys?.includes(restored.pubkey)) return refuse(request, 403, "retiredKey");
    await importKey(churchId, restored.key);
    try {
      await mutateChurch(churchId, BASE_SCOPE, (church) => {
        church.pubkey = restored.pubkey;
      });
    } catch (error) {
      if (!(error instanceof ConflictError)) throw error;
      return refuse(request, 409, "busy", { error: "busy" });
    }
    return json({ pubkey: restored.pubkey });
  }

  if (body?.op === "nostr" && typeof body.enabled === "boolean") {
    await setNostrEnabled(churchId, body.enabled);
    return json({ nostrEnabled: body.enabled });
  }

  return refuse(request, 400, "op", { error: "op" });
}
