import { getChurch } from "@/lib/cache";
import { chooseTopic } from "@/lib/guidance";
import { completeJson } from "@/lib/llm";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { churchId?: string } | null;
  const church = body?.churchId ? getChurch(body.churchId) : null;
  if (!church) return NextResponse.json({ error: "missing" }, { status: 400 });
  const cached = chooseTopic(church);
  const live = await completeJson(
    "chat",
    JSON.stringify({
      task: "Name the strongest topic that does not already have a growing seed. One sentence why. JSON: { topicId, sentence }",
      topics: church.topics.map((topic) => ({
        id: topic.id,
        voices: church.voices.filter((voice) => voice.topicId === topic.id).length,
      })),
      growing: church.seeds.filter((seed) => seed.stage !== "harvest").map((seed) => seed.topicId),
    }),
  );
  const topicId = typeof live?.topicId === "string" && church.topics.some((topic) => topic.id === live.topicId) ? live.topicId : cached.topicId;
  const sentence = typeof live?.reply === "string" && live.reply.length < 180 ? live.reply : cached.sentence;
  return NextResponse.json({ topicId, sentence, source: live ? "live" : "cached" });
}
