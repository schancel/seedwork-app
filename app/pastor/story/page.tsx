"use client";

import { Loading } from "@/components/Loading";
import { PastorFrame } from "@/components/PastorFrame";
import { firstSeed, winsByYear } from "@/lib/domain";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useI18n } from "@/lib/i18n/client";

/** The simulated window the demo shows (lib/import-history.ts). */
const DEMO_FROM = Date.UTC(2025, 11, 1);
const DEMO_TO = Date.UTC(2026, 11, 3, 12);

export default function StoryPage() {
  return <PastorFrame>{(id) => <Story id={id} />}</PastorFrame>;
}

function Story({ id }: { id: string }) {
  const { church, ready } = useChurch(id);
  const { t, date } = useI18n();
  if (!ready || !church) return <Loading />;
  const first = firstSeed(church);
  const years = winsByYear(church);
  return (
    <main className="mx-auto flex min-h-[78vh] max-w-3xl flex-col justify-center px-5 py-10 md:px-8">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-leaf">{t("pastor.story.kicker")}</p>
      <h1 className="mt-4 break-words text-5xl font-semibold tracking-tight">{t("pastor.story.title")}</h1>
      <p className="mt-4 max-w-xl text-xl text-ink/80">{t("pastor.story.since", { date: date(DEMO_FROM, "monthYearLong", "UTC") })}</p>
      {first ? (
        <Link href={`/pastor/seed/${first.id}`} className="mt-8 inline-flex min-h-16 items-center self-start rounded-full bg-leaf px-8 text-lg font-semibold text-white">
          {t("pastor.story.openFirst")}
        </Link>
      ) : null}

      {first ? (
        <section className="mt-10">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">{t("pastor.story.firstSeed")}</h2>
          <p className="mt-2 text-2xl font-semibold">{first.name}</p>
          <p className="mt-1 text-ink/70">{t("pastor.story.plantedOn", { date: date(first.createdAt, "monthYearLong") })}</p>
        </section>
      ) : null}

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">{t("pastor.story.winsByYear")}</h2>
        <div className="mt-3 flex gap-8">
          {years.map((year) => (
            <p key={year.year}>
              <span className="block text-3xl font-semibold text-leaf">{year.count}</span>
              <span className="text-sm text-ink/60">{year.year}</span>
            </p>
          ))}
        </div>
      </section>

      <p className="mt-6 text-xs text-ink/40">
        {t("pastor.story.simulated", { from: date(DEMO_FROM, "monthYearLong", "UTC"), to: `${new Date(DEMO_TO).getUTCDate()} ${date(DEMO_TO, "monthYearLong", "UTC")}` })}
      </p>
    </main>
  );
}
