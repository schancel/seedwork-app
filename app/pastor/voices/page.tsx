"use client";

import { Loading } from "@/components/Loading";
import { PastorFrame } from "@/components/PastorFrame";
import { groupedQuotes, meterLabel, monthlySeries, placeLabel, prettyWhen, recordStart, spoken } from "@/lib/domain";
import { readiness, voiceCount, voicesByTopic } from "@/lib/seed-facts";
import { Spark } from "@/components/Progress";
import { topicScore } from "@/lib/topics";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { topicTitle } from "@/lib/format";
import { CauseCard, useCauseText, type CauseResponse } from "@/components/CauseCard";
import { ApiStatus, useApi } from "@/lib/client";
import { useArrivalFocus } from "@/lib/focus";
import { liveCauses, voiceSaid } from "@/lib/cause-core";
import { namesPlace } from "@/lib/voice-receipt";
import type { Church, Voice } from "@/lib/domain";

const RECENT_DAYS = 30;

export default function VoicesPage() {
  return <PastorFrame>{(id) => <Voices id={id} />}</PastorFrame>;
}

function Voices({ id }: { id: string }) {
  const { church, ready, setChurch } = useChurch(id);
  const [open, setOpen] = useState<string | null>(null);
  const [linking, setLinking] = useState<string | null>(null);
  const { t, date, locale } = useI18n();
  if (!ready || !church) return <Loading />;
  const start = recordStart(church);
  const now = Date.now();
  const monthName = (at: number) => date(at, "monthYearLong");
  const sparkLabel = t("pastor.voices.spark", { from: monthName(start), to: monthName(now) });
  /* What was raised most lately comes first: the last 30 days, then all time. */
  const since = now - RECENT_DAYS * 86400000;
  const recent = new Map(Object.entries(voicesByTopic(church.voices.filter((voice) => voice.createdAt >= since && voice.createdAt <= now))));
  /* Ready to plant comes first (the next action stays above the fold), then most raised in the last 30 days. */
  const actionable = (topicId: string) =>
    readiness(church, topicId).ready && !church.seeds.some((seed) => seed.topicId === topicId && seed.stage !== "harvest" && !seed.closed) ? 1 : 0;
  const topics = [...church.topics].sort(
    (a, b) => actionable(b.id) - actionable(a.id) || (recent.get(b.id) ?? 0) - (recent.get(a.id) ?? 0) || voiceCount(church, b.id) - voiceCount(church, a.id),
  );
  return (
    <main className="mx-auto max-w-[45rem] px-5 pb-16 md:px-8">
      <Link href="/pastor" className="tap text-sm font-semibold text-leaf">
        {t("common.back")}
      </Link>
      <h1 className="mt-3 break-words text-5xl font-semibold tracking-tight">{t("pastor.nav.listening")}</h1>
      <p className="mt-2 text-xl text-ink/80">{t("pastor.voices.line")}</p>
      <Link href="/pastor/plant?topic=other" className="tap mt-4 inline-block text-sm font-semibold text-leaf">
        {t("pastor.plant.other")}
      </Link>
      <CauseCard church={church} setChurch={setChurch} />
      <div className="mt-6 grid gap-4">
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
                  <span className="block text-base font-semibold text-leaf">{t("pastor.voices.recent", { count: recent.get(topic.id) ?? 0 })}</span>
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
                    {voice.area ? <span className="mt-1 block text-sm text-ink/60">{t("pastor.voices.areaShared")}</span> : null}
                    <QuoteCause church={church} voice={voice} open={linking === voice.id} setOpen={(value) => setLinking(value ? voice.id : null)} setChurch={setChurch} />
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


/**
 * Under a quote: the cause it may share, with "Take out"; or "Link to a cause", an inline list.
 * After either, a status line ("Taken out of …" with Undo) takes focus, so the change is announced
 * and the next control is not lost (round 3, M3).
 */
function QuoteCause({ church, voice, open, setOpen, setChurch }: { church: Church; voice: Voice; open: boolean; setOpen: (open: boolean) => void; setChurch: (church: Church) => void }) {
  const { t } = useI18n();
  const text = useCauseText();
  const [done, setDone] = useState<{ text: string; undo?: { op: "unlink" | "link"; causeId?: string } } | null>(null);
  const line = useArrivalFocus<HTMLSpanElement>(done);
  const api = useApi("pastor.causes.failed");
  const said = voiceSaid(voice);
  /* Causes at the place this neighbour named come first. */
  const causes = liveCauses(church).sort((a, b) => Number(namesPlace(said, b.place)) - Number(namesPlace(said, a.place)));
  const linked = voice.causeId ? causes.find((cause) => cause.id === voice.causeId) : undefined;
  async function act(op: "unlink" | "link", causeId?: string, undoing = false) {
    const before = linked;
    setDone(null);
    const result = await api.send<CauseResponse>("/api/cause", { churchId: church.id, op, voiceId: voice.id, causeId });
    if (result.ok && result.data?.church) setChurch(result.data.church);
    setOpen(false);
    if (!result.ok || !result.data?.church) return;
    const cause = op === "link" ? result.data.church.causes?.find((item) => item.id === causeId) : before;
    if (!cause) return;
    const name = text(cause).name;
    if (undoing) setDone({ text: t(op === "link" ? "pastor.causes.relinked" : "pastor.causes.takenOut", { name }) });
    else setDone(op === "unlink" ? { text: t("pastor.causes.takenOut", { name }), undo: { op: "link", causeId: cause.id } } : { text: t("pastor.causes.linked", { name }), undo: { op: "unlink" } });
  }
  const refusal = <ApiStatus api={api} inline className="mt-1 text-sm" />;
  const status = !done ? (
    refusal
  ) : (
    <span ref={line} tabIndex={-1} role="status" className="mt-1 block scroll-mt-24 rounded-xl bg-sage/40 px-2 py-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-leaf">
      <span className="break-words">{done.text}</span>
      {done.undo ? (
        <button type="button" className="tap ml-3 font-semibold text-leaf underline" onClick={() => void act(done.undo!.op, done.undo!.causeId, true)}>
          {t("pastor.causes.undo")}
        </button>
      ) : null}
    </span>
  );
  if (linked) {
    return (
      <>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-ink/70">
          <span className="break-words">{t(linked.status === "confirmed" ? "pastor.causes.linkedLikely" : "pastor.causes.linked", { name: text(linked).name })}</span>
          <button type="button" className="tap font-semibold text-leaf" onClick={() => void act("unlink")}>
            {t("pastor.causes.takeOut")}
          </button>
        </span>
        {status}
      </>
    );
  }
  if (!causes.length) return status;
  return (
    <span className="mt-1 block text-sm">
      {status}
      <button type="button" className="tap font-semibold text-leaf" aria-expanded={open} onClick={() => setOpen(!open)}>
        {t("pastor.causes.linkTo")}
      </button>
      {open ? (
        <span className="mt-1 flex flex-col items-start gap-1">
          {causes.slice(0, 12).map((cause) => (
            <button key={cause.id} type="button" className="tap break-words text-left font-semibold text-ink" onClick={() => void act("link", cause.id)}>
              {text(cause).name}
            </button>
          ))}
        </span>
      ) : null}
    </span>
  );
}
