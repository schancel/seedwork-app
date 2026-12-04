"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { Path } from "@/components/Progress";
import { Seedling, stageLabel } from "@/components/Seedling";
import { entryText, handsOn, isClosed, isResting, outcomeCopy, pathIndex, placeLabel, prettyWhen, similarSeeds, spoken } from "@/lib/domain";
import { toolboxFor } from "@/lib/facts";
import { suggestions, tacticRecord } from "@/lib/guidance";
import { topicById } from "@/lib/topics";
import { useChurch, waLink } from "@/lib/use-church";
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
  const [tacticId, setTacticId] = useState("");

  if (!ready || !church) return <main className="min-h-[60vh]" />;
  const seed = church.seeds.find((item) => item.id === params.id);
  if (!seed) {
    return (
      <main className="px-8 py-16">
        <h1 className="text-4xl font-semibold">That seed is not here.</h1>
      </main>
    );
  }
  const topic = topicById(seed.topicId);
  const box = toolboxFor(topic.issueId);
  const offers = suggestions(seed);
  const quotes = church.voices
    .filter((voice) => voice.topicId === seed.topicId)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 3);
  const similar = similarSeeds(church, seed);
  const timeline = [...seed.history].sort((a, b) => a.at - b.at);
  const hands = handsOn(seed);
  const record = tacticRecord(church, offers.now.tacticId);

  async function replant() {
    await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "replant", seedId: seed!.id }),
    });
    await reload();
  }

  async function wake() {
    await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "wake", seedId: seed!.id }),
    });
    await reload();
  }

  async function save(nextText: string, nextTactic: string) {
    await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "action", seedId: seed!.id, text: nextText, tacticId: nextTactic }),
    });
    setEditing(false);
    await reload();
  }

  return (
    <main className="mx-auto max-w-3xl px-6 pb-20">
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
        <p className="mt-2 text-lg">Harvest when: {seed.winLine}</p>
      </div>
      <div className="mt-6 flex flex-col items-start gap-3">
        {isClosed(seed) ? null : seed.stage === "harvest" ? (
          <button type="button" className="min-h-14 rounded-full bg-leaf px-6 font-semibold text-white" onClick={() => void replant()}>
            They backed out? Replant
          </button>
        ) : isResting(seed) ? (
          <button type="button" className="min-h-14 rounded-full bg-leaf px-6 font-semibold text-white" onClick={() => void wake()}>
            Wake it
          </button>
        ) : pathIndex(seed) < 2 ? null : (
          <Link href={`/pastor/seed/${seed.id}/happened`} className="inline-flex min-h-14 items-center rounded-full bg-leaf px-6 font-semibold text-white">
            What happened?
          </Link>
        )}
        {!isClosed(seed) && seed.stage !== "harvest" && !isResting(seed) ? (
          <Link href={`/pastor/seed/${seed.id}/rest`} className="text-sm font-semibold text-ink/60">
            Rest this seed
          </Link>
        ) : null}
        {!isClosed(seed) && seed.stage === "plant" ? (
          <Link href={`/pastor/seed/${seed.id}/harvest`} className="text-sm font-semibold text-leaf">
            Harvest
          </Link>
        ) : null}
      </div>
      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">What happened</h2>
        <ol className="mt-3 space-y-2">
          {timeline.map((entry) => (
            <li key={entry.id} className="rounded-2xl bg-white px-4 py-3 shadow-card">
              <span className="text-xs font-semibold uppercase tracking-widest text-ink/50">
                {new Date(entry.at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                {entry.outcome ? ` · ${outcomeCopy(entry.outcome).title}` : ""}
              </span>
              <span className="mt-1 block text-base">{entryText(entry)}</span>
            </li>
          ))}
        </ol>
      </section>
      <ul className="mt-6 space-y-2">
        {quotes.map((voice) => (
          <li key={voice.id} className="rounded-2xl bg-white px-4 py-3 text-lg shadow-card">
            {spoken(voice.text)}
            {voice.where ? <span className="mt-1 block text-sm text-ink/60">{placeLabel(voice.where)}{prettyWhen(voice.when) ? ` · ${prettyWhen(voice.when)}` : ""}</span> : null}
          </li>
        ))}
      </ul>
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
        <button
          type="button"
          className="mt-3 w-full rounded-3xl bg-sage px-5 py-5 text-left"
          onClick={() => {
            setText(offers.now.text);
            setTacticId(offers.now.tacticId);
            setEditing(true);
          }}
        >
          <span className="block text-2xl font-semibold">{offers.now.text}</span>
          {record ? <span className="mt-1 block text-sm">{record}</span> : null}
        </button>
        <div className="mt-3 grid gap-2">
          {offers.alternatives.map((offer) => (
            <button
              key={offer.tacticId}
              type="button"
              className="min-h-12 rounded-2xl border border-line bg-white px-4 text-left font-semibold"
              onClick={() => {
                setText(offer.text);
                setTacticId(offer.tacticId);
                setEditing(true);
              }}
            >
              {offer.text}
              {tacticRecord(church, offer.tacticId) ? <span className="mt-1 block text-xs font-normal">{tacticRecord(church, offer.tacticId)}</span> : null}
            </button>
          ))}
        </div>
        {editing ? (
          <div className="mt-4">
            <textarea className="w-full rounded-2xl border border-line bg-white px-4 py-3 text-lg" value={text} onChange={(event) => setText(event.target.value)} />
            <button type="button" className="mt-3 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white" onClick={() => void save(text, tacticId || offers.now.tacticId)}>
              Use this step
            </button>
          </div>
        ) : null}
        {seed.action ? (
          <a href={waLink(seed.action.draft)} className="mt-4 inline-flex text-sm font-semibold text-leaf">
            WhatsApp the helpers
          </a>
        ) : null}
      </section>
      <section className="mt-8">
        <h2 className="text-lg font-semibold">{hands === 1 ? "1 hand" : `${hands} hands`}</h2>
        <p className="mt-2 text-ink/80">{seed.helpers.map((helper) => helper.nickname).join(", ") || (hands ? "Neighbours have signed their names." : "No one has joined yet.")}</p>
      </section>
    </main>
  );
}
