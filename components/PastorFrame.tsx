"use client";

import { Logo } from "./Logo";
import { Contribution } from "./Progress";
import { clearSharedDocs, useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { DemoCodes } from "./DemoCodes";
import { useT } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n";

const NAV_ITEM =
  "text-sm font-semibold text-leaf [&>*]:inline-flex [&>*]:min-h-11 [&>*]:min-w-11 [&>*]:shrink-0 [&>*]:items-center [&>*]:justify-center [&>*]:px-1";

/** The pages behind More on a phone. Wide screens show them in the header. */
export const MORE_PAGES: { href: string; label: MessageKey; line: MessageKey }[] = [
  { href: "/pastor/map", label: "pastor.nav.map", line: "pastor.more.map" },
  { href: "/pastor/story", label: "pastor.nav.story", line: "pastor.more.story" },
  { href: "/pastor/brain", label: "pastor.nav.brain", line: "pastor.more.brain" },
  { href: "/pastor/settings", label: "pastor.nav.settings", line: "pastor.more.settings" },
];

/** The signed-in church for this tab, so moving between pastor pages does not wait for /api/auth/me again. */
let knownChurch: string | null = null;

export function PastorFrame({ children }: { children: (churchId: string) => ReactNode }) {
  const [id, setId] = useState<string | null>(knownChurch);
  const [ready, setReady] = useState(knownChurch !== null);
  const t = useT();

  useEffect(() => {
    let cancel = false;
    void fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<{ churchId: string | null }>) : { churchId: null }))
      .catch(() => ({ churchId: null }))
      .then((me) => {
        if (cancel) return;
        if (me.churchId !== knownChurch) clearSharedDocs();
        knownChurch = me.churchId;
        setId(me.churchId);
        setReady(true);
      });
    return () => {
      cancel = true;
    };
  }, []);

  if (!ready) return <main className="min-h-dvh bg-sand" />;
  if (!id)
    return (
      <SignIn
        onSignedIn={(churchId) => {
          knownChurch = churchId;
          setId(churchId);
        }}
      />
    );

  return (
    <div className="min-h-dvh bg-sand text-ink">
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 md:px-8">
        <Link href="/pastor" className="flex min-h-11 items-center gap-3">
          <Logo size={36} />
          <span className="text-sm font-semibold">Hills Community Church</span>
        </Link>
        {/* Wide screens: every page on one line beside the logo. */}
        <nav aria-label={t("pastor.nav.aria")} className={`-mx-1 -my-2 hidden flex-wrap gap-x-2 md:flex ${NAV_ITEM}`}>
          <Link href="/pastor/voices">{t("pastor.nav.listening")}</Link>
          <Link href="/pastor/seeds">{t("pastor.nav.garden")}</Link>
          <Link href="/pastor/map">{t("pastor.nav.map")}</Link>
          <Link href="/pastor/search">{t("pastor.nav.search")}</Link>
          <Link href="/pastor/story">{t("pastor.nav.story")}</Link>
          <Link href="/pastor/brain">{t("pastor.nav.brain")}</Link>
          <Link href="/pastor/settings">{t("pastor.nav.settings")}</Link>
        </nav>
        <div className="w-full">
          <Strip churchId={id} />
        </div>
        {/* Phones: the pages used every week, and More for the rest. Nothing hides off the edge. */}
        <nav aria-label={t("pastor.nav.aria")} className={`-mx-1 -my-2 flex w-full flex-wrap gap-x-3 md:hidden ${NAV_ITEM}`}>
          <Link href="/pastor/voices">{t("pastor.nav.listening")}</Link>
          <Link href="/pastor/seeds">{t("pastor.nav.garden")}</Link>
          <Link href="/pastor/search">{t("pastor.nav.search")}</Link>
          <Link href="/pastor/more">{t("pastor.nav.more")}</Link>
        </nav>
      </header>
      <div key={id}>{children(id)}</div>
    </div>
  );
}

function Strip({ churchId }: { churchId: string }) {
  const { church, reload } = useChurch(churchId);
  const [flash, setFlash] = useState("");
  useEffect(() => {
    const onChange = () => {
      void reload();
      const note = sessionStorage.getItem("seedwork.flash");
      if (!note) return;
      sessionStorage.removeItem("seedwork.flash");
      setFlash(note);
      window.setTimeout(() => setFlash(""), 4000);
    };
    window.addEventListener("seedwork-church", onChange);
    return () => window.removeEventListener("seedwork-church", onChange);
  }, [reload]);
  if (!church) return null;
  return <Contribution church={church} flash={flash} />;
}

function SignIn({ onSignedIn }: { onSignedIn: (churchId: string) => void }) {
  const [code, setCode] = useState("hills");
  const [passphrase, setPassphrase] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const t = useT();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ churchId: code.trim().toLowerCase(), passphrase }),
      });
      if (!response.ok) {
        setError(response.status === 429 ? t("common.tooManyTries") : t("pastor.signIn.wrong"));
        return;
      }
      const data = (await response.json()) as { churchId: string };
      onSignedIn(data.churchId);
    } catch {
      setError(t("common.cantReach"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-sand px-6 text-center">
      <Logo size={56} />
      <h1 className="mt-8 max-w-xl font-sans text-5xl font-semibold tracking-tight text-ink">{t("pastor.signIn.title")}</h1>
      <p className="mt-4 max-w-md text-xl text-ink/80">{t("pastor.signIn.demoLine")}</p>
      <form className="mt-10 flex w-full max-w-sm flex-col gap-4 text-left" onSubmit={submit}>
        <label className="block text-sm font-semibold">
          {t("common.churchCode")}
          <input
            className="mt-2 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base"
            autoCapitalize="none"
            autoComplete="username"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </label>
        <label className="block text-sm font-semibold">
          {t("common.passphrase")}
          <input
            className="mt-2 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base"
            type="password"
            autoComplete="current-password"
            value={passphrase}
            onChange={(event) => setPassphrase(event.target.value)}
          />
        </label>
        {error ? <p className="text-base text-ink/80" role="alert">{error}</p> : null}
        <button type="submit" disabled={busy || !passphrase} className="mt-2 min-h-16 w-full rounded-full bg-leaf text-lg font-semibold text-white disabled:opacity-60">
          {busy ? t("common.signingIn") : t("common.signIn")}
        </button>
      </form>
      <DemoCodes
        role="steward"
        onUse={(name, pass) => {
          setCode(name);
          setPassphrase(pass);
        }}
      />
    </main>
  );
}
