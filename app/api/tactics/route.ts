import { requireAnySteward } from "@/lib/auth";
import { loadTactics } from "@/lib/brain";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await requireAnySteward(request);
  if (denied) return denied;
  return NextResponse.json({ tactics: loadTactics() });
}
