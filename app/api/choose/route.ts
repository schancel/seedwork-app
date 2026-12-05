import { refuse } from "@/lib/rate-limit";
import { requireSteward, validChurchId } from "@/lib/auth";
import { loadChurch } from "@/lib/store";
import { chooseTopic } from "@/lib/guidance";
import { completeJson } from "@/lib/llm";
import { json } from "@/lib/http";
import { voiceCount } from "@/lib/seed-facts";
import { churchScope } from "@/lib/demo";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { churchId?: string } | null;
  if (!validChurchId(body?.churchId)) return refuse(request, 400, "missing", { error: "missing" });
  const denied = await requireSteward(request, body.churchId);
  if (denied) return denied;
  const church = await loadChurch(body.churchId, await churchScope(request));
  if (!church) return refuse(request, 400, "missing", { error: "missing" });
  const cached = chooseTopic(church);
  const live = await completeJson(
    "chat",
    JSON.stringify({
      task: "Name the strongest topic that does not already have a growing seed. One sentence why. JSON: { topicId, sentence }",
      topics: church.topics.map((topic) => ({
        id: topic.id,
        voices: voiceCount(church, topic.id),
      })),
      growing: church.seeds.filter((seed) => seed.stage !== "harvest").map((seed) => seed.topicId),
    }),
  );
  const topicId = typeof live?.topicId === "string" && church.topics.some((topic) => topic.id === live.topicId) ? live.topicId : cached.topicId;
  const sentence = typeof live?.reply === "string" && live.reply.length < 180 ? live.reply : cached.sentence;
  return json({ topicId, sentence, source: live ? "live" : "cached" });
}
