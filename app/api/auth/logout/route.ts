import { clearedCookie, cookieFor } from "@/lib/auth";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const response = NextResponse.json({ ok: true });
  response.headers.append("Set-Cookie", cookieFor(request, clearedCookie()));
  return response;
}
