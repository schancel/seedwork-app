"use client";

import { Loading } from "@/components/Loading";
import { PastorFrame } from "@/components/PastorFrame";
import { Seedling, stageLabel } from "@/components/Seedling";
import { harvestAt, isClosed, isResting } from "@/lib/domain";
import { useChurch } from "@/lib/use-church";
import { DAY_ZONE } from "@/lib/calendar";
import Link from "next/link";
import { useI18n } from "@/lib/i18n/client";

export default function SeedsPage() {
  return <PastorFrame>{(id) => <Seeds id={id} />}</PastorFrame>;
}

function Seeds({ id }: { id: string }) {
  const { church, ready } = useChurch(id);
  const { t, date } = useI18n();
  const when = (at: number) => date(at, "dayMonthYear");
  if (!ready || !church) return <Loading />;
  const active = church.seeds.filter((seed) => seed.stage !== "harvest" && !isClosed(seed) && !isResting(seed));
  const fallow = church.seeds.filter((seed) => isResting(seed));
  const wins = church.seeds.filter((seed) => seed.stage === "harvest").sort((a, b) => harvestAt(b) - harvestAt(a));
  const setDown = church.seeds.filter((seed) => isClosed(seed));
  return (
    <main className="mx-auto max-w-[45rem] px-5 pb-16 md:px-8">
      <h1 className="text-5xl font-semibold tracking-tight">{t("pastor.nav.garden")}</h1>
      <p className="mt-3 text-xl text-ink/80">{t("pastor.seeds.line")}</p>
      <Link href="/pastor/plant?topic=other" className="tap mt-2 inline-block text-sm font-semibold text-leaf">
        {t("pastor.plant.other")}
      </Link>

      <h2 className="mt-10 text-sm font-semibold uppercase tracking-widest text-leaf">{t("pastor.seeds.active")}</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {active.map((seed) => (
          <Link key={seed.id} href={`/pastor/seed/${seed.id}`} className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-card">
            <span className="flex w-16 shrink-0 justify-center sm:w-24">
              <Seedling stage={seed.stage} size={84} />
            </span>
            <span>
              <span className="block text-xs font-semibold uppercase tracking-widest text-leaf">{stageLabel(seed.stage, t)}</span>
              <span className="mt-1 block text-2xl font-semibold">{seed.name}</span>
              <span className="mt-1 block text-sm text-ink/70">{seed.goal?.line || seed.winLine}</span>
            </span>
          </Link>
        ))}
      </div>

      <h2 className="mt-12 text-sm font-semibold uppercase tracking-widest text-ink/50">{t("pastor.seeds.fallow")}</h2>
      {fallow.length ? null : <p className="mt-3 text-ink/60">{t("pastor.seeds.noneResting")}</p>}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {fallow.map((seed) => (
          <Link key={seed.id} href={`/pastor/seed/${seed.id}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-3xl bg-white/50 px-5 py-4 text-ink/60 shadow-card">
            <span className="text-lg font-semibold">{seed.name}</span>
            <span className="text-sm">{t("pastor.seeds.restingUntil", { date: date(seed.fallowUntil || 0, "dayMonthYear", DAY_ZONE) })}</span>
          </Link>
        ))}
      </div>

      <h2 className="mt-12 text-sm font-semibold uppercase tracking-widest text-leaf">{t("pastor.seeds.wins")}</h2>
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
          <h2 className="mt-12 text-sm font-semibold uppercase tracking-widest text-ink/40">{t("pastor.seeds.setDown")}</h2>
          <ul className="mt-3 space-y-1 text-sm text-ink/60">
            {setDown.map((seed) => (
              <li key={seed.id}>
                <Link href={`/pastor/seed/${seed.id}`} className="font-semibold">
                  {seed.name}
                </Link>
                <span> · {t(seed.closed === "partial" ? "pastor.closed.partial" : seed.closed === "failed" ? "pastor.closed.failed" : "pastor.closed.abandoned")} · {seed.story}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </main>
  );
}
