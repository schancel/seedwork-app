"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { Path } from "@/components/Progress";
import { SeedStory } from "@/components/SeedStory";
import { Seedling, stageLabel } from "@/components/Seedling";
import { handsOn, isClosed, isResting, similarSeeds } from "@/lib/domain";
import { toolboxFor } from "@/lib/facts";
import { suggestions, tacticRecord } from "@/lib/guidance";
import { topicById } from "@/lib/topics";
import { touchChurch, useChurch, waLink } from "@/lib/use-church";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

export default function SeedPage() {
  return <PastorFrame>{(id) => <SeedView churchId={id} />}</PastorFrame>;
}

function SeedView({ churchId }: { churchId: string }) {
  const params = useParams<{ id: string }>();
  const { church, ready, reload } = useChurch(churchId);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [stepTitle, setStepTitle] = useState("");
  const [tacticId, setTacticId] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [awake, setAwake] = useState(false);

  if (!ready || !church) return <main className="min-h-[60vh]" />;
  const seed = church.seeds.find((item) => item.id === params.id);
  if (!seed) {
    return (
      <main className="px-8 py-16">
        <h1 className="text-4xl font-semibold">That seed isn't here.</h1>
        <p className="mt-3 text-xl">It may have been renamed.</p>
        <Link href="/pastor/seeds" className="mt-8 inline-flex min-h-14 items-center rounded-full bg-leaf px-6 font-semibold text-white">
          Go to the Garden
        </Link>
      </main>
    );
  }
  const topic = topicById(seed.topicId);
  const box = toolboxFor(topic.issueId);
  const offers = suggestions(seed);
  const similar = similarSeeds(church, seed);
  const hands = handsOn(seed);
  const record = tacticRecord(church, offers.now.tacticId);

  async function replant() {
    await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "replant", seedId: seed!.id }),
    });
    touchChurch();
    await reload();
  }

  async function wake() {
    await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "wake", seedId: seed!.id }),
    });
    setAwake(true);
    touchChurch();
    await reload();
  }

  async function choose(offer: { tacticId: string; text: string }) {
    setStepTitle(offer.text);
    setTacticId(offer.tacticId);
    setEditing(true);
    setDrafting(true);
    setText("");
    const response = await fetch("/api/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, seedId: seed!.id, tacticId: offer.tacticId, step: offer.text }),
    });
    const data = (await response.json()) as { draft?: string };
    setText(data.draft || offer.text);
    setDrafting(false);
  }

  async function save(step: string, draft: string, nextTactic: string) {
    await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "action", seedId: seed!.id, text: step, draft, tacticId: nextTactic }),
    });
    setEditing(false);
    touchChurch();
    await reload();
  }

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* The share link still carries the draft. */
    }
  }

  return (
    <main className="mx-auto max-w-[45rem] px-6 pb-20">
      <Link href="/pastor/seeds" className="text-sm font-semibold text-leaf">
        Seeds
      </Link>
      <div className="mt-4">
        <Path seed={seed} />
      </div>
      <div className="mt-4 flex flex-col items-center text-center">
        <Seedling stage={seed.stage} size={112} />
        <p className="mt-2 text-sm font-semibold uppercase tracking-widest text-leaf">{isClosed(seed) ? (seed.closed === "failed" ? "Didn't hold" : seed.closed === "partial" ? "Part way" : "Set aside") : stageLabel(seed.stage)}</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">{seed.name}</h1>
        <p className="mt-3 text-xl text-ink/80">{seed.summary.replace(seed.winLine, "").replace(/^[\s.]+|[\s.]+$/g, "") || seed.name}</p>
        <p className="mt-2 text-lg">{seed.winLine}</p>
        {awake ? <p className="mt-3 text-lg font-semibold text-leaf">Awake.</p> : null}
      </div>
      {isResting(seed) ? (
        <div className="mt-6 rounded-3xl bg-white px-5 py-4 text-center shadow-card">
          <p className="text-lg">Resting until {new Date(seed.fallowUntil || 0).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}.</p>
          <button type="button" className="mt-3 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white" onClick={() => void wake()}>
            Wake now
          </button>
        </div>
      ) : null}
      <div className="mt-6 flex flex-col items-center gap-3">
        {isClosed(seed) ? null : seed.stage === "harvest" ? (
          <button type="button" className="min-h-14 rounded-full bg-leaf px-6 font-semibold text-white" onClick={() => void replant()}>
            They backed out? Replant
          </button>
        ) : isResting(seed) ? null : seed.action || seed.history.some((entry) => entry.kind === "step") ? (
          <Link href={`/pastor/seed/${seed.id}/happened`} className="inline-flex min-h-14 items-center rounded-full bg-leaf px-6 font-semibold text-white">
            What happened?
          </Link>
        ) : null}
        {!isClosed(seed) && seed.stage !== "harvest" && !isResting(seed) ? (
          <Link href={`/pastor/seed/${seed.id}/rest`} className="text-sm font-semibold text-leaf">
            Rest this seed
          </Link>
        ) : null}
        {!isClosed(seed) && seed.stage === "plant" ? (
          <Link href={`/pastor/seed/${seed.id}/harvest`} className="text-sm font-semibold text-leaf">
            Harvest
          </Link>
        ) : null}
      </div>
      <SeedStory seed={seed} voices={church.voices} next={offers.now.text} />
      <section className="mt-6 rounded-3xl bg-white p-5 shadow-card">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">From the brain</h2>
        <p className="mt-2">{box.law[0]}</p>
        <p className="mt-2 text-ink/80">
          {similar.total} similar {similar.total === 1 ? "seed" : "seeds"}, {similar.harvested} harvested.
        </p>
      </section>
      <button type="button" className="mt-4 text-sm font-semibold text-leaf" onClick={() => setOpen((value) => !value)}>
        {open ? "Hide toolbox" : "Toolbox"}
      </button>
      {open ? (
        <div className="mt-3 space-y-4 rounded-3xl bg-white p-5 text-base leading-snug shadow-card">
          <div>
            <h2 className="font-semibold">The law</h2>
            {box.law.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <div>
            <h2 className="font-semibold">Who is responsible</h2>
            {box.who.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          {box.numbers.length ? (
            <div>
              <h2 className="font-semibold">Key numbers</h2>
              {box.numbers.map((item) => (
                <p key={item.text}>
                  {item.text} <span className="text-ink/60">({item.source})</span>
                </p>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      <section className="mt-10">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">Next step</h2>
        <button type="button" className="mt-3 w-full rounded-3xl bg-sage px-5 py-5 text-left" onClick={() => void choose(offers.now)}>
          <span className="block text-2xl font-semibold">{offers.now.text}</span>
          <span className="mt-1 block text-sm text-ink/60">Toward: {seed.goal?.line || seed.winLine}</span>
          {record ? <span className="mt-1 block text-sm">{record}</span> : null}
        </button>
        <div className="mt-3 grid gap-2">
          {offers.alternatives
            .filter((offer) => offer.text !== offers.now.text && offer.text !== stepTitle)
            .map((offer) => (
              <button
                key={offer.tacticId}
                type="button"
                className="min-h-12 rounded-2xl border border-line bg-white px-4 py-3 text-left font-semibold"
                onClick={() => void choose(offer)}
              >
                {offer.text}
                {tacticRecord(church, offer.tacticId) ? <span className="mt-1 block text-xs font-normal pb-1">{tacticRecord(church, offer.tacticId)}</span> : null}
              </button>
            ))}
        </div>
        {editing ? (
          <div className="mt-4">
            <p className="text-sm font-semibold text-ink/70">{stepTitle}</p>
            <textarea className="mt-2 w-full rounded-2xl border border-line bg-white px-4 py-3 text-lg" value={text} placeholder={drafting ? "Writing a draft…" : ""} onChange={(event) => setText(event.target.value)} />
            <button type="button" disabled={drafting || !text.trim()} className="mt-3 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white disabled:opacity-40" onClick={() => void save(stepTitle, text, tacticId || offers.now.tacticId)}>
              Use this step
            </button>
            <div className="mt-3 flex gap-4">
              <button type="button" className="text-sm font-semibold text-leaf" onClick={() => void copyDraft()}>
                Copy
              </button>
              <a href={waLink(text)} className="text-sm font-semibold text-leaf">
                Share to WhatsApp
              </a>
            </div>
          </div>
        ) : null}
      </section>
      <section className="mt-8">
        <h2 className="text-lg font-semibold">{hands === 1 ? "1 hand" : `${hands} hands`}</h2>
        <p className="mt-2 text-ink/80">{seed.helpers.map((helper) => helper.nickname).join(", ") || (hands ? "Neighbours have signed their names." : "No one has joined yet.")}</p>
      </section>
    </main>
  );
}
