import { clearedCookie, cookieFor, endStewardSessions, stewardOf } from "@/lib/auth";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Signs the steward out on every device, not only this one: the epoch is bumped,
 * so a copied or stolen cookie stops working too.
 */
export async function POST(request: Request) {
  const churchId = await stewardOf(request);
  if (churchId) await endStewardSessions(churchId);
  const response = NextResponse.json({ ok: true });
  response.headers.append("Set-Cookie", cookieFor(request, clearedCookie()));
  return response;
}
