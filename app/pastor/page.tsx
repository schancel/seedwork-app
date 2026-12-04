"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { pastorNext } from "@/lib/guidance";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";

export default function PastorHome() {
  return <PastorFrame>{(id) => <Home id={id} />}</PastorFrame>;
}

function Home({ id }: { id: string }) {
  const { church, ready } = useChurch(id);
  if (!ready || !church) return <main className="min-h-[70vh]" />;
  const step = pastorNext(church);
  return (
    <main className="mx-auto flex min-h-[78vh] max-w-3xl flex-col items-center justify-center px-6 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-leaf">Your next step</p>
      <h1 className="mt-4 max-w-2xl text-5xl font-semibold leading-tight tracking-tight text-ink md:text-6xl">{step.title}</h1>
      <p className="mt-5 max-w-xl text-xl text-ink/80">{step.sentence}</p>
      <Link href={step.href} className="mt-10 inline-flex min-h-16 min-w-64 items-center justify-center rounded-full bg-leaf px-10 text-lg font-semibold text-white shadow-card">
        Take this step
      </Link>
      <div className="mt-8 flex gap-8 text-sm font-semibold text-leaf">
        <Link href="/pastor/voices">See voices</Link>
        <Link href="/pastor/seeds">See seeds</Link>
      </div>
    </main>
  );
}
