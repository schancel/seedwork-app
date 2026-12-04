"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { outcomeCopy } from "@/lib/domain";
import { pastorNext } from "@/lib/guidance";
import { churchWork, doneCount, focusMilestone, jumpTask, taskProgress } from "@/lib/milestones";
import { WorkStrip } from "@/components/WorkStrip";
import { topicById } from "@/lib/topics";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";

const WEEK_END = Date.UTC(2026, 11, 3, 23, 59, 59);
const WEEK_START = Date.UTC(2026, 10, 26);

export default function PastorHome() {
  return <PastorFrame>{(id) => <Home id={id} />}</PastorFrame>;
}

function Home({ id }: { id: string }) {
  const { church, ready } = useChurch(id);
  if (!ready || !church) return <main className="min-h-[70vh]" />;
  const step = pastorNext(church);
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
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-leaf">This week at Hills</p>
      <article className="mt-6 w-full rounded-3xl bg-white px-6 py-8 shadow-card">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-leaf">Your next step</p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight text-ink md:text-5xl">{step.title}</h1>
        <p className="mt-4 text-xl text-ink/80">{step.sentence}</p>
        <Link href={step.href} className="mt-8 inline-flex min-h-16 min-w-64 items-center justify-center rounded-full bg-leaf px-10 text-lg font-semibold text-white">
          Take this step
        </Link>
      </article>
      <div className="mt-4">
        <WorkStrip {...churchWork(church)} prominent />
      </div>
      {loudest ? (
        <Link href="/pastor/voices" className="mt-4 w-full rounded-3xl bg-white px-6 py-5 text-left shadow-card">
          <span className="block text-lg font-semibold">{loudest[1]} new voices on {topicById(loudest[0]).title.toLowerCase()}</span>
        </Link>
      ) : null}
      <section className="mt-4 w-full rounded-3xl bg-white px-6 py-5 text-left shadow-card">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">Milestones this week</h2>
        <ul className="mt-2 space-y-2">
          {church.seeds.flatMap((seed) =>
            (seed.milestones ?? [])
              .filter((milestone) => milestone.status === "done" && typeof milestone.at === "number" && milestone.at >= WEEK_START && milestone.at <= WEEK_END)
              .map((milestone) => (
                <li key={milestone.id}>
                  <Link href={`/pastor/seed/${seed.id}`} className="font-semibold">
                    {seed.name}: {milestone.title}
                  </Link>
                </li>
              )),
          )}
        </ul>
      </section>
      <section className="mt-3 w-full rounded-3xl bg-white px-6 py-5 text-left shadow-card">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">Across the garden</h2>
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
                      {focus ? `${focus.status === "proposed" ? "Approve" : "Now"}: ${focus.title}` : `${doneCount(seed)} milestones done`}
                      {task ? ` · ${task.title} · ${taskProgress(task)}` : ""}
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
            {celebrated.entry.kind === "harvest" ? `Harvested ${celebrated.seed.name}` : `${outcomeCopy(celebrated.entry.outcome || "worked").sentence} ${celebrated.seed.name}`}
          </span>
        </Link>
      ) : null}
    </main>
  );
}
