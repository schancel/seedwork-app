"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { groupedQuotes, meterLabel, monthlySeries, placeLabel, prettyWhen, readiness, recordStart, spoken, voiceCount } from "@/lib/domain";
import { Spark } from "@/components/Progress";
import { osmLink } from "@/lib/area";
import { topicScore } from "@/lib/topics";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { topicTitle } from "@/lib/format";

export default function VoicesPage() {
  return <PastorFrame>{(id) => <Voices id={id} />}</PastorFrame>;
}

function Voices({ id }: { id: string }) {
  const { church, ready } = useChurch(id);
  const [open, setOpen] = useState<string | null>(null);
  const { t, date, locale } = useI18n();
  if (!ready || !church) return <main className="min-h-[60vh]" />;
  const start = recordStart(church);
  const now = Date.now();
  const monthName = (at: number) => date(at, "monthYearLong");
  const sparkLabel = t("pastor.voices.spark", { from: monthName(start), to: monthName(now) });
  const topics = [...church.topics].sort((a, b) => {
    const rank = (topic: (typeof church.topics)[number]) => {
      const planted = church.seeds.some((seed) => seed.topicId === topic.id && seed.stage !== "harvest" && !seed.closed);
      return readiness(church, topic.id).ready && !planted ? 0 : 1;
    };
    return rank(a) - rank(b) || voiceCount(church, b.id) - voiceCount(church, a.id);
  });
  return (
    <main className="mx-auto max-w-[45rem] px-5 pb-16 md:px-8">
      <Link href="/pastor" className="tap text-sm font-semibold text-leaf">
        {t("common.back")}
      </Link>
      <h1 className="mt-4 break-words text-5xl font-semibold tracking-tight">{t("pastor.nav.listening")}</h1>
      <p className="mt-3 text-xl text-ink/80">{t("pastor.voices.line")}</p>
      <div className="mt-10 grid gap-4">
        {topics.map((topic) => {
          const count = voiceCount(church, topic.id);
          if (!count) return null;
          const meter = readiness(church, topic.id);
          const plantedSeed = church.seeds.find((seed) => seed.topicId === topic.id && seed.stage !== "harvest" && !seed.closed);
          const quotes = groupedQuotes(
            church.voices
              .filter((voice) => voice.topicId === topic.id)
              .sort((a, b) => topicScore(topic.id, spoken(b.text)) - topicScore(topic.id, spoken(a.text)) || b.createdAt - a.createdAt),
            open === topic.id ? 6 : 2,
          );
          const series = monthlySeries(church.voices, topic.id, start, now);
          return (
            <article key={topic.id} className="rise rounded-3xl bg-white p-6 shadow-card">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="text-2xl font-semibold">
                  {topicTitle(topic, t)}
                  <span className="ml-2 inline-block text-base font-medium text-ink/60">{t("pastor.voices.count", { count })}</span>
                </h2>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold text-leaf">
                  <Spark values={series} label={sparkLabel} />
                  {plantedSeed ? t("pastor.voices.planted") : meterLabel(meter, t)}
                </span>
              </div>
              <ul className="mt-4 space-y-2 text-lg leading-snug">
                {quotes.map(({ voice, extra }) => (
                  <li key={voice.id} className="border-l-2 border-sage pl-3">
                    {spoken(voice.text)}
                    {extra > 0 ? <span className="mt-1 block text-sm text-ink/60">{t("story.sameExtra", { count: extra })}</span> : null}
                    {voice.where ? <span className="mt-1 block text-sm text-ink/60">{placeLabel(voice.where)}{prettyWhen(voice.when, locale) ? ` · ${prettyWhen(voice.when, locale)}` : ""}</span> : null}
                    {voice.area ? <RoughArea area={voice.area} /> : null}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                <button type="button" className="tap text-sm font-semibold text-leaf" onClick={() => setOpen(open === topic.id ? null : topic.id)}>
                  {open === topic.id ? t("pastor.voices.fewer") : t("pastor.voices.more")}
                </button>
                {meter.ready && !plantedSeed ? (
                  <Link href={`/pastor/plant?topic=${topic.id}`} className="inline-flex min-h-12 items-center rounded-full bg-leaf px-5 font-semibold text-white">
                    {t("pastor.voices.plant")}
                  </Link>
                ) : plantedSeed ? (
                  <Link href={`/pastor/seed/${plantedSeed.id}`} className="tap text-sm font-semibold text-leaf">
                    {t("pastor.voices.openSeed")}
                  </Link>
                ) : (
                  <Link href={`/pastor/plant?topic=${topic.id}`} className="tap text-sm font-semibold text-leaf">
                    {t("pastor.voices.plantEarly")}
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}

function RoughArea({ area }: { area: string }) {
  const { t } = useI18n();
  const link = osmLink(area);
  if (!link) return null;
  return (
    <span className="mt-1 block text-sm text-ink/60">
      {t("pastor.voices.roughArea")}{" "}
      <a href={link} target="_blank" rel="noopener noreferrer" className="font-semibold text-leaf">
        {area}
      </a>
    </span>
  );
}
