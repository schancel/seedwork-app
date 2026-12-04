import { loadFolder, type BrainFile } from "@/lib/brain";
import fs from "node:fs";
import path from "node:path";
import { getChurch } from "@/lib/cache";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const church = getChurch(url.searchParams.get("churchId") || "hills");
  if (!q || !church) return NextResponse.json({ voices: [], seeds: [], playbook: [] });

  const voices = church.voices
    .filter((voice) => voice.text.toLowerCase().includes(q))
    .slice(0, 6)
    .map((voice) => ({ id: voice.id, text: voice.text, topicId: voice.topicId, where: voice.where, when: voice.when }));

  const seeds = church.seeds
    .filter((seed) => `${seed.name} ${seed.summary} ${seed.story ?? ""} ${seed.winLine}`.toLowerCase().includes(q))
    .slice(0, 6)
    .map((seed) => ({ id: seed.id, name: seed.name, summary: seed.story || seed.summary, stage: seed.stage }));

  const playbook = [...loadFolder("playbook"), ...loadCases(), ...loadFolder("tactics"), ...loadFolder("issues"), ...loadFolder("lessons")]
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

function loadCases(): BrainFile[] {
  const dir = path.join(process.cwd(), "brain", "playbook", "examples");
  if (!fs.existsSync(dir)) return [];
  let names: string[] = [];
  try {
    names = fs.readdirSync(dir);
  } catch {
    return [];
  }
  const files: BrainFile[] = [];
  for (const name of names) {
    if (!name.endsWith(".md") || name === "README.md") continue;
    try {
      const raw = fs.readFileSync(path.join(dir, name), "utf8");
      const id = name.replace(/\.md$/, "");
      const titleLine = raw.split("\n").find((line) => line.startsWith("title:")) || raw.split("\n").find((line) => line.startsWith("# "));
      const title = titleLine ? titleLine.replace(/^title:\s*/, "").replace(/^#\s+/, "").replace(/^["']|["']$/g, "") : id;
      files.push({ folder: "playbook/examples", id, raw, data: { title }, body: raw });
    } catch {
      /* skip an unreadable case file */
    }
  }
  return files;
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
