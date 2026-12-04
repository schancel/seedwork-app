"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { Seedling } from "@/components/Seedling";
import { outcomeCopy, type Outcome, type Stage } from "@/lib/domain";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

const CHOICES: { id: Outcome; label: string }[] = [
  { id: "worked", label: "Worked" },
  { id: "partly", label: "Partly" },
  { id: "didnt", label: "Didn’t" },
];

export default function HappenedPage() {
  return <PastorFrame>{(id) => <Happened churchId={id} />}</PastorFrame>;
}

function Happened({ churchId }: { churchId: string }) {
  const params = useParams<{ id: string }>();
  const { church, ready } = useChurch(churchId);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [note, setNote] = useState("");
  const [grown, setGrown] = useState<Stage | null>(null);

  if (!ready || !church) return <main className="min-h-[50vh]" />;
  const seed = church.seeds.find((item) => item.id === params.id);
  if (!seed) return <main className="px-8 py-10 text-3xl">Missing seed.</main>;

  async function save(written: string) {
    const response = await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "happened", seedId: seed!.id, outcome, note: written }),
    });
    const data = (await response.json()) as { stage: Stage };
    setGrown(data.stage);
  }

  if (grown && outcome) {
    const copy = outcomeCopy(outcome);
    return (
      <main className="mx-auto flex min-h-[78vh] max-w-3xl flex-col items-center justify-center px-6 text-center">
        <Seedling stage={grown} pulse size={240} />
        <p className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-leaf">{copy.title}</p>
        <h1 className="mt-3 text-5xl font-semibold">{copy.sentence}</h1>
        {outcome === "worked" ? (
          <>
            <p className="mt-4 text-sm font-semibold tracking-[0.18em] text-leaf">WE ARE DOING IT</p>
            <p className="mt-2 text-xl">The plant grew.</p>
          </>
        ) : null}
        <Link href={`/pastor/seed/${params.id}`} className="mt-8 inline-flex min-h-16 items-center rounded-full bg-leaf px-8 text-lg font-semibold text-white">
          Choose the next step
        </Link>
        <Link href={`/pastor/seed/${params.id}/rest`} className="mt-4 text-sm font-semibold text-ink/50">
          Rest this seed
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[78vh] max-w-3xl flex-col px-6 py-8">
      <Link href={`/pastor/seed/${seed.id}`} className="tap text-sm font-semibold text-leaf">
        Back
      </Link>
      <h1 className="mt-4 text-5xl font-semibold tracking-tight">What happened?</h1>
      <p className="mt-3 text-xl">A short note helps, but it's optional.</p>
      <div className="mt-4 grid gap-2">
        {CHOICES.map((choice) => {
          const selected = outcome === choice.id;
          return (
            <button
              key={choice.id}
              type="button"
              aria-pressed={selected}
              className={`min-h-14 rounded-3xl text-2xl font-semibold shadow-card ${selected ? "bg-sage ring-2 ring-leaf" : "bg-white"}`}
              onClick={() => setOutcome(choice.id)}
            >
              {choice.label}
            </button>
          );
        })}
      </div>
      {outcome ? (
        <div className="mt-4">
          <label className="block text-sm font-semibold">
            Add a note (optional)
            <textarea
              className="mt-2 w-full rounded-3xl border border-line bg-white px-4 py-3 text-lg font-normal"
              rows={2}
              placeholder="What happened? e.g. Councillor promised a crew by Friday."
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
          <button type="button" className="mt-3 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white" onClick={() => void save(note.trim())}>
            Save
          </button>
          <button type="button" className="mt-3 block text-sm font-semibold text-ink/50" onClick={() => void save("")}>
            Skip
          </button>
        </div>
      ) : null}
    </main>
  );
}
