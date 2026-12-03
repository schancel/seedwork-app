"use client";

import { Logo } from "@/components/Logo";
import { Button, Shell } from "@/components/ui";
import { enterDemo } from "@/lib/store";
import { STEPS } from "@/lib/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function HomePage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <Shell>
      <div className="pt-2">
        <Logo size={64} />
        <p className="mt-6 font-serif text-4xl leading-tight text-ink">Converting moral authority into people power.</p>
        <p className="mt-3 text-sm text-ink/70">Evan Mawarire, pastor and founder of #ThisFlag</p>
        <p className="mt-6 text-lg leading-relaxed">
          Seedwork walks with one pastor and one congregation. People name what is hurting. You see the pattern. You decide what to say and what to do.
        </p>
        <p className="mt-3 leading-relaxed text-ink/80">
          The companion offers facts and options. It never tells you the moral choice, and it never hands you a list of steps you must follow.
        </p>
      </div>

      <div className="mt-8 grid gap-3">
        <Button
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void enterDemo().then(() => router.push("/pastor"));
          }}
        >
          {busy ? "Preparing the demo…" : "Try the demo"}
        </Button>
        <Link href="/start" className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-line bg-paper px-4 py-3 text-center text-base font-semibold">
          Start my church
        </Link>
        <Link href="/restore" className="text-center text-sm font-semibold text-moss underline-offset-4 hover:underline">
          I already have a backup phrase
        </Link>
      </div>

      <ol className="mt-10 space-y-2">
        {STEPS.map((step, index) => (
          <li key={step} className="flex gap-3 rounded-2xl border border-line bg-paper/80 px-3 py-2">
            <span className="font-serif text-lg text-moss">{index + 1}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
      <blockquote className="mt-8 border-l-2 border-gold pl-4">
        <p className="font-serif text-2xl leading-snug">The story of your community will be told one day, whether you&apos;re there or not.</p>
        <footer className="mt-2 text-sm text-ink/70">Evan Mawarire</footer>
      </blockquote>
      <p className="mt-6 text-sm leading-relaxed text-ink/70">
        Community care for a clinic, a tap, a school, a road. One neighbourhood. No account for the people who write in.
      </p>
    </Shell>
  );
}
