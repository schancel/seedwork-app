import { refuse } from "@/lib/rate-limit";
import { stewardOf } from "@/lib/auth";
import { createInvite, removeLink, setShareDetail, stewardLinks } from "@/lib/mentor-store";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";


/** Steward only: this church's mentor links and open invites. */
export async function GET(request: Request) {
  const churchId = await stewardOf(request);
  if (!churchId) return refuse(request, 401, "signIn", { error: "sign in" });
  return json({ links: await stewardLinks(churchId) });
}

/**
 * Steward only.
 * `{ op: "invite" }` makes a one-time code, returned once and stored only as a hash.
 * `{ op: "remove", linkId }` ends a link or cancels an invite.
 * `{ op: "share", linkId, shareDetail }` lets that mentor open the seed list, or not.
 */
export async function POST(request: Request) {
  const churchId = await stewardOf(request);
  if (!churchId) return refuse(request, 401, "signIn", { error: "sign in" });
  const body = (await request.json().catch(() => null)) as { op?: unknown; linkId?: unknown; shareDetail?: unknown } | null;
  const linkId = typeof body?.linkId === "string" ? body.linkId : "";

  if (body?.op === "invite") {
    const code = await createInvite(churchId);
    return json({ code, links: await stewardLinks(churchId) });
  }
  if (body?.op === "remove" && linkId) {
    if (!(await removeLink(churchId, linkId))) return refuse(request, 404, "unknown", { error: "unknown" });
    return json({ links: await stewardLinks(churchId) });
  }
  if (body?.op === "share" && linkId && typeof body.shareDetail === "boolean") {
    if (!(await setShareDetail(churchId, linkId, body.shareDetail))) return refuse(request, 404, "unknown", { error: "unknown" });
    return json({ links: await stewardLinks(churchId) });
  }
  return refuse(request, 400, "op", { error: "op" });
}
