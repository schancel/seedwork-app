"use client";

import { Logo } from "./Logo";
import { Contribution } from "./Progress";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

export function PastorFrame({ children }: { children: (churchId: string) => ReactNode }) {
  const [id, setId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setId(localStorage.getItem("seedwork.church"));
    setReady(true);
  }, []);

  if (!ready) return <main className="min-h-dvh bg-sand" />;
  if (!id) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-sand px-6 text-center">
        <Logo size={56} />
        <h1 className="mt-8 max-w-xl font-sans text-5xl font-semibold tracking-tight text-ink">Open the Hills demo.</h1>
        <p className="mt-4 max-w-md text-xl text-ink/80">Pastor Tendai, one congregation, Harare.</p>
        <button
          type="button"
          className="mt-10 min-h-16 w-full max-w-sm rounded-full bg-leaf text-lg font-semibold text-white"
          onClick={() => {
            localStorage.setItem("seedwork.church", "hills");
            setId("hills");
          }}
        >
          Try the demo
        </button>
      </main>
    );
  }

  return (
    <div className="min-h-dvh bg-sand text-ink">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-8 py-5">
        <Link href="/pastor" className="flex items-center gap-3">
          <Logo size={36} />
          <span className="text-sm font-semibold">Hills Community Church</span>
        </Link>
        <Strip churchId={id} />
        <Link href="/pastor/settings" className="text-sm font-semibold text-leaf">
          Settings
        </Link>
      </header>
      <div key={id}>{children(id)}</div>
    </div>
  );
}

function Strip({ churchId }: { churchId: string }) {
  const { church } = useChurch(churchId);
  if (!church) return null;
  return <Contribution church={church} />;
}
