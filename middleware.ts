import { NextResponse, type NextRequest } from "next/server";
import { makeT, requestLocale } from "@/lib/i18n";

/**
 * Cross-site request checks for cookie-signed-in API calls. A POST that carries a
 * steward or mentor session cookie must be JSON (the protobuf voice route is the only
 * exception), and if the browser sent an Origin it must be this host.
 * SameSite=Lax already blocks most cross-site POSTs; this closes the rest.
 */
const SESSION = /(?:^|;\s*)(seedwork_steward|seedwork_mentor)=/;

/** `{ error, code }`, the message in the reader's language (seedwork_lang cookie, then Accept-Language). */
function refuse(request: NextRequest, status: number, code: "crossSite" | "sendJson") {
  const t = makeT(requestLocale(request));
  return NextResponse.json({ error: t(`errors.${code}`), code }, { status, headers: { "Cache-Control": "no-store" } });
}

export function middleware(request: NextRequest) {
  if (request.method !== "POST") return NextResponse.next();
  if (!SESSION.test(request.headers.get("cookie") ?? "")) return NextResponse.next();

  const origin = request.headers.get("origin");
  if (origin !== null) {
    let host = "";
    try {
      host = new URL(origin).host;
    } catch {
      /* "null" or garbage: refused below */
    }
    const expected = request.headers.get("host") ?? request.nextUrl.host;
    if (!host || host !== expected) return refuse(request, 403, "crossSite");
  }

  if (request.nextUrl.pathname !== "/api/voice") {
    const type = (request.headers.get("content-type") ?? "").toLowerCase();
    if (!type.startsWith("application/json")) return refuse(request, 415, "sendJson");
  }
  return NextResponse.next();
}

export const config = { matcher: "/api/:path*" };
