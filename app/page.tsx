"use client";

import { Logo } from "@/components/Logo";
import { Button, Shell } from "@/components/ui";
import { enterDemo } from "@/lib/store";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function HomePage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <Shell>
      <div className="flex min-h-[calc(100dvh-5rem)] flex-col pt-6">
        <Logo size={56} />
        <h1 className="mt-8 font-serif text-4xl leading-tight">Converting moral authority into people power.</h1>
        <p className="mt-4 text-lg leading-snug">The story of your community will be told one day, whether you&apos;re there or not.</p>
        <div className="mt-auto grid gap-3 pt-10">
          <Button
            className="w-full"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void enterDemo().then(() => router.push("/pastor/map"));
            }}
          >
            {busy ? "Opening…" : "Try the demo"}
          </Button>
          <Link href="/start" className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-line bg-paper px-4 text-base font-semibold">
            Start my church
          </Link>
          <Link href="/restore" className="py-2 text-center text-sm font-semibold text-moss">
            I have a backup phrase
          </Link>
        </div>
      </div>
    </Shell>
  );
}
