import { stewardOf } from "@/lib/auth";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** `{ churchId }` for a signed-in steward, `{ churchId: null }` otherwise. */
export async function GET(request: Request) {
  const churchId = await stewardOf(request);
  return NextResponse.json({ churchId }, { headers: { "Cache-Control": "no-store" } });
}
