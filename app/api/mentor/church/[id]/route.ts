import { mentorOf, validChurchId } from "@/lib/auth";
import { mentorSeeds } from "@/lib/mentor";
import { activeLink } from "@/lib/mentor-store";
import { loadChurch } from "@/lib/store";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Mentor only, and only when the steward shares detail: the seed list. No voices or helpers. */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const mentor = await mentorOf(request);
  if (!mentor) return NextResponse.json({ error: "sign in" }, { status: 401 });
  const link = validChurchId(id) ? await activeLink(mentor.id, id) : null;
  if (!link?.shareDetail) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const church = await loadChurch(id);
  if (!church) return NextResponse.json({ error: "unknown" }, { status: 404 });
  return NextResponse.json({ name: church.name, seeds: mentorSeeds(church) }, { headers: { "Cache-Control": "no-store" } });
}
