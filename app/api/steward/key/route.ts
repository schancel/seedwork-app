import { stewardOf, stewardPassphraseOk } from "@/lib/auth";
import { exportMnemonic, importKey, keyFromMnemonic, nostrEnabled, setNostrEnabled } from "@/lib/nostr";
import { allow, tooMany } from "@/lib/rate-limit";
import { ConflictError, loadChurch, mutateChurch } from "@/lib/store";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/** Steward only: the church public key and whether Nostr publishing is on. */
export async function GET(request: Request) {
  const churchId = await stewardOf(request);
  if (!churchId) return NextResponse.json({ error: "sign in" }, { status: 401 });
  const church = await loadChurch(churchId);
  return NextResponse.json({ pubkey: church?.pubkey ?? "", nostrEnabled: await nostrEnabled(churchId) }, { headers: NO_STORE });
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
  if (!churchId) return NextResponse.json({ error: "sign in" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { op?: unknown; mnemonic?: unknown; enabled?: unknown; passphrase?: unknown } | null;

  if (body?.op === "reveal" || body?.op === "restore") {
    if (!(await allow("PASSPHRASE_LIMIT", churchId))) return tooMany();
    if (!(await stewardPassphraseOk(churchId, body.passphrase))) {
      return NextResponse.json({ error: "The passphrase is not right." }, { status: 403 });
    }
  }

  if (body?.op === "reveal") {
    const mnemonic = await exportMnemonic(churchId);
    if (!mnemonic) return NextResponse.json({ error: "This church has no key yet." }, { status: 404 });
    return NextResponse.json({ mnemonic }, { headers: NO_STORE });
  }

  if (body?.op === "restore") {
    const restored = typeof body.mnemonic === "string" ? keyFromMnemonic(body.mnemonic) : null;
    if (!restored) return NextResponse.json({ error: "Those are not 24 valid key words." }, { status: 400 });
    await importKey(churchId, restored.key);
    try {
      await mutateChurch(churchId, (church) => {
        church.pubkey = restored.pubkey;
      });
    } catch (error) {
      if (!(error instanceof ConflictError)) throw error;
      return NextResponse.json({ error: "busy" }, { status: 409 });
    }
    return NextResponse.json({ pubkey: restored.pubkey });
  }

  if (body?.op === "nostr" && typeof body.enabled === "boolean") {
    await setNostrEnabled(churchId, body.enabled);
    return NextResponse.json({ nostrEnabled: body.enabled });
  }

  return NextResponse.json({ error: "op" }, { status: 400 });
}
