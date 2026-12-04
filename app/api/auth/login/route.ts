import { hashPassphrase, sessionCookie, stewardRow, validChurchId, verifyPassphrase, cookieFor } from "@/lib/auth";
import { cf, secret } from "@/lib/cf";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";
import { DEMO_CHURCH_ID, loadChurch } from "@/lib/store";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const WRONG = () => NextResponse.json({ error: "That church code or passphrase is not right." }, { status: 401 });

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { churchId?: unknown; passphrase?: unknown } | null;
  const churchId = typeof body?.churchId === "string" ? body.churchId.trim().toLowerCase() : "";
  const passphrase = typeof body?.passphrase === "string" ? body.passphrase : "";
  if (!validChurchId(churchId) || !passphrase || passphrase.length > 512) return WRONG();
  if (!(await allow("LOGIN_LIMIT", `${churchId}|${clientIp(request)}`))) return tooMany();
  /* Also per church alone, so guesses spread over many IPs stay slow. */
  if (!(await allow("LOGIN_ID_LIMIT", churchId))) return tooMany();

  /* Seeds the demo row on first use. */
  const church = await loadChurch(churchId);
  if (!church) return WRONG();
  let row = await stewardRow(churchId);
  if (row && !row.steward_hash && churchId === DEMO_CHURCH_ID) {
    /* The demo was seeded before DEMO_STEWARD_PASSPHRASE was set. Set it now, once. */
    const demo = secret("DEMO_STEWARD_PASSPHRASE");
    if (demo) {
      const { hash, salt } = await hashPassphrase(demo);
      await cf()
        .env.DB.prepare("UPDATE churches SET steward_hash = ?, steward_salt = ? WHERE id = ? AND steward_hash IS NULL")
        .bind(hash, salt, churchId)
        .run();
      row = await stewardRow(churchId);
    }
  }
  if (!row?.steward_hash || !row.steward_salt) return WRONG();
  if (!(await verifyPassphrase(passphrase, row.steward_hash, row.steward_salt))) return WRONG();

  const response = NextResponse.json({ churchId, name: church.name });
  response.headers.append("Set-Cookie", cookieFor(request, await sessionCookie(churchId, row.steward_epoch)));
  return response;
}
