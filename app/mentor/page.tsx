"use client";

import { MentorFrame, shortDate, type MentorOverview } from "@/components/MentorFrame";
import Link from "next/link";
import { useState } from "react";

export default function MentorPage() {
  return <MentorFrame>{(overview, reload) => <Home overview={overview} reload={reload} />}</MentorFrame>;
}

const STAGES: { key: keyof MentorOverview["churches"][number]["seedsByStage"]; label: string }[] = [
  { key: "seed", label: "Seed" },
  { key: "sprout", label: "Sprout" },
  { key: "plant", label: "Plant" },
  { key: "harvest", label: "Harvested" },
  { key: "resting", label: "Resting" },
  { key: "closed", label: "Closed" },
];

function Home({ overview, reload }: { overview: MentorOverview; reload: () => Promise<void> }) {
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const open = overview.questions.filter((question) => question.status === "open");
  const answered = overview.questions.filter((question) => question.status === "answered");

  async function link() {
    if (busy) return;
    setBusy(true);
    setNote("");
    try {
      const response = await fetch("/api/mentor/link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const data = (await response.json().catch(() => ({}))) as { churchName?: string; error?: string };
      if (response.ok) {
        setCode("");
        setNote(`Linked to ${data.churchName || "the church"}.`);
        await reload();
      } else {
        setNote(data.error || "That code did not work.");
      }
    } catch {
      setNote("Could not reach Seedwork. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-5 pb-16 md:px-8">
      <h1 className="mt-4 text-5xl font-semibold tracking-tight">Churches</h1>
      <p className="mt-3 text-xl text-ink/80">Totals only. Neighbours' words stay with their church.</p>

      {open.length ? (
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">Questions waiting</h2>
          <ul className="mt-3 grid gap-3">
            {open.map((question) => (
              <li key={question.id}>
                <Link href={`/mentor/questions/${question.id}`} className="block rounded-3xl bg-white p-5 shadow-card">
                  <span className="block text-sm text-ink/60">
                    {question.churchName} · {question.seed} · {shortDate(question.createdAt)}
                  </span>
                  <span className="mt-1 line-clamp-3 block whitespace-pre-wrap break-words text-lg">{question.body}</span>
                  <span className="mt-2 block text-sm font-semibold text-leaf">Answer →</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-8 grid gap-4">
        {overview.churches.map((church) => (
          <article key={church.churchId} className="rounded-3xl bg-white p-6 shadow-card">
            <h2 className="text-2xl font-semibold">{church.name}</h2>
            <p className="mt-1 text-sm text-ink/60">Last activity {shortDate(church.lastActivity)}</p>
            <h3 className="mt-5 text-sm font-semibold uppercase tracking-widest text-leaf">Voices, last 90 days</h3>
            {church.voicesByTopic.length ? (
              <ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 text-lg sm:grid-cols-2">
                {church.voicesByTopic.map((topic) => (
                  <li key={topic.topicId} className="flex justify-between gap-3">
                    <span>{topic.title}</span>
                    <span className="font-semibold">{topic.count}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-lg">None.</p>
            )}
            <p className="mt-1 text-sm text-ink/60">{church.voices90} in all.</p>
            <h3 className="mt-5 text-sm font-semibold uppercase tracking-widest text-leaf">Seeds</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {STAGES.filter((stage) => church.seedsByStage[stage.key] > 0).map((stage) => (
                <li key={stage.key} className="rounded-full bg-sage px-4 py-1 text-base">
                  {stage.label} <span className="font-semibold">{church.seedsByStage[stage.key]}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-lg">
              {church.harvests === 1 ? "1 harvest" : `${church.harvests} harvests`}
            </p>
            {church.shareDetail ? (
              <Link href={`/mentor/church/${church.churchId}`} className="tap mt-4 inline-block text-sm font-semibold text-leaf">
                Seed list →
              </Link>
            ) : null}
          </article>
        ))}
        {!overview.churches.length ? <p className="rounded-3xl bg-white p-5 text-lg shadow-card">No church has linked to you yet.</p> : null}
      </div>

      <section className="mt-10 max-w-md">
        <h2 className="text-2xl font-semibold">Link to a church</h2>
        <p className="mt-2 text-lg">Enter the code the steward gave you. It works once.</p>
        <label className="mt-4 block text-sm font-semibold">
          Invite code
          <input
            className="mt-2 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base uppercase tracking-widest"
            autoCapitalize="characters"
            autoComplete="off"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </label>
        <button
          type="button"
          disabled={busy || code.replace(/[^A-Za-z0-9]/g, "").length < 12}
          /* The main action until a church is linked; after that, a quiet one below the totals. */
          className={`mt-3 min-h-12 rounded-full px-5 font-semibold disabled:opacity-60 ${overview.churches.length ? "border border-line bg-white" : "bg-leaf text-white"}`}
          onClick={() => void link()}
        >
          Link
        </button>
        {note ? <p className="mt-2 text-base text-ink/80">{note}</p> : null}
      </section>

      {answered.length ? (
        <section className="mt-10">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">Answered</h2>
          <ul className="mt-3 space-y-2">
            {answered.map((question) => (
              <li key={question.id}>
                <Link href={`/mentor/questions/${question.id}`} className="text-lg underline decoration-line underline-offset-4">
                  {question.body.length > 90 ? `${question.body.slice(0, 90)}…` : question.body}
                </Link>
                <span className="ml-2 text-sm text-ink/60">{question.churchName}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
