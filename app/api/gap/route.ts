import { requireAnySteward } from "@/lib/auth";
import { gapFromGuide } from "@/lib/fallback";
import { loadIssue, loadFolder } from "@/lib/brain";
import { asStrings, completeJson } from "@/lib/llm";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const denied = await requireAnySteward(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as {
    issueId?: string;
    title?: string;
    testimonies?: string[];
  } | null;
  const issue = body?.issueId ? loadIssue(body.issueId) : null;
  const civics = loadFolder("civics")
    .map((file) => file.body)
    .join("\n\n")
    .slice(0, 2500);
  const testimonies = (body?.testimonies ?? []).filter((line) => typeof line === "string").slice(0, 8);
  const cached = gapFromGuide(issue?.raw ?? "", testimonies);

  const live = await completeJson(
    "gap",
    JSON.stringify({
      problem: body?.title ?? issue?.id ?? "a community problem",
      issueNotes: issue?.body ?? "",
      civics,
      testimonies,
    }),
  );
  if (!live) return NextResponse.json(cached);

  const promised = asStrings(live.promised, 5);
  const questions = asStrings(live.questions, 5);
  const lived = asStrings(live.lived, 4);
  if (!promised.length && !questions.length) return NextResponse.json(cached);

  return NextResponse.json({
    source: "live",
    lived: lived.length ? lived : cached.lived,
    promised: promised.length ? promised : cached.promised,
    questions: questions.length ? questions : cached.questions,
    caution: typeof live.caution === "string" && live.caution.trim() ? live.caution.trim() : cached.caution,
  });
}
