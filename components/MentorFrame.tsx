"use client";

import { Logo } from "./Logo";
import type { MentorTotals } from "@/lib/mentor";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { DemoCodes } from "./DemoCodes";

export type MentorOverview = {
  mentor: { id: string; name: string };
  churches: (MentorTotals & { shareDetail: boolean })[];
  questions: { id: string; churchName: string; seed: string; body: string; status: "open" | "answered"; createdAt: number }[];
};

/** Mentor pages. Without a mentor session, only the sign-in form shows. */
export function MentorFrame({ children }: { children: (overview: MentorOverview, reload: () => Promise<void>) => ReactNode }) {
  const [overview, setOverview] = useState<MentorOverview | null>(null);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    try {
      const response = await fetch("/api/mentor", { cache: "no-store" });
      const data = response.ok ? ((await response.json()) as Partial<MentorOverview>) : null;
      setOverview(data?.mentor ? (data as MentorOverview) : null);
    } catch {
      setOverview(null);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (!ready) return <main className="min-h-dvh bg-sand" />;
  if (!overview) return <MentorSignIn onSignedIn={() => void reload()} />;

  async function signOut() {
    await fetch("/api/mentor/logout", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => null);
    setOverview(null);
  }

  return (
    <div className="min-h-dvh bg-sand text-ink">
      <header className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 md:px-8">
        <Link href="/mentor" className="flex min-h-11 items-center gap-3">
          <Logo size={36} />
          <span className="text-sm font-semibold">Mentor · {overview.mentor.name}</span>
        </Link>
        <nav className="-mx-1 -my-2 flex flex-wrap gap-x-2 text-sm font-semibold text-leaf [&>*]:inline-flex [&>*]:min-h-11 [&>*]:min-w-11 [&>*]:items-center [&>*]:justify-center [&>*]:px-1">
          <Link href="/mentor">Churches</Link>
          <Link href="/mentor/lessons">Kept</Link>
          <button type="button" className="font-semibold" onClick={() => void signOut()}>
            Sign out
          </button>
        </nav>
      </header>
      {children(overview, reload)}
    </div>
  );
}

export function MentorSignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [id, setId] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/mentor/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mentorId: id.trim().toLowerCase(), passphrase }),
      });
      if (!response.ok) {
        setError(response.status === 429 ? "Too many tries. Wait a minute." : "That mentor name or passphrase is not right.");
        return;
      }
      onSignedIn();
    } catch {
      setError("Could not reach Seedwork. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-sand px-6 text-center">
      <Logo size={56} />
      <h1 className="mt-8 max-w-xl font-sans text-5xl font-semibold tracking-tight text-ink">Mentor sign in.</h1>
      <form className="mt-10 flex w-full max-w-sm flex-col gap-4 text-left" onSubmit={submit}>
        <label className="block text-sm font-semibold">
          Mentor name
          <input className="mt-2 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base" autoCapitalize="none" autoComplete="username" value={id} onChange={(event) => setId(event.target.value)} />
        </label>
        <label className="block text-sm font-semibold">
          Passphrase
          <input
            className="mt-2 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base"
            type="password"
            autoComplete="current-password"
            value={passphrase}
            onChange={(event) => setPassphrase(event.target.value)}
          />
        </label>
        {error ? (
          <p className="text-base text-ink/80" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" disabled={busy || !id.trim() || !passphrase} className="mt-2 min-h-16 w-full rounded-full bg-leaf text-lg font-semibold text-white disabled:opacity-60">
          {busy ? "Signing in" : "Sign in"}
        </button>
      </form>
      <DemoCodes
        role="mentor"
        onUse={(name, pass) => {
          setId(name);
          setPassphrase(pass);
        }}
      />
    </main>
  );
}

export function shortDate(at: number): string {
  return at ? new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "None yet";
}
