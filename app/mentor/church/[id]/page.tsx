"use client";

import { MentorFrame, shortDate } from "@/components/MentorFrame";
import type { MentorSeed } from "@/lib/mentor";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { goalClause } from "@/lib/format";

export default function MentorChurchPage() {
  return <MentorFrame>{() => <Seeds />}</MentorFrame>;
}

const STATUS: Record<MentorSeed["status"], string> = { growing: "Growing", resting: "Resting", closed: "Closed", harvested: "Harvested" };

function Seeds() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<{ name: string; seeds: MentorSeed[] } | null>(null);
  const [denied, setDenied] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    void fetch(`/api/mentor/church/${encodeURIComponent(params.id)}`, { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<{ name: string; seeds: MentorSeed[] }>) : Promise.reject(new Error("denied"))))
      .then(setData)
      .catch(() => setDenied(true));
  }, [params.id]);

  if (denied) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-10 md:px-8">
        <p className="text-xl">The steward has not shared the seed list.</p>
        <Link href="/mentor" className="tap mt-4 inline-block text-sm font-semibold text-leaf">
          Back
        </Link>
      </main>
    );
  }
  if (!data) return <main className="min-h-[50vh]" />;

  return (
    <main className="mx-auto max-w-3xl px-5 pb-16 md:px-8">
      <Link href="/mentor" className="tap text-sm font-semibold text-leaf">
        Back
      </Link>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight">{data.name}</h1>
      <p className="mt-2 text-lg text-ink/80">The steward shared the seed list. Neighbours' words and helpers stay private.</p>
      <ul className="mt-6 grid gap-3">
        {data.seeds.map((seed) => (
          <li key={seed.id} className="rounded-3xl bg-white p-5 shadow-card">
            <p className="text-sm text-ink/60">
              {seed.topic} · {STATUS[seed.status]}
            </p>
            <h2 className="mt-1 text-2xl font-semibold">{seed.name}</h2>
            <p className="mt-1 text-lg">Harvest when {goalClause(seed.goal.line)}.</p>
            {seed.goal.who ? <p className="text-sm text-ink/70">Who delivers: {seed.goal.who}</p> : null}
            <button type="button" className="tap mt-3 text-sm font-semibold text-leaf" onClick={() => setOpen(open === seed.id ? null : seed.id)}>
              {open === seed.id ? "Less" : "Milestones and history"}
            </button>
            {open === seed.id ? (
              <div className="mt-3 space-y-4">
                <ol className="space-y-1">
                  {seed.milestones.map((milestone) => (
                    <li key={milestone.n} className="text-base">
                      {milestone.n}. {milestone.title} <span className="text-ink/60">({milestone.status})</span>
                    </li>
                  ))}
                </ol>
                <ol className="space-y-2 border-l-2 border-sage pl-4">
                  {seed.history.map((entry, index) => (
                    <li key={index}>
                      <p className="text-xs font-semibold uppercase tracking-widest text-leaf">
                        {shortDate(entry.at)} · {entry.kind}
                      </p>
                      <p className="text-base">{entry.text}</p>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </main>
  );
}
