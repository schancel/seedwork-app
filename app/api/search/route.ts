import { stewardOf, validChurchId } from "@/lib/auth";
import { loadCases, loadFolder, loadLessons } from "@/lib/brain";
import { loadChurch } from "@/lib/store";
import { json } from "@/lib/http";
import { tokenMatch, tokenScore } from "@/lib/tokens";
import { churchScope } from "@/lib/demo";

/** Items whose text holds the query's words (lib/tokens), best first. */
function byWords<T>(items: T[], text: (item: T) => string, q: string): T[] {
  return items
    .map((item) => ({ item, score: tokenMatch(text(item), q) ? tokenScore(text(item), q) : 0 }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((row) => row.item);
}

export const dynamic = "force-dynamic";


/**
 * Voices and seeds are for the church's own steward only. Anyone else gets the
 * bundled brain markdown alone: never neighbours' words, and never the lessons
 * mentors shared (D1 shared_lessons), which only signed-in stewards search.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().toLowerCase().slice(0, 200);
  if (!q) return json({ voices: [], seeds: [], playbook: [] });
  const signedIn = await stewardOf(request);
  const churchId = url.searchParams.get("churchId") || "";
  const church = signedIn && signedIn === churchId && validChurchId(churchId) ? await loadChurch(churchId, await churchScope(request)) : null;

  const voices = byWords(church?.voices ?? [], (voice) => voice.text, q)
    .slice(0, 6)
    .map((voice) => ({ id: voice.id, text: voice.text, topicId: voice.topicId, where: voice.where, when: voice.when, area: voice.area }));

  const seeds = byWords(church?.seeds ?? [], (seed) => `${seed.name} ${seed.summary} ${seed.story ?? ""} ${seed.winLine}`, q)
    .slice(0, 6)
    .map((seed) => ({ id: seed.id, name: seed.name, summary: seed.story || seed.summary, stage: seed.stage }));

  const lessons = signedIn ? await loadLessons() : loadFolder("lessons");
  const playbook = byWords([...loadFolder("playbook"), ...loadCases(), ...loadFolder("tactics"), ...loadFolder("issues"), ...lessons], (file) => `${file.data.name ?? ""} ${file.id} ${file.body}`, q)
    .slice(0, 6)
    .map((file) => ({
      id: file.id,
      folder: file.folder,
      title: file.data.name || file.data.title || titleFrom(file.body) || file.id,
      text: snippet(file.body),
      topic: file.data.title || "",
    }));

  return json({ voices, seeds, playbook });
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
