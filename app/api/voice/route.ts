import { getChurch, saveChurch } from "@/lib/cache";
import { isClosed } from "@/lib/domain";
import { matchTopic, topicById } from "@/lib/topics";
import { publishVoice } from "@/lib/sign";
import { completeJson } from "@/lib/llm";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    churchId?: string;
    text?: string;
    photo?: string;
    where?: string;
    when?: string;
  } | null;
  const church = body?.churchId ? getChurch(body.churchId) : null;
  const text = body?.text?.trim() ?? "";
  if (!church || !text) return NextResponse.json({ error: "missing" }, { status: 400 });

  let topicId = matchTopic(text);
  const live = await completeJson(
    "classify",
    JSON.stringify({
      text,
      topics: church.topics.map((topic) => ({ id: topic.id, title: topic.title })),
    }),
  );
  if (typeof live?.nodeId === "string" && church.topics.some((topic) => topic.id === live.nodeId)) {
    topicId = live.nodeId;
  } else if (typeof live?.issueId === "string" && church.topics.some((topic) => topic.id === live.issueId)) {
    topicId = live.issueId;
  }

  const seed = church.seeds.find(
    (item) =>
      item.topicId === topicId &&
      item.stage !== "harvest" &&
      !isClosed(item) &&
      !(typeof item.fallowUntil === "number" && item.fallowUntil > Date.now()),
  );
  if (body?.photo && church.voices.some((item) => item.photo === body.photo)) {
    const topic = topicById(topicId);
    const neighbours = church.voices.filter((item) => item.topicId === topicId).length;
    return NextResponse.json({
      church,
      topicId,
      topicTitle: topic.title,
      seedId: seed?.id ?? null,
      seedName: seed?.name ?? null,
      neighbours,
      others: Math.max(0, neighbours - 1),
      duplicate: true,
    });
  }
  const voice = {
    id: `v-${Date.now().toString(36)}`,
    text,
    topicId,
    seedId: seed?.id,
    photo: body?.photo,
    where: body?.where?.trim() || undefined,
    when: body?.when?.trim() || undefined,
    createdAt: Date.now(),
  };
  church.voices.unshift(voice);
  saveChurch(church);
  void publishVoice(church.id, text, topicId);
  const topic = topicById(topicId);
  const neighbours = church.voices.filter((item) => item.topicId === topicId).length;
  return NextResponse.json({
    church,
    topicId,
    topicTitle: topic.title,
    seedId: seed?.id ?? null,
    seedName: seed?.name ?? null,
    neighbours,
    others: Math.max(0, neighbours - 1),
  });
}
