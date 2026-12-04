"use client";
import { milestoneLabel } from "@/lib/seed-facts";

import { ParishTabs } from "@/components/ParishTabs";
import { Contribution } from "@/components/Progress";
import { Seedling, stageLabel } from "@/components/Seedling";
import { harvestAt } from "@/lib/domain";
import { jumpTask, progressLine } from "@/lib/milestones";
import { neighbourWins } from "@/lib/neighbour";
import { useNeighbourView } from "@/lib/use-church";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";

export default function GardenPage() {
  const params = useParams<{ churchId: string }>();
  const churchId = decodeURIComponent(params.churchId);
  const { church, ready } = useNeighbourView(churchId);
  const { t, date } = useI18n();
  if (!ready || !church) return <main className="min-h-dvh bg-sand" />;
  const year = new Date(church.since ?? Date.UTC(2024, 0, 1)).getUTCFullYear();
  const growing = church.seeds.filter((seed) => seed.stage !== "harvest" && !seed.closed);
  const wins = neighbourWins(church);
  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-28 pt-6">
      <h1 className="text-3xl font-semibold">{t("garden.title")}</h1>
      <p className="mt-2 text-lg font-semibold text-leaf">{t("garden.winsSince", { count: wins.length, year })}</p>
      <div className="mt-2">
        <Contribution church={church} />
      </div>
      <div className="mt-4 grid gap-3">
        {growing.map((seed) => (
          <Link key={seed.id} href={`/c/${churchId}/seed/${seed.id}`} className={`flex flex-wrap items-center gap-3 rounded-3xl p-4 shadow-card ${seed.resting ? "bg-white/60 text-ink/50" : "bg-white"}`}>
            <span className="flex w-16 shrink-0 justify-center">
              <Seedling stage={seed.stage} size={64} />
            </span>
            <span className="min-w-0 flex-1 basis-40 break-words">
              <span className="block text-xs font-semibold uppercase tracking-widest text-leaf">{stageLabel(seed.stage, t)}</span>
              <span className="block font-semibold">{seed.name}</span>
              <span className="mt-1 block text-sm text-leaf">
                {seed.resting
                  ? t("garden.restingUntil", { date: date(seed.restingUntil || 0, "dayMonth") })
                  : jumpTask(seed)
                    ? t("garden.jumpIn", { task: milestoneLabel(jumpTask(seed)?.title ?? "", t.locale) })
                    : progressLine(seed, t)}
              </span>
              <span className="block text-sm text-ink/70">
                {t("garden.voicesHands", { voices: seed.voices, hands: seed.hands })}
              </span>
            </span>
          </Link>
        ))}
      </div>
      {wins.length ? <h2 className="mt-8 text-sm font-semibold uppercase tracking-widest text-leaf">{t("garden.wins")}</h2> : null}
      <div className="mt-3 grid gap-3">
        {wins.map((seed) => (
          <Link key={seed.id} href={`/c/${churchId}/seed/${seed.id}`} className="break-words rounded-3xl bg-white p-4 shadow-card">
            <span className="text-xs font-semibold text-leaf">
              {t("seed.fixedOn", { date: date(harvestAt(seed), "monthYear") })}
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
