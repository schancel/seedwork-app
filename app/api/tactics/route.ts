import { requireAnySteward } from "@/lib/auth";
import { loadTactics } from "@/lib/brain";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await requireAnySteward(request);
  if (denied) return denied;
  return json({ tactics: loadTactics() });
}
