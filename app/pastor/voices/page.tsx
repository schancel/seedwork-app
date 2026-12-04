"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { groupedQuotes, meterLabel, monthlySeries, placeLabel, prettyWhen, readiness, recordStart, spoken, voiceCount } from "@/lib/domain";
import { Spark } from "@/components/Progress";
import { osmLink } from "@/lib/area";
import { topicScore } from "@/lib/topics";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useState } from "react";

export default function VoicesPage() {
  return <PastorFrame>{(id) => <Voices id={id} />}</PastorFrame>;
}

function Voices({ id }: { id: string }) {
  const { church, ready } = useChurch(id);
  const [open, setOpen] = useState<string | null>(null);
  if (!ready || !church) return <main className="min-h-[60vh]" />;
  const start = recordStart(church);
  const now = Date.now();
  const monthName = (at: number) => new Date(at).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const sparkLabel = `Voices each month, ${monthName(start)} to ${monthName(now)}`;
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
        Back
      </Link>
      <h1 className="mt-4 text-5xl font-semibold tracking-tight">Listening</h1>
      <p className="mt-3 text-xl text-ink/80">A topic becomes a seed only when you plant it.</p>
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
                  {topic.title}
                  <span className="ml-2 whitespace-nowrap text-base font-medium text-ink/60">{count} voices</span>
                </h2>
                <span className="flex items-center gap-3 font-semibold text-leaf">
                  <Spark values={series} label={sparkLabel} />
                  {plantedSeed ? "Planted" : meterLabel(meter)}
                </span>
              </div>
              <ul className="mt-4 space-y-2 text-lg leading-snug">
                {quotes.map(({ voice, extra }) => (
                  <li key={voice.id} className="border-l-2 border-sage pl-3">
                    {spoken(voice.text)}
                    {extra > 0 ? <span className="mt-1 block text-sm text-ink/60">+{extra} said the same</span> : null}
                    {voice.where ? <span className="mt-1 block text-sm text-ink/60">{placeLabel(voice.where)}{prettyWhen(voice.when) ? ` · ${prettyWhen(voice.when)}` : ""}</span> : null}
                    {voice.area ? <RoughArea area={voice.area} /> : null}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex items-center gap-4">
                <button type="button" className="tap text-sm font-semibold text-leaf" onClick={() => setOpen(open === topic.id ? null : topic.id)}>
                  {open === topic.id ? "Fewer" : "More quotes"}
                </button>
                {meter.ready && !plantedSeed ? (
                  <Link href={`/pastor/plant?topic=${topic.id}`} className="inline-flex min-h-12 items-center rounded-full bg-leaf px-5 font-semibold text-white">
                    Plant
                  </Link>
                ) : plantedSeed ? (
                  <Link href={`/pastor/seed/${plantedSeed.id}`} className="tap text-sm font-semibold text-leaf">
                    Open seed →
                  </Link>
                ) : (
                  <Link href={`/pastor/plant?topic=${topic.id}`} className="tap text-sm font-semibold text-leaf">
                    Plant early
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
  const link = osmLink(area);
  if (!link) return null;
  return (
    <span className="mt-1 block text-sm text-ink/60">
      Rough area:{" "}
      <a href={link} target="_blank" rel="noopener noreferrer" className="font-semibold text-leaf">
        {area}
      </a>
    </span>
  );
}
