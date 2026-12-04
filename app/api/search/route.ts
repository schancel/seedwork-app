import { stewardOf, validChurchId } from "@/lib/auth";
import { loadCases, loadFolder, loadLessons } from "@/lib/brain";
import { loadChurch } from "@/lib/store";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const churchId = url.searchParams.get("churchId") || "hills";
  const church = q && validChurchId(churchId) ? await loadChurch(churchId) : null;
  if (!q || !church) return NextResponse.json({ voices: [], seeds: [], playbook: [] });
  /* Place and time of a voice are for the steward only. */
  const steward = (await stewardOf(request)) === church.id;

  const voices = church.voices
    .filter((voice) => voice.text.toLowerCase().includes(q))
    .slice(0, 6)
    .map((voice) =>
      steward
        ? { id: voice.id, text: voice.text, topicId: voice.topicId, where: voice.where, when: voice.when, area: voice.area }
        : { id: voice.id, text: voice.text, topicId: voice.topicId },
    );

  const seeds = church.seeds
    .filter((seed) => `${seed.name} ${seed.summary} ${seed.story ?? ""} ${seed.winLine}`.toLowerCase().includes(q))
    .slice(0, 6)
    .map((seed) => ({ id: seed.id, name: seed.name, summary: seed.story || seed.summary, stage: seed.stage }));

  const playbook = [...loadFolder("playbook"), ...loadCases(), ...loadFolder("tactics"), ...loadFolder("issues"), ...(await loadLessons())]
    .filter((file) => `${file.data.name ?? ""} ${file.id} ${file.body}`.toLowerCase().includes(q))
    .slice(0, 6)
    .map((file) => ({
      id: file.id,
      folder: file.folder,
      title: file.data.name || file.data.title || titleFrom(file.body) || file.id,
      text: snippet(file.body),
      topic: file.data.title || "",
    }));

  return NextResponse.json({ voices, seeds, playbook });
}

function titleFrom(body: string): string {
  const heading = body.split("\n").find((line) => line.startsWith("# "));
  return heading ? heading.replace(/^#\s+/, "").trim() : "";
}

function snippet(body: string): string {
  const text = body.replace(/^---[\s\S]*?---/, "");
  const line = text
    .split("\n")
    .map((item) => item.trim())
    .find((item) => item && !item.startsWith("#") && !/^[A-Za-z0-9_]+:\s/.test(item) && !item.includes("mentioned only"));
  return (line ?? "").slice(0, 180);
}
