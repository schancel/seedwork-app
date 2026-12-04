"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { voiceCount } from "@/lib/domain";
import { useChurch, waLink } from "@/lib/use-church";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function PlantPage() {
  return <PastorFrame>{(id) => <Plant id={id} />}</PastorFrame>;
}

function Plant({ id }: { id: string }) {
  const { church, ready } = useChurch(id);
  const [topicId, setTopicId] = useState<string | null>(null);
  const [why, setWhy] = useState("");
  const [name, setName] = useState("");
  const [need, setNeed] = useState<"voice" | "hands" | null>(null);
  const [winLine, setWinLine] = useState("");
  const [named, setNamed] = useState(false);
  const [seedId, setSeedId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    if (!church || topicId) return;
    const topic = new URLSearchParams(window.location.search).get("topic");
    if (!topic) return;
    setTopicId(topic);
    const found = church.topics.find((item) => item.id === topic);
    if (found) setName(found.title);
  }, [church, topicId]);

  if (!ready || !church) return <main className="min-h-[60vh]" />;
  const topics = [...church.topics].filter((topic) => voiceCount(church, topic.id) > 0).sort((a, b) => voiceCount(church, b.id) - voiceCount(church, a.id));

  async function help() {
    const response = await fetch("/api/choose", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId: church!.id }),
    });
    const data = (await response.json()) as { topicId: string; sentence: string };
    setTopicId(data.topicId);
    setWhy(data.sentence);
    const topic = church!.topics.find((item) => item.id === data.topicId);
    if (topic && !name) setName(topic.title);
  }

  async function plant() {
    if (!topicId || !need) return;
    const response = await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId: church!.id, op: "plant", topicId, name, need, winLine }),
    });
    const data = (await response.json()) as { seedId: string };
    const link = `${window.location.origin}/c/${church!.id}/seed/${data.seedId}`;
    setSeedId(data.seedId);
    setDraft(`${church!.name} planted “${name || "a seed"}”. ${link}`);
  }

  if (seedId) {
    return (
      <main className="mx-auto flex min-h-[78vh] max-w-3xl flex-col items-center justify-center px-6 text-center">
        <h1 className="text-5xl font-semibold tracking-tight">Planted.</h1>
        <p className="mt-4 text-xl">{draft}</p>
        <Link href={`/pastor/seed/${seedId}`} className="mt-8 inline-flex min-h-16 items-center rounded-full bg-leaf px-8 text-lg font-semibold text-white">
          Open the seed
        </Link>
        <a href={waLink(draft)} className="mt-4 text-sm font-semibold text-leaf">
          Share to WhatsApp
        </a>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <Link href="/pastor/voices" className="text-sm font-semibold text-leaf">
        Back
      </Link>
      <h1 className="mt-6 text-5xl font-semibold tracking-tight">Plant a seed</h1>
      <p className="mt-3 text-xl text-ink/80">Name what your people are already saying.</p>
      {!topicId ? (
        <div className="mt-8 grid gap-3">
          {topics.slice(0, 3).map((topic) => (
            <button
              key={topic.id}
              type="button"
              className="min-h-16 rounded-3xl bg-white px-5 text-left text-lg font-semibold shadow-card"
              onClick={() => {
                setTopicId(topic.id);
                setName(topic.title);
                setWhy(`${voiceCount(church, topic.id)} voices are already here.`);
              }}
            >
              {topic.title}
              <span className="ml-2 text-leaf">{voiceCount(church, topic.id)}</span>
            </button>
          ))}
          <button type="button" className="mt-2 text-sm font-semibold text-leaf" onClick={() => void help()}>
            Help me choose
          </button>
        </div>
      ) : !named ? (
        <div className="mt-8">
          {why ? <p className="text-xl">{why}</p> : null}
          <label className="mt-6 block text-sm font-semibold">
            Name it in your words
            <input className="mt-2 w-full rounded-2xl border border-line bg-white px-4 py-3 text-lg" value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <label className="mt-4 block text-sm font-semibold">
            What does harvest look like?
            <input className="mt-2 w-full rounded-2xl border border-line bg-white px-4 py-3 text-lg" value={winLine} placeholder="Council fixes the Mukuvisi sewage line" onChange={(event) => setWinLine(event.target.value)} />
          </label>
          <button type="button" disabled={!name.trim() || !winLine.trim()} className="mt-6 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white disabled:opacity-40" onClick={() => setNamed(true)}>
            Continue
          </button>
        </div>
      ) : !need ? (
        <div className="mt-8 grid gap-3">
          <p className="text-xl">What does it need first?</p>
          <button type="button" className="min-h-16 rounded-3xl bg-white px-5 text-left text-lg font-semibold shadow-card" onClick={() => setNeed("voice")}>
            Hear more from my people
          </button>
          <button type="button" className="min-h-16 rounded-3xl bg-leaf px-5 text-left text-lg font-semibold text-white" onClick={() => setNeed("hands")}>
            Gather helpers
          </button>
        </div>
      ) : (
        <div className="mt-10">
          <p className="text-xl">
            {name}. {need === "voice" ? "It needs more voices." : "It needs hands."}
          </p>
          <button type="button" className="mt-8 min-h-16 rounded-full bg-leaf px-8 text-lg font-semibold text-white" onClick={() => void plant()}>
            Plant
          </button>
        </div>
      )}
    </main>
  );
}
