import { stewardOf } from "@/lib/auth";
import { createInvite, removeLink, setShareDetail, stewardLinks } from "@/lib/mentor-store";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/** Steward only: this church's mentor links and open invites. */
export async function GET(request: Request) {
  const churchId = await stewardOf(request);
  if (!churchId) return NextResponse.json({ error: "sign in" }, { status: 401 });
  return NextResponse.json({ links: await stewardLinks(churchId) }, { headers: NO_STORE });
}

/**
 * Steward only.
 * `{ op: "invite" }` makes a one-time code, returned once and stored only as a hash.
 * `{ op: "remove", linkId }` ends a link or cancels an invite.
 * `{ op: "share", linkId, shareDetail }` lets that mentor open the seed list, or not.
 */
export async function POST(request: Request) {
  const churchId = await stewardOf(request);
  if (!churchId) return NextResponse.json({ error: "sign in" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { op?: unknown; linkId?: unknown; shareDetail?: unknown } | null;
  const linkId = typeof body?.linkId === "string" ? body.linkId : "";

  if (body?.op === "invite") {
    const code = await createInvite(churchId);
    return NextResponse.json({ code, links: await stewardLinks(churchId) }, { headers: NO_STORE });
  }
  if (body?.op === "remove" && linkId) {
    if (!(await removeLink(churchId, linkId))) return NextResponse.json({ error: "unknown" }, { status: 404 });
    return NextResponse.json({ links: await stewardLinks(churchId) }, { headers: NO_STORE });
  }
  if (body?.op === "share" && linkId && typeof body.shareDetail === "boolean") {
    if (!(await setShareDetail(churchId, linkId, body.shareDetail))) return NextResponse.json({ error: "unknown" }, { status: 404 });
    return NextResponse.json({ links: await stewardLinks(churchId) }, { headers: NO_STORE });
  }
  return NextResponse.json({ error: "op" }, { status: 400 });
}
