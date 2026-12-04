"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { Seedling, stageLabel } from "@/components/Seedling";
import { isResting } from "@/lib/domain";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";

export default function SeedsPage() {
  return <PastorFrame>{(id) => <Seeds id={id} />}</PastorFrame>;
}

function Seeds({ id }: { id: string }) {
  const { church, ready } = useChurch(id);
  if (!ready || !church) return <main className="min-h-[40vh]" />;
  return (
    <main className="mx-auto max-w-5xl px-8 pb-16">
      <h1 className="text-5xl font-semibold tracking-tight">Seeds</h1>
      <p className="mt-3 text-xl">{church.seeds.filter((seed) => seed.stage !== "harvest").length} growing.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {church.seeds.map((seed) => (
          <Link key={seed.id} href={`/pastor/seed/${seed.id}`} className={`rise flex items-center gap-4 rounded-3xl p-5 shadow-card ${isResting(seed) ? "bg-white/50 text-ink/50" : "bg-white"}`}>
            <Seedling stage={seed.stage} size={96} />
            <span>
              <span className="block text-xs font-semibold uppercase tracking-widest text-leaf">
                {isResting(seed) ? `Resting until ${new Date(seed.fallowUntil || 0).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : stageLabel(seed.stage)}
              </span>
              <span className="mt-1 block text-2xl font-semibold">{seed.name}</span>
              {seed.story ? <span className="mt-1 block text-sm">{seed.story}</span> : null}
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}
