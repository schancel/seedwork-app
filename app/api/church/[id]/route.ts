import { refuse } from "@/lib/rate-limit";
import { requireSteward, stewardOf, validChurchId } from "@/lib/auth";
import { neighbourView } from "@/lib/neighbour";
import { DEMO_CHURCH_ID, loadChurch, resetDemo } from "@/lib/store";
import { json } from "@/lib/http";
import { churchScope } from "@/lib/demo";

export const dynamic = "force-dynamic";

/**
 * The full church for its own steward. Everyone else, and the /c pages even for the
 * steward (`?view=neighbour`), get the allow-listed neighbour view (lib/neighbour.ts).
 */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const church = validChurchId(id) ? await loadChurch(id, await churchScope(request)) : null;
  if (!church) return refuse(request, 404, "unknown", { error: "unknown" });
  const asNeighbour = new URL(request.url).searchParams.get("view") === "neighbour";
  const steward = (await stewardOf(request)) === church.id;
  /* A demo session's own plants (lib/store ChurchScope) show in its neighbour view only labelled, and only to its pastor (lib/voice-receipt visibleTo). */
  return json(steward && !asNeighbour ? church : neighbourView(church, Date.now(), { visitorPlants: steward }));
}

/** Steward only: `{ reset: true }` rebuilds the demo church. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!validChurchId(id)) return refuse(request, 404, "unknown", { error: "unknown" });
  const denied = await requireSteward(request, id);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as { reset?: boolean } | null;
  const scope = await churchScope(request);
  if (id === DEMO_CHURCH_ID && body?.reset) return json(await resetDemo(scope));
  const church = await loadChurch(id, scope);
  if (!church) return refuse(request, 404, "unknown", { error: "unknown" });
  return json(church);
}
