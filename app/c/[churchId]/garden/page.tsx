"use client";

import { ParishTabs } from "@/components/ParishTabs";
import { Seedling, stageLabel } from "@/components/Seedling";
import { voiceCount } from "@/lib/domain";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function GardenPage() {
  const params = useParams<{ churchId: string }>();
  const churchId = decodeURIComponent(params.churchId);
  const { church, ready } = useChurch(churchId);
  if (!ready || !church) return <main className="min-h-dvh bg-sand" />;
  const growing = church.seeds.filter((seed) => seed.stage !== "harvest");
  const wins = church.seeds.filter((seed) => seed.stage === "harvest");
  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-28 pt-6">
      <h1 className="text-3xl font-semibold">Garden</h1>
      <div className="mt-4 grid gap-3">
        {growing.map((seed) => (
          <Link key={seed.id} href={`/c/${churchId}/seed/${seed.id}`} className="rise flex items-center gap-3 rounded-3xl bg-white p-4 shadow-card">
            <Seedling stage={seed.stage} size={84} />
            <span>
              <span className="block font-semibold">{seed.name}</span>
              <span className="mt-1 block text-sm text-leaf">{seed.need === "voice" ? "Needs your voice" : "Needs hands"}</span>
              <span className="block text-sm text-ink/70">
                {voiceCount(church, seed.topicId)} voices · {seed.helpers.length} hands
              </span>
            </span>
          </Link>
        ))}
      </div>
      {wins.length ? <h2 className="mt-8 text-sm font-semibold uppercase tracking-widest text-leaf">Wins</h2> : null}
      <div className="mt-3 grid gap-3">
        {wins.map((seed) => (
          <Link key={seed.id} href={`/c/${churchId}/seed/${seed.id}`} className="flex items-center gap-3 rounded-3xl bg-white p-4 shadow-card">
            <Seedling stage="harvest" size={72} />
            <span>
              <span className="block text-xs font-semibold text-leaf">{stageLabel(seed.stage)}</span>
              <span className="block font-semibold">{seed.name}</span>
            </span>
          </Link>
        ))}
      </div>
      <ParishTabs churchId={churchId} tab="garden" />
    </main>
  );
}
