"use client";

import { Loading } from "@/components/Loading";
import { PastorFrame } from "@/components/PastorFrame";
import { Scripture } from "@/components/Scripture";
import { outcomeCopy } from "@/lib/domain";
import { pastorNext } from "@/lib/guidance";
import { churchWork, doneCount, focusMilestone, jumpTask, taskProgress } from "@/lib/milestones";
import { WorkStrip } from "@/components/WorkStrip";
import { topicById } from "@/lib/topics";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { T } from "@/lib/i18n";
import { topicTitle } from "@/lib/format";
import { milestoneLabel } from "@/lib/seed-facts";
import type { Church } from "@/lib/domain";

/** The next-step card in the reader's language. pastorNext picks the step; its href says which one. */
function nextCard(church: Church, t: T): { title: string; sentence: string; href: string } {
  const step = pastorNext(church);
  const seedId = /^\/pastor\/seed\/([^/?]+)/.exec(step.href)?.[1];
  const seed = seedId ? church.seeds.find((item) => item.id === seedId) : undefined;
  if (step.href === "/pastor/share") return { ...step, title: t("pastor.next.share.title"), sentence: t("pastor.next.share.sentence") };
  if (step.href.startsWith("/pastor/plant")) {
    const topicId = new URLSearchParams(step.href.split("?")[1] ?? "").get("topic") ?? "";
    const topic = church.topics.find((item) => item.id === topicId);
    const count = church.voices.filter((voice) => voice.topicId === topicId).length;
    return { ...step, title: t("pastor.next.plant.title", { topic: topic ? topicTitle(topic, t) : topicId }), sentence: t("pastor.next.plant.sentence", { count }) };
  }
  if (step.href === "/pastor/seeds") return { ...step, title: t("pastor.next.wins.title"), sentence: t("pastor.next.wins.sentence") };
  if (seed && step.href.endsWith("/happened")) {
    const current = focusMilestone(seed);
    return { ...step, title: t("pastor.next.happened.title"), sentence: t("pastor.next.happened.with", { seed: seed.name, milestone: milestoneLabel(current?.title ?? "", t.locale) }) };
  }
  if (seed && focusMilestone(seed)?.status === "proposed") return { ...step, title: t("pastor.next.approve.title", { seed: seed.name }), sentence: t("pastor.next.approve.sentence", { milestone: milestoneLabel(focusMilestone(seed)!.title, t.locale) }) };
  if (seed) return { ...step, title: t("pastor.next.firstStep.title", { seed: seed.name }), sentence: t("pastor.next.firstStep.sentence") };
  return step;
}

const WEEK_END = Date.UTC(2026, 11, 3, 23, 59, 59);
const WEEK_START = Date.UTC(2026, 10, 26);

export default function PastorHome() {
  return <PastorFrame>{(id) => <Home id={id} />}</PastorFrame>;
}

type Answer = { id: string; seedId: string; seed: string; mentorName: string; answeredAt: number | null };

function useAnswers(): Answer[] {
  const [answers, setAnswers] = useState<Answer[]>([]);
  useEffect(() => {
    void fetch("/api/steward/questions?recent=1", { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<{ answers?: Answer[] }>) : { answers: [] }))
      .then((data) => setAnswers(data.answers ?? []))
      .catch(() => setAnswers([]));
  }, []);
  return answers;
}

