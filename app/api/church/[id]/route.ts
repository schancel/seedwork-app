import { requireSteward, stewardOf, validChurchId } from "@/lib/auth";
import { neighbourView } from "@/lib/neighbour";
import { DEMO_CHURCH_ID, loadChurch, resetDemo } from "@/lib/store";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * The full church for its own steward. Everyone else, and the /c pages even for the
 * steward (`?view=neighbour`), get the allow-listed neighbour view (lib/neighbour.ts).
 */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const church = validChurchId(id) ? await loadChurch(id) : null;
  if (!church) return NextResponse.json({ error: "unknown" }, { status: 404 });
  const asNeighbour = new URL(request.url).searchParams.get("view") === "neighbour";
  const full = !asNeighbour && (await stewardOf(request)) === church.id;
  return NextResponse.json(full ? church : neighbourView(church), { headers: { "Cache-Control": "no-store" } });
}

/** Steward only: `{ reset: true }` rebuilds the demo church. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!validChurchId(id)) return NextResponse.json({ error: "unknown" }, { status: 404 });
  const denied = await requireSteward(request, id);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as { reset?: boolean } | null;
  if (id === DEMO_CHURCH_ID && body?.reset) return NextResponse.json(await resetDemo());
  const church = await loadChurch(id);
  if (!church) return NextResponse.json({ error: "unknown" }, { status: 404 });
  return NextResponse.json(church);
}
