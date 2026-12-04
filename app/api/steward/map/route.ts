import { requireSteward, validChurchId } from "@/lib/auth";
import { mapData } from "@/lib/map";
import { loadChurch } from "@/lib/store";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Steward only: voices with a rough area and growing seeds, for /pastor/map. */
export async function GET(request: Request) {
  const churchId = new URL(request.url).searchParams.get("churchId") ?? "";
  if (!validChurchId(churchId)) return NextResponse.json({ error: "unknown" }, { status: 404 });
  const denied = await requireSteward(request, churchId);
  if (denied) return denied;
  const church = await loadChurch(churchId);
  if (!church) return NextResponse.json({ error: "unknown" }, { status: 404 });
  return NextResponse.json(mapData(church), { headers: { "Cache-Control": "no-store" } });
}
