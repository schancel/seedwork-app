import { requireAnySteward } from "@/lib/auth";
import { classifyText } from "@/lib/fallback";
import { asStrings, completeJson } from "@/lib/llm";
import type { ProblemNode } from "@/lib/types";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const denied = await requireAnySteward(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as {
    text?: string;
    nodes?: Pick<ProblemNode, "id" | "title" | "issueId">[];
  } | null;
  const text = body?.text?.trim() ?? "";
  const nodes = Array.isArray(body?.nodes) ? body.nodes : [];
  const cached = classifyText(text, nodes);
  if (!text) return NextResponse.json({ source: "cached", ...cached });

  const live = await completeJson(
    "classify",
    JSON.stringify({
      text,
      existing: nodes.map((node) => ({ id: node.id, title: node.title, issueId: node.issueId })),
    }),
  );
  if (!live || typeof live.nodeId !== "string" || typeof live.title !== "string") {
    return NextResponse.json({ source: "cached", ...cached });
  }
  const nodeId = live.nodeId.trim();
  const known = nodes.find((node) => node.id === nodeId);
  return NextResponse.json({
    source: "live",
    nodeId: known?.id ?? nodeId,
    title: known?.title ?? live.title.trim(),
    summary: typeof live.summary === "string" ? live.summary.trim() : cached.summary,
    issueId: typeof live.issueId === "string" && live.issueId !== "null" ? live.issueId : cached.issueId,
    isNew: known ? false : Boolean(live.isNew ?? !nodes.some((node) => node.id === nodeId)),
    ignored: asStrings(live.notes, 1),
  });
}
