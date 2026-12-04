import { growingSeeds, harvestedSeeds, milestonesReached, readiness, spoken, voiceCount, type Church } from "@/lib/domain";
import { doneCount } from "@/lib/milestones";
import Link from "next/link";

function Flow() {
  return (
    <svg className="mx-auto h-6 w-6 shrink-0 rotate-90 text-leaf/40 lg:rotate-0" viewBox="0 0 24 24" aria-hidden>
      <path d="M4 12h14M14 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BrainLoop({ church, churchId }: { church: Church; churchId: string }) {
  const topics = church.topics
    .map((topic) => {
      const count = voiceCount(church, topic.id);
      const weeks = readiness(church, topic.id).weeks;
      return { ...topic, count, weeks };
    })
    .filter((topic) => topic.count > 0)
    .sort((a, b) => b.count - a.count);
  const max = Math.max(1, ...topics.map((topic) => topic.count));
  const seeds = growingSeeds(church);
  const wins = harvestedSeeds(church).length;
  const quotes = church.voices.slice(0, 3).map((voice) => spoken(voice.text));
  const reached = milestonesReached(church);

  return (
    <section className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-12" aria-label="Community brain">
      <h1 className="text-sm font-semibold uppercase tracking-[0.18em] text-leaf">The brain</h1>
      <div className="mt-8 flex flex-col items-stretch gap-3 lg:flex-row lg:items-center lg:gap-2">
        <article className="w-full rounded-3xl bg-white p-5 shadow-card lg:w-52 lg:shrink-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-leaf">Voices</p>
          <p className="mt-1 text-5xl font-semibold tracking-tight">{church.voices.length}</p>
          <ul className="mt-4 space-y-2">
            {quotes.map((quote, index) => (
              <li key={index} className="line-clamp-2 text-sm text-ink/70">
                {quote}
              </li>
            ))}
          </ul>
        </article>
        <Flow />
        <article className="min-w-0 flex-1">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-leaf lg:text-left">Topics</p>
          <div className="mt-3 flex flex-wrap items-end justify-center gap-x-3 gap-y-4 lg:justify-start">
            {topics.map((topic) => {
              const size = 52 + Math.round((topic.count / max) * 76);
              const ring = 2 + Math.min(6, Math.round(topic.weeks / 6));
              return (
                <div key={topic.id} className="flex w-24 flex-col items-center" title={`${topic.count} voices, ${topic.weeks} weeks`}>
                  <span
                    className="grid place-items-center rounded-full bg-sage font-semibold text-ink"
                    style={{ width: size, height: size, boxShadow: `inset 0 0 0 ${ring}px rgba(20,108,56,0.28)` }}
                  >
                    {topic.count}
                  </span>
                  <span className="mt-1 text-center text-xs font-semibold leading-tight">{topic.title}</span>
                </div>
              );
            })}
          </div>
        </article>
        <Flow />
        <article className="w-full lg:w-72 lg:shrink-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-leaf">Seeds</p>
          <ul className="mt-3 space-y-2">
            {seeds.map((seed) => {
              const total = Math.max(1, seed.milestones?.length ?? 1);
              const done = doneCount(seed);
              const goal = seed.goal?.line || seed.winLine;
              return (
                <li key={seed.id} className="rounded-2xl bg-white px-3 py-2 shadow-card">
                  <p className="truncate text-sm font-semibold">{seed.name}</p>
                  <p className="truncate text-xs text-ink/60">{goal}</p>
                  <div className="mt-2 h-1.5 rounded-full bg-line">
                    <div className="h-1.5 rounded-full bg-leaf" style={{ width: `${Math.min(100, Math.round((done / total) * 100))}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-ink/50">{wins} harvested</p>
        </article>
        <Flow />
        <article className="w-full rounded-3xl bg-white p-5 shadow-card lg:w-52 lg:shrink-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-leaf">Milestones</p>
          <p className="mt-1 text-5xl font-semibold tracking-tight">{reached}</p>
          <p className="mt-4 text-sm text-ink/70">Back to the church.</p>
          <div className="mt-3 flex flex-col gap-2 text-sm font-semibold text-leaf">
            <Link href="/pastor">Pastor</Link>
            <Link href={`/c/${churchId}`}>Congregation</Link>
          </div>
        </article>
      </div>
    </section>
  );
}
