"use client";

import { ParishTabs } from "@/components/ParishTabs";
import { Contribution } from "@/components/Progress";
import { Seedling, stageLabel } from "@/components/Seedling";
import { handsOn, harvestAt, isClosed, isResting, voiceCount } from "@/lib/domain";
import { jumpTask, progressLine } from "@/lib/milestones";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function GardenPage() {
  const params = useParams<{ churchId: string }>();
  const churchId = decodeURIComponent(params.churchId);
  const { church, ready } = useChurch(churchId);
  if (!ready || !church) return <main className="min-h-dvh bg-sand" />;
  const year = new Date(church.since ?? Date.UTC(2024, 0, 1)).getUTCFullYear();
  const growing = church.seeds.filter((seed) => seed.stage !== "harvest" && !isClosed(seed));
  const wins = church.seeds.filter((seed) => seed.stage === "harvest").sort((a, b) => harvestAt(b) - harvestAt(a));
  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-28 pt-6">
      <h1 className="text-3xl font-semibold">Garden</h1>
      <p className="mt-1 text-sm font-semibold tracking-[0.14em] text-leaf">WE ARE DOING IT</p>
      <p className="mt-2 text-lg font-semibold text-leaf">{wins.length} wins since {year}</p>
      <div className="mt-2">
        <Contribution church={church} />
      </div>
      <div className="mt-4 grid gap-3">
        {growing.map((seed) => (
          <Link key={seed.id} href={`/c/${churchId}/seed/${seed.id}`} className={`flex items-center gap-3 rounded-3xl p-4 shadow-card ${isResting(seed) ? "bg-white/60 text-ink/50" : "bg-white"}`}>
            <span className="flex w-24 shrink-0 justify-center">
              <Seedling stage={seed.stage} size={84} />
            </span>
            <span>
              <span className="block text-xs font-semibold uppercase tracking-widest text-leaf">{stageLabel(seed.stage)}</span>
              <span className="block font-semibold">{seed.name}</span>
              <span className="mt-1 block text-sm text-leaf">
                {isResting(seed) ? `Resting until ${new Date(seed.fallowUntil || 0).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : jumpTask(seed) ? `Jump in · ${jumpTask(seed)?.title}` : progressLine(seed)}
              </span>
              <span className="block text-sm text-ink/70">
                {voiceCount(church, seed.topicId)} voices · {handsOn(seed)} {handsOn(seed) === 1 ? "hand" : "hands"}
              </span>
            </span>
          </Link>
        ))}
      </div>
      {wins.length ? <h2 className="mt-8 text-sm font-semibold uppercase tracking-widest text-leaf">Wins</h2> : null}
      <div className="mt-3 grid gap-3">
        {wins.map((seed) => (
          <Link key={seed.id} href={`/c/${churchId}/seed/${seed.id}`} className="rounded-3xl bg-white p-4 shadow-card">
            <span className="text-xs font-semibold text-leaf">
              {new Date(harvestAt(seed)).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}
            </span>
            <span className="mt-1 block font-semibold">{seed.name}</span>
            {seed.story ? <span className="mt-1 block text-sm text-ink/70">{seed.story}</span> : null}
          </Link>
        ))}
      </div>
      <ParishTabs churchId={churchId} tab="garden" />
    </main>
  );
}
