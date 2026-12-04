import { stewardOf } from "@/lib/auth";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

/** `{ churchId }` for a signed-in steward, `{ churchId: null }` otherwise. */
export async function GET(request: Request) {
  const churchId = await stewardOf(request);
  return json({ churchId });
}
