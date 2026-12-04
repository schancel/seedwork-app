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
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [asked, setAsked] = useState(false);
  const [grown, setGrown] = useState<Stage | null>(null);

  if (!ready || !church) return <main className="min-h-[50vh]" />;
  const seed = church.seeds.find((item) => item.id === params.id);
  if (!seed) return <main className="px-8 py-10 text-3xl">Missing seed.</main>;

  async function ask() {
    const response = await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "question", seedId: seed!.id, outcome, note }),
    });
    const data = (await response.json()) as { question: string };
    setQuestion(data.question);
    setAsked(true);
  }

  async function save() {
    const response = await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "happened", seedId: seed!.id, outcome, note, answer }),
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
      <Link href={`/pastor/seed/${seed.id}`} className="text-sm font-semibold text-leaf">
        Back
      </Link>
      <h1 className="mt-6 text-5xl font-semibold tracking-tight">What happened?</h1>
      <p className="mt-3 text-xl">{asked ? question : "One note is enough."}</p>
      {!outcome ? (
        <div className="mt-8 grid gap-3">
          {CHOICES.map((choice) => (
            <button key={choice.id} type="button" className="min-h-16 rounded-3xl bg-white text-2xl font-semibold shadow-card" onClick={() => setOutcome(choice.id)}>
              {choice.label}
            </button>
          ))}
        </div>
      ) : !asked ? (
        <div className="mt-8">
          <textarea className="w-full rounded-3xl border border-line bg-white px-4 py-4 text-lg" value={note} onChange={(event) => setNote(event.target.value)} />
          <button type="button" className="mt-4 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white" onClick={() => void ask()}>
            Continue
          </button>
        </div>
      ) : (
        <div className="mt-8">
          <textarea className="w-full rounded-3xl border border-line bg-white px-4 py-4 text-lg" value={answer} onChange={(event) => setAnswer(event.target.value)} />
          <button type="button" className="mt-4 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white" onClick={() => void save()}>
            Save
          </button>
        </div>
      )}
    </main>
  );
}
