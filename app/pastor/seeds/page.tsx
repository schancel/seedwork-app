"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { Seedling, stageLabel } from "@/components/Seedling";
import { harvestAt, isClosed, isResting } from "@/lib/domain";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";

function when(at: number): string {
  return new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function SeedsPage() {
  return <PastorFrame>{(id) => <Seeds id={id} />}</PastorFrame>;
}

function Seeds({ id }: { id: string }) {
  const { church, ready } = useChurch(id);
  if (!ready || !church) return <main className="min-h-[40vh]" />;
  const active = church.seeds.filter((seed) => seed.stage !== "harvest" && !isClosed(seed) && !isResting(seed));
  const fallow = church.seeds.filter((seed) => isResting(seed));
  const wins = church.seeds.filter((seed) => seed.stage === "harvest").sort((a, b) => harvestAt(b) - harvestAt(a));
  const setDown = church.seeds.filter((seed) => isClosed(seed));
  return (
    <main className="mx-auto max-w-[45rem] px-5 pb-16 md:px-8">
      <h1 className="text-5xl font-semibold tracking-tight">Garden</h1>
      <p className="mt-3 text-xl text-ink/80">What is growing, what is resting, and what already bore fruit.</p>

      <h2 className="mt-10 text-sm font-semibold uppercase tracking-widest text-leaf">Active</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {active.map((seed) => (
          <Link key={seed.id} href={`/pastor/seed/${seed.id}`} className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-card">
            <span className="flex w-16 shrink-0 justify-center sm:w-24">
              <Seedling stage={seed.stage} size={84} />
            </span>
            <span>
              <span className="block text-xs font-semibold uppercase tracking-widest text-leaf">{stageLabel(seed.stage)}</span>
              <span className="mt-1 block text-2xl font-semibold">{seed.name}</span>
              <span className="mt-1 block text-sm text-ink/70">{seed.summary}</span>
            </span>
          </Link>
        ))}
      </div>

      <h2 className="mt-12 text-sm font-semibold uppercase tracking-widest text-ink/50">Fallow</h2>
      {fallow.length ? null : <p className="mt-3 text-ink/60">None resting.</p>}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {fallow.map((seed) => (
          <Link key={seed.id} href={`/pastor/seed/${seed.id}`} className="flex items-center justify-between gap-4 rounded-3xl bg-white/50 px-5 py-4 text-ink/60 shadow-card">
            <span className="text-lg font-semibold">{seed.name}</span>
            <span className="text-sm">Resting until {when(seed.fallowUntil || 0)}</span>
          </Link>
        ))}
      </div>

      <h2 className="mt-12 text-sm font-semibold uppercase tracking-widest text-leaf">Wins</h2>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {wins.map((seed) => (
          <Link key={seed.id} href={`/pastor/seed/${seed.id}`} className="rounded-3xl bg-white p-5 shadow-card">
            <span className="text-xs font-semibold uppercase tracking-widest text-leaf">{when(harvestAt(seed))}</span>
            <span className="mt-1 block text-xl font-semibold">{seed.name}</span>
            <span className="mt-1 block text-sm leading-snug text-ink/80">{seed.story}</span>
          </Link>
        ))}
      </div>

      {setDown.length ? (
        <>
          <h2 className="mt-12 text-sm font-semibold uppercase tracking-widest text-ink/40">Set down</h2>
          <ul className="mt-3 space-y-1 text-sm text-ink/60">
            {setDown.map((seed) => (
              <li key={seed.id}>
                <Link href={`/pastor/seed/${seed.id}`} className="font-semibold">
                  {seed.name}
                </Link>
                <span> · {seed.closed === "partial" ? "Part way" : seed.closed === "failed" ? "Didn't hold" : "Set aside"} · {seed.story}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </main>
  );
}
