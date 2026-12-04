"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { Seedling } from "@/components/Seedling";
import type { HarvestGoal } from "@/lib/domain";
import { voiceCount } from "@/lib/domain";
import type { GoalSuggestion } from "@/lib/harvest-goal";
import { useChurch, waLink } from "@/lib/use-church";
import Link from "next/link";
import { useEffect, useState } from "react";

const HARVEST_LINE: Record<string, string> = {
  water: "The taps will run clear for a month",
  sewage: "The council will fix the broken line",
  ambulance: "A working ambulance will answer this suburb",
  medicine: "The clinic will keep the essential medicines",
  wetlands: "The vlei edge will stay free of new plots",
  power: "The clinic road will keep its lights at night",
  refuse: "The corner heap will be cleared each week",
  roads: "A car will reach the clinic after rain",
  "school-fees": "The school will take the levy in instalments",
};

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
  const [goal, setGoal] = useState<HarvestGoal | null>(null);
  const [goals, setGoals] = useState<GoalSuggestion[]>([]);
  const [named, setNamed] = useState(false);
  const [goaled, setGoaled] = useState(false);
  const [seedId, setSeedId] = useState<string | null>(null);

  useEffect(() => {
    if (!church || topicId) return;
    const topic = new URLSearchParams(window.location.search).get("topic");
    if (!topic) return;
    setTopicId(topic);
    const found = church.topics.find((item) => item.id === topic);
    if (found) setName(found.title);
  }, [church, topicId]);

  useEffect(() => {
    if (!church || !topicId || !named) return;
    void fetch("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId: church.id, topicId }),
    })
      .then((response) => response.json() as Promise<{ goals?: GoalSuggestion[] }>)
      .then((data: { goals?: GoalSuggestion[] }) => {
        if (data.goals?.length) setGoals(data.goals);
      })
      .catch(() => setGoals([]));
  }, [church, topicId, named]);

  if (!ready || !church) return <main className="min-h-[60vh]" />;
  const topics = [...church.topics].filter((topic) => voiceCount(church, topic.id) > 0).sort((a, b) => voiceCount(church, b.id) - voiceCount(church, a.id));
  const harvestHint = HARVEST_LINE[topicId ?? ""] ?? "The need will be met, and people will see it.";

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
      body: JSON.stringify({
        churchId: church!.id,
        op: "plant",
        topicId,
        name,
        need,
        winLine,
        goal:
          goal && goal.line === winLine
            ? goal
            : { who: goal?.who, what: goal?.what, byWhen: goal?.byWhen, measure: winLine, line: winLine },
      }),
    });
    const data = (await response.json()) as { seedId: string };
    setSeedId(data.seedId);
  }

  if (seedId) {
    return (
      <main className="mx-auto flex min-h-[78vh] max-w-3xl flex-col items-center justify-center px-6 text-center">
        <Seedling stage="seed" pulse size={200} />
        <h1 className="mt-4 text-5xl font-semibold tracking-tight">Planted.</h1>
        <p className="mt-4 text-xl">{church.name} planted “{name || "a seed"}”.</p>
        <a href={waLink(`${church.name} just planted “${name || "a seed"}”.`)} className="tap mt-6 text-sm font-semibold text-leaf">
          Share to WhatsApp
        </a>
        <Link href={`/pastor/seed/${seedId}`} className="mt-8 inline-flex min-h-16 items-center rounded-full bg-leaf px-8 text-lg font-semibold text-white">
          Continue
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[45rem] px-6 py-8">
      <Link href="/pastor/voices" className="tap text-sm font-semibold text-leaf">
        Back
      </Link>
      {named && !goaled ? null : (
        <>
          <h1 className="mt-6 text-5xl font-semibold tracking-tight">Plant a seed</h1>
          <p className="mt-3 text-xl text-ink/80">Name what your people are already saying.</p>
        </>
      )}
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
          <button type="button" className="tap mt-2 text-sm font-semibold text-leaf" onClick={() => void help()}>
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
          <button type="button" disabled={!name.trim()} className="mt-6 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white disabled:opacity-40" onClick={() => setNamed(true)}>
            Continue
          </button>
        </div>
      ) : !goaled ? (
        <div>
          <h2 className="mt-4 text-3xl font-semibold">Set the harvest goal</h2>
          <p className="mt-2 text-lg">Pick a goal you can check, or write your own.</p>
          <button
            type="button"
            disabled={!winLine.trim()}
            className="mt-4 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white disabled:opacity-40"
            onClick={() => setGoaled(true)}
          >
            Continue
          </button>
          <div className="mt-3 grid gap-2">
            {goals.slice(0, 2).map((item) => (
              <button
                key={item.line}
                type="button"
                className={`rounded-2xl px-4 py-3 text-left shadow-card ${winLine === item.line ? "bg-sage" : "bg-white"}`}
                onClick={() => {
                  setGoal(item);
                  setWinLine(item.line);
                }}
              >
                <span className="block text-lg font-semibold">{item.line}</span>
                <span className="mt-1 block text-sm text-ink/60">{item.evidence}</span>
              </button>
            ))}
          </div>
          <label className="mt-4 block text-sm font-semibold">
            Harvest when
            <input className="mt-2 w-full rounded-2xl border border-line bg-white px-4 py-3 text-lg" value={winLine} placeholder={harvestHint} onChange={(event) => setWinLine(event.target.value)} />
          </label>
          <button type="button" className="tap mt-2 text-sm font-semibold text-leaf" onClick={() => setWinLine(goals[0]?.line || harvestHint)}>
            Help me write it
          </button>
          {winLine.trim() ? null : <p className="mt-2 text-sm text-ink/60">Write what harvest looks like.</p>}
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
