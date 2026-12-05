import { refuse } from "@/lib/rate-limit";
import { requireSteward, validChurchId } from "@/lib/auth";
import { mapData } from "@/lib/map";
import { loadChurch } from "@/lib/store";
import { json } from "@/lib/http";
import { churchScope } from "@/lib/demo";

export const dynamic = "force-dynamic";

/** Steward only: voices with a rough area and growing seeds, for /pastor/map. */
export async function GET(request: Request) {
  const churchId = new URL(request.url).searchParams.get("churchId") ?? "";
  if (!validChurchId(churchId)) return refuse(request, 404, "unknown", { error: "unknown" });
  const denied = await requireSteward(request, churchId);
  if (denied) return denied;
  const church = await loadChurch(churchId, await churchScope(request));
  if (!church) return refuse(request, 404, "unknown", { error: "unknown" });
  return json(mapData(church));
}
