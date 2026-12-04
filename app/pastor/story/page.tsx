"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { firstSeed, stewardName, winsByYear } from "@/lib/domain";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";

function when(at: number): string {
  return new Date(at).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

export default function StoryPage() {
  return <PastorFrame>{(id) => <Story id={id} />}</PastorFrame>;
}

function Story({ id }: { id: string }) {
  const { church, ready } = useChurch(id);
  if (!ready || !church) return <main className="min-h-[40vh]" />;
  const first = firstSeed(church);
  const years = winsByYear(church);
  const handover = church.handover;
  return (
    <main className="mx-auto flex min-h-[78vh] max-w-3xl flex-col justify-center px-5 py-10 md:px-8">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-leaf">Year in review</p>
      <h1 className="mt-4 text-5xl font-semibold tracking-tight">The story so far</h1>
      <p className="mt-4 max-w-xl text-xl text-ink/80">Since January 2024, this church has turned neighbours&apos; words into tended seeds.</p>
      {first ? (
        <Link href={`/pastor/seed/${first.id}`} className="mt-8 inline-flex min-h-16 items-center self-start rounded-full bg-leaf px-8 text-lg font-semibold text-white">
          Open the first seed
        </Link>
      ) : null}

      {first ? (
        <section className="mt-10">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">First seed</h2>
          <p className="mt-2 text-2xl font-semibold">{first.name}</p>
          <p className="mt-1 text-ink/70">Planted {when(first.createdAt)}.</p>
        </section>
      ) : null}

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">Wins by year</h2>
        <div className="mt-3 flex gap-8">
          {years.map((year) => (
            <p key={year.year}>
              <span className="block text-3xl font-semibold text-leaf">{year.count}</span>
              <span className="text-sm text-ink/60">{year.year}</span>
            </p>
          ))}
        </div>
      </section>

      {handover ? (
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">The key</h2>
          <p className="mt-2 text-xl">
            In {when(handover.at)}, {stewardName(handover.from)} handed the church key to {stewardName(handover.to)}.
          </p>
          <p className="mt-1 text-ink/70">{handover.note}</p>
        </section>
      ) : null}

      <p className="mt-6 text-xs text-ink/40">Simulated demo history, January 2024 to December 2026.</p>
    </main>
  );
}
