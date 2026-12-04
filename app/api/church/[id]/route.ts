import { getChurch, resetDemo } from "@/lib/cache";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const church = getChurch(id);
  if (!church) return NextResponse.json({ error: "unknown" }, { status: 404 });
  return NextResponse.json(church);
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { reset?: boolean } | null;
  if (id === "hills" && body?.reset) return NextResponse.json(resetDemo());
  const church = getChurch(id);
  if (!church) return NextResponse.json({ error: "unknown" }, { status: 404 });
  return NextResponse.json(church);
}
