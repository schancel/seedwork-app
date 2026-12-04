"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { voiceCount } from "@/lib/domain";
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
  const topics = [...church.topics].sort((a, b) => voiceCount(church, b.id) - voiceCount(church, a.id));
  return (
    <main className="mx-auto max-w-5xl px-8 pb-16">
      <div className="flex items-end justify-between gap-6">
        <div>
          <h1 className="text-5xl font-semibold tracking-tight">Voices</h1>
          <p className="mt-3 text-xl text-ink/80">{church.voices.length} people have spoken.</p>
        </div>
        <Link href="/pastor/plant" className="inline-flex min-h-14 items-center rounded-full bg-leaf px-6 font-semibold text-white">
          Plant a seed
        </Link>
      </div>
      <div className="mt-10 grid gap-4">
        {topics.map((topic) => {
          const quotes = church.voices.filter((voice) => voice.topicId === topic.id).slice(0, open === topic.id ? 6 : 2);
          const count = voiceCount(church, topic.id);
          if (!count) return null;
          return (
            <article key={topic.id} className="rise rounded-3xl bg-white p-6 shadow-card">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-2xl font-semibold">{topic.title}</h2>
                <span className="text-lg font-semibold text-leaf">{count}</span>
              </div>
              <ul className="mt-4 space-y-2 text-lg leading-snug">
                {quotes.map((voice) => (
                  <li key={voice.id} className="border-l-2 border-sage pl-3">
                    {voice.text}
                  </li>
                ))}
              </ul>
              <button type="button" className="mt-3 text-sm font-semibold text-leaf" onClick={() => setOpen(open === topic.id ? null : topic.id)}>
                {open === topic.id ? "Fewer" : "More quotes"}
              </button>
            </article>
          );
        })}
      </div>
    </main>
  );
}
