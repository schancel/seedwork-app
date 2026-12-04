import { clearedCookie, cookieFor, endStewardSessions, stewardOf } from "@/lib/auth";
import { json } from "@/lib/http";
import { isSharedDemoChurch } from "@/lib/demo";

export const dynamic = "force-dynamic";

/**
 * Signs the steward out on every device, not only this one: the epoch is bumped,
 * so a copied or stolen cookie stops working too.
 */
export async function POST(request: Request) {
  const churchId = await stewardOf(request);
  // The shared demo's session is used by many people at once: sign out this device only.
  if (churchId && !isSharedDemoChurch(churchId)) await endStewardSessions(churchId);
  const response = json({ ok: true });
  response.headers.append("Set-Cookie", cookieFor(request, clearedCookie()));
  return response;
}