function Home({ id }: { id: string }) {
  const { church, ready } = useChurch(id);
  const answers = useAnswers();
  const { t } = useI18n();
  if (!ready || !church) return <Loading />;
  const step = nextCard(church, t);
  const week = new Map<string, number>();
  for (const voice of church.voices) {
    if (voice.createdAt < WEEK_START || voice.createdAt > WEEK_END) continue;
    week.set(voice.topicId, (week.get(voice.topicId) ?? 0) + 1);
  }
  const loudest = [...week.entries()].sort((a, b) => b[1] - a[1])[0];
  const celebrated = church.seeds
    .flatMap((seed) => seed.history.map((entry) => ({ seed, entry })))
    .filter(({ entry }) => entry.at <= WEEK_END && (entry.outcome === "worked" || entry.kind === "harvest"))
    .sort((a, b) => b.entry.at - a.entry.at)[0];
  return (
    <main className="mx-auto flex min-h-[78vh] max-w-[45rem] flex-col items-center px-6 py-10 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-leaf">{t("pastor.home.thisWeek")}</p>
      <article className="mt-6 w-full rounded-3xl bg-white px-6 py-8 shadow-card">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-leaf">{t("pastor.home.nextStep")}</p>
        <h1 className="mt-3 break-words text-4xl font-semibold leading-tight tracking-tight text-ink md:text-5xl">{step.title}</h1>
        <p className="mt-4 text-xl text-ink/80">{step.sentence}</p>
        <Link href={step.href} className="mt-8 inline-flex min-h-16 min-w-64 max-w-full items-center justify-center rounded-full bg-leaf px-10 text-lg font-semibold text-white">
          {t("pastor.home.takeStep")}
        </Link>
      </article>
      {answers.length ? (
        <section className="mt-4 w-full rounded-3xl bg-white px-6 py-5 text-left shadow-card">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">{t("pastor.home.mentorAnswered")}</h2>
          <ul className="mt-2 space-y-2">
            {answers.map((answer) => (
              <li key={answer.id}>
                <Link href={`/pastor/seed/${answer.seedId}#ask-mentor`} className="font-semibold">
                  {t("pastor.home.answerLine", { mentor: answer.mentorName || t("pastor.ask.formerMentor"), seed: answer.seed })}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <div className="mt-4">
        <WorkStrip {...churchWork(church)} prominent />
      </div>
      {loudest ? (
        <Link href="/pastor/voices" className="mt-4 w-full rounded-3xl bg-white px-6 py-5 text-left shadow-card">
          <span className="block text-lg font-semibold">{t("pastor.home.newVoices", { count: loudest[1], topic: topicTitle(topicById(loudest[0]), t).toLowerCase() })}</span>
        </Link>
      ) : null}
      <section className="mt-4 w-full rounded-3xl bg-white px-6 py-5 text-left shadow-card">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">{t("pastor.home.milestonesWeek")}</h2>
        <ul className="mt-2 space-y-2">
          {church.seeds.flatMap((seed) =>
            (seed.milestones ?? [])
              .filter((milestone) => milestone.status === "done" && typeof milestone.at === "number" && milestone.at >= WEEK_START && milestone.at <= WEEK_END)
              .map((milestone) => (
                <li key={milestone.id}>
                  <Link href={`/pastor/seed/${seed.id}`} className="font-semibold">
                    {seed.name}: {milestoneLabel(milestone.title, t.locale)}
                  </Link>
                </li>
              )),
          )}
        </ul>
      </section>
      <section className="mt-3 w-full rounded-3xl bg-white px-6 py-5 text-left shadow-card">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">{t("pastor.home.across")}</h2>
        <ul className="mt-2 space-y-2">
          {church.seeds
            .filter((seed) => seed.stage !== "harvest" && !seed.closed)
            .slice(0, 4)
            .map((seed) => {
              const focus = focusMilestone(seed);
              const task = jumpTask(seed);
              return (
                <li key={seed.id}>
                  <Link href={`/pastor/seed/${seed.id}`}>
                    <span className="block font-semibold">{seed.name}</span>
                    <span className="block text-sm text-ink/70">
                      {focus ? t(focus.status === "proposed" ? "pastor.home.approve" : "pastor.home.now", { title: milestoneLabel(focus.title, t.locale) }) : t("pastor.home.milestonesDone", { count: doneCount(seed) })}
                      {task ? ` · ${milestoneLabel(task.title, t.locale)} · ${taskProgress(task, t)}` : ""}
                    </span>
                  </Link>
                </li>
              );
            })}
        </ul>
      </section>
      {celebrated ? (
        <Link href={`/pastor/seed/${celebrated.seed.id}`} className="mt-3 w-full rounded-3xl bg-white px-6 py-5 text-left shadow-card">
          <span className="block text-lg font-semibold">
            {celebrated.entry.kind === "harvest" ? t("pastor.home.harvested", { seed: celebrated.seed.name }) : `${outcomeCopy(celebrated.entry.outcome || "worked", t).sentence} ${celebrated.seed.name}`}
          </span>
        </Link>
      ) : null}
      <Scripture id="body" />
    </main>
  );
}
