"use client";

import { Folded } from "@/components/Folded";
import { MentorFrame, shortDate } from "@/components/MentorFrame";
import { distinctTexts, type QuestionContext } from "@/lib/mentor";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { goalClause } from "@/lib/format";

export default function MentorQuestionPage() {
  return <MentorFrame>{(_, reload) => <Question reloadOverview={reload} />}</MentorFrame>;
}

type View = {
  id: string;
  churchName: string;
  body: string;
  context: QuestionContext;
  status: "open" | "answered";
  answer: string | null;
  keep: boolean;
  shared: boolean;
  createdAt: number;
  answeredAt: number | null;
};

function Question({ reloadOverview }: { reloadOverview: () => Promise<void> }) {
  const params = useParams<{ id: string }>();
  const [view, setView] = useState<View | null>(null);
  const [missing, setMissing] = useState(false);
  const [answer, setAnswer] = useState("");
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [showSeed, setShowSeed] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`/api/mentor/questions/${encodeURIComponent(params.id)}`, { cache: "no-store" }).catch(() => null);
    if (!response?.ok) {
      setMissing(true);
      return;
    }
    const data = (await response.json()) as View;
    setView(data);
    setAnswer(data.answer ?? "");
    setTitle((current) => current || data.body.slice(0, 80));
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function send(body: Record<string, unknown>): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    setNote("");
    try {
      const response = await fetch(`/api/mentor/questions/${encodeURIComponent(params.id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json().catch(() => ({}))) as View & { error?: string };
      if (!response.ok) {
        setNote(data.error || "That did not save. Try again.");
        return false;
      }
      setView(data);
      return true;
    } catch {
      setNote("Could not reach Seedwork. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (missing) {
    return (
      <main className="mx-auto max-w-2xl px-5 py-10 md:px-8">
        <p className="text-xl">This question is not here. The church may have ended the link.</p>
        <Link href="/mentor" className="tap mt-4 inline-block text-sm font-semibold text-leaf">
          Back
        </Link>
      </main>
    );
  }
  if (!view) return <main className="min-h-[50vh]" />;
  const context = view.context;
  /* Questions saved before the summary dropped repeats can still carry them. */
  const notes = distinctTexts(context.notes);
  const voices = context.voices ? distinctTexts(context.voices) : [];

  return (
    <main className="mx-auto max-w-2xl px-5 pb-16 md:px-8">
      <Link href="/mentor" className="tap text-sm font-semibold text-leaf">
        Back
      </Link>
      <p className="mt-4 text-sm text-ink/60">
        {view.churchName} · {shortDate(view.createdAt)}
      </p>
      <Folded as="h1" text={view.body} className="mt-1 text-3xl font-semibold tracking-tight" />

      <section className="mt-4 rounded-3xl bg-white px-5 py-3 shadow-card" aria-labelledby="about-seed">
        <h2 id="about-seed" className="pt-1 text-sm font-semibold uppercase tracking-widest text-leaf">
          About the seed
        </h2>
        <p className="mt-1 text-lg font-semibold">{context.seed}</p>
        {voices.length > 0 && !showSeed ? <p className="mt-1 text-sm text-ink/70">The steward added neighbours' words.</p> : null}
        <div id="seed-detail" hidden={!showSeed}>
          <p className="mt-1 text-lg">Harvest when {goalClause(context.harvestGoal)}.</p>
          {context.milestone ? <p className="mt-1 text-lg">Now: {context.milestone}</p> : null}
          {notes.length ? (
            <>
              <h3 className="mt-4 text-sm font-semibold">What happened lately</h3>
              <ul className="mt-1 space-y-1">
                {notes.map((text, index) => (
                  <li key={index} className="border-l-2 border-sage pl-3 text-base">
                    {text}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {voices.length ? (
            <>
              <h3 className="mt-4 text-sm font-semibold">Neighbours' words, shared by the steward</h3>
              <ul className="mt-1 space-y-1">
                {voices.map((text, index) => (
                  <li key={index} className="border-l-2 border-sage pl-3 text-base">
                    {text}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
        <button type="button" aria-expanded={showSeed} aria-controls="seed-detail" className="flex min-h-11 items-center text-sm font-semibold text-leaf" onClick={() => setShowSeed(!showSeed)}>
          {showSeed ? "Hide the seed" : "Show the seed"}
        </button>
      </section>

      {view.status === "open" || editing ? (
        <section className="mt-5">
          <label className="block text-sm font-semibold">
            Your answer
            <textarea className="mt-2 min-h-32 w-full rounded-2xl border border-line bg-white px-4 py-3 text-lg" value={answer} onChange={(event) => setAnswer(event.target.value)} />
          </label>
          <p className="mt-1 text-sm text-ink/60">Facts, questions and options. The steward decides.</p>
          <button
            type="button"
            disabled={busy || !answer.trim()}
            className="mt-3 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white disabled:opacity-40"
            onClick={() =>
              void send({ op: "answer", answer }).then((ok) => {
                if (!ok) return;
                setEditing(false);
                void reloadOverview();
              })
            }
          >
            Send answer
          </button>
        </section>
      ) : (
        <section className="mt-5 rounded-3xl bg-sage p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-leaf">Your answer · {shortDate(view.answeredAt ?? 0)}</p>
          <p className="mt-2 whitespace-pre-wrap text-lg">{view.answer}</p>
          <button type="button" className="tap mt-3 text-sm font-semibold text-leaf" onClick={() => setEditing(true)}>
            Change
          </button>
          <label className="mt-4 flex min-h-11 items-center gap-3 text-lg font-semibold">
            <input type="checkbox" className="h-6 w-6 shrink-0 accent-leaf" checked={view.keep} disabled={busy} onChange={(event) => void send({ op: "keep", keep: event.target.checked })} />
            Worth keeping
          </label>
          {view.keep ? (
            view.shared ? (
              <p className="mt-3 text-base">In the shared guide. Every church's companion can cite it.</p>
            ) : confirming ? (
              <div className="mt-3 rounded-3xl bg-white p-4">
                <p className="text-base">Every church's companion will be able to cite this answer. The question and the church's name stay out.</p>
                <label className="mt-3 block text-sm font-semibold">
                  Short title
                  <input className="mt-2 w-full rounded-2xl border border-line px-3 py-3 text-base" value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} />
                </label>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
                  <button
                    type="button"
                    disabled={busy || !title.trim()}
                    className="min-h-12 whitespace-nowrap rounded-full bg-leaf px-5 font-semibold text-white disabled:opacity-40"
                    onClick={() => void send({ op: "share", title }).then((ok) => ok && setConfirming(false))}
                  >
                    Add to the shared guide
                  </button>
                  <button type="button" className="tap text-sm font-semibold text-leaf" onClick={() => setConfirming(false)}>
                    Not now
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="tap mt-3 text-sm font-semibold text-leaf" onClick={() => setConfirming(true)}>
                Add to the shared guide
              </button>
            )
          ) : null}
        </section>
      )}
      {note ? <p className="mt-3 text-base text-ink/80">{note}</p> : null}
    </main>
  );
}
