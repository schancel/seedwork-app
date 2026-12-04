import { classifyText } from "@/lib/fallback";
import { asStrings, completeJson } from "@/lib/llm";
import type { ProblemNode } from "@/lib/types";
import { json } from "@/lib/http";
import { modelRequest } from "@/lib/model-gate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const gate = await modelRequest<{
    text?: string;
    nodes?: Pick<ProblemNode, "id" | "title" | "issueId">[];
  }>(request);
  if (gate.denied) return gate.denied;
  const body = gate.body;
  const text = body?.text?.trim() ?? "";
  const nodes = Array.isArray(body?.nodes) ? body.nodes : [];
  const cached = classifyText(text, nodes);
  if (!text) return json({ source: "cached", ...cached });

  const live = await completeJson(
    "classify",
    JSON.stringify({
      text,
      existing: nodes.map((node) => ({ id: node.id, title: node.title, issueId: node.issueId })),
    }),
  );
  if (!live || typeof live.nodeId !== "string" || typeof live.title !== "string") {
    return json({ source: "cached", ...cached });
  }
  const nodeId = live.nodeId.trim();
  const known = nodes.find((node) => node.id === nodeId);
  return json({
    source: "live",
    nodeId: known?.id ?? nodeId,
    title: known?.title ?? live.title.trim(),
    summary: typeof live.summary === "string" ? live.summary.trim() : cached.summary,
    issueId: typeof live.issueId === "string" && live.issueId !== "null" ? live.issueId : cached.issueId,
    isNew: known ? false : Boolean(live.isNew ?? !nodes.some((node) => node.id === nodeId)),
    ignored: asStrings(live.notes, 1),
  });
}
