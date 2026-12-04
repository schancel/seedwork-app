"use client";

import { Loading } from "@/components/Loading";
import { MentorSettings } from "@/components/MentorSettings";
import { PastorFrame } from "@/components/PastorFrame";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useEffect, useState } from "react";
import { apiErrorText, useT } from "@/lib/i18n/client";

export default function SettingsPage() {
  return <PastorFrame>{(id) => <Settings id={id} />}</PastorFrame>;
}

async function post(url: string, body: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  try {
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    return { ok: response.ok, data };
  } catch {
    return { ok: false, data: { offline: true } };
  }
}

function Settings({ id }: { id: string }) {
  const { church, ready, reload } = useChurch(id);
  const [mnemonic, setMnemonic] = useState("");
  const [keyPass, setKeyPass] = useState("");
  const [keyNote, setKeyNote] = useState("");
  const [phrase, setPhrase] = useState("");
  const [restoreNote, setRestoreNote] = useState("");
  const [nostr, setNostr] = useState<boolean | null>(null);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [passNote, setPassNote] = useState("");
  const [resetNote, setResetNote] = useState("");
  const [publicOpen, setPublicOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const t = useT();
  const errorText = (data: Record<string, unknown>, fallback: Parameters<typeof t>[0]) =>
    data.offline ? t("common.cantReach") : apiErrorText(t, data, fallback);

  useEffect(() => {
    void fetch("/api/steward/key", { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<{ nostrEnabled: boolean }>) : null))
      .then((data) => setNostr(data ? data.nostrEnabled : false))
      .catch(() => setNostr(false));
  }, []);

  if (!ready || !church) return <Loading />;

  async function reveal() {
    const { ok, data } = await post("/api/steward/key", { op: "reveal", passphrase: keyPass });
    if (ok && typeof data.mnemonic === "string") {
      setMnemonic(data.mnemonic);
      setKeyNote("");
    } else {
      setKeyNote(errorText(data, "pastor.settings.keyNotShown"));
    }
  }

  function download() {
    const blob = new Blob([JSON.stringify({ seedwork: 1, church: church!.name, pubkey: church!.pubkey, phrase: mnemonic }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "church-key.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function restore() {
    const { ok, data } = await post("/api/steward/key", { op: "restore", mnemonic: phrase, passphrase: keyPass });
    if (ok) {
      setPhrase("");
      setMnemonic("");
      setRestoreNote(t("pastor.settings.restored"));
      void reload();
    } else {
      setRestoreNote(errorText(data, "pastor.settings.notRestored"));
    }
  }

  async function toggleNostr(enabled: boolean) {
    const { ok } = await post("/api/steward/key", { op: "nostr", enabled });
    if (ok) setNostr(enabled);
  }

  async function changePassphrase() {
    const { ok, data } = await post("/api/steward/passphrase", { current, next, handover: true });
    if (ok) {
      setCurrent("");
      setNext("");
      setMnemonic("");
      setPassNote(t("pastor.handover.done"));
      void reload();
    } else {
      setPassNote(errorText(data, "pastor.settings.passNotChanged"));
    }
  }

  async function signOut() {
    await post("/api/auth/logout", {});
    window.location.href = "/pastor";
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-8">
      <Link href="/pastor" className="tap text-sm font-semibold text-leaf">
        {t("common.back")}
      </Link>
      <h1 className="mt-6 break-words text-5xl font-semibold tracking-tight">{t("pastor.nav.settings")}</h1>

      <h2 className="mt-8 text-2xl font-semibold">{t("pastor.key.title")}</h2>
      <p className="mt-2 text-lg">{t("pastor.key.line")}</p>
      <label className="mt-4 block text-sm font-semibold">
        {t("pastor.key.passLabel")}
        <input type="password" autoComplete="current-password" className="mt-2 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base" value={keyPass} onChange={(event) => setKeyPass(event.target.value)} />
      </label>
      <button type="button" disabled={!keyPass} className="tap mt-4 text-sm font-semibold text-leaf disabled:opacity-60" onClick={() => void reveal()}>
        {t("pastor.key.show")}
      </button>
      {keyNote ? <p className="mt-2 text-base text-ink/80">{keyNote}</p> : null}
      {mnemonic ? (
        <>
          <p className="mt-4 rounded-3xl bg-white p-5 text-2xl leading-snug shadow-card">{mnemonic}</p>
          <p className="mt-2 text-base text-ink/80">{t("pastor.key.words")}</p>
          <button type="button" className="tap mt-4 block text-sm font-semibold text-leaf" onClick={download}>
            {t("pastor.key.download")}
          </button>
        </>
      ) : null}
      <button type="button" aria-expanded={restoreOpen} className="tap mt-2 block text-sm font-semibold text-leaf" onClick={() => setRestoreOpen(!restoreOpen)}>
        {t("pastor.restore.title")}
      </button>
      {restoreOpen ? (
        <div className="mt-2">
          <p className="text-lg">{t("pastor.restore.line")}</p>
          <label className="mt-4 block text-sm font-semibold">
            {t("pastor.restore.words")}
            <textarea className="mt-2 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base" value={phrase} onChange={(event) => setPhrase(event.target.value)} />
          </label>
          <button type="button" disabled={!phrase.trim() || !keyPass} className="mt-3 min-h-12 rounded-full bg-leaf px-5 font-semibold text-white disabled:opacity-60" onClick={() => void restore()}>
            {t("pastor.restore.button")}
          </button>
          {restoreNote ? <p className="mt-2 text-base text-ink/80">{restoreNote}</p> : null}
        </div>
      ) : null}

      <MentorSettings />

      <h2 className="mt-10 text-2xl font-semibold">{t("pastor.handover.title")}</h2>
      <p className="mt-2 text-lg">{t("pastor.handover.line")}</p>
      <ol className="mt-2 list-decimal space-y-1 pl-6 text-lg">
        <li>{t("pastor.handover.step1")}</li>
        <li>{t("pastor.handover.step2")}</li>
        <li>{t("pastor.handover.step3")}</li>
      </ol>
      <label className="mt-4 block text-sm font-semibold">
        {t("pastor.handover.current")}
        <input type="password" autoComplete="current-password" className="mt-2 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base" value={current} onChange={(event) => setCurrent(event.target.value)} />
      </label>
      <label className="mt-4 block text-sm font-semibold">
        {t("pastor.handover.new")}
        <input type="password" autoComplete="new-password" className="mt-2 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base" value={next} onChange={(event) => setNext(event.target.value)} />
      </label>
      <button type="button" disabled={!current || next.length < 8} className="mt-3 min-h-12 rounded-full bg-leaf px-5 font-semibold text-white disabled:opacity-60" onClick={() => void changePassphrase()}>
        {t("pastor.handover.change")}
      </button>
      {passNote ? <p className="mt-2 text-base text-ink/80" role="status">{passNote}</p> : null}

      <h2 className="mt-10 text-2xl font-semibold">{t("pastor.nostr.title")}</h2>
      {nostr || publicOpen ? (
        <>
          {/* The current state comes first, so "On: …" is never read while the switch is Off (round 3, M9). */}
          {nostr ? (
            <p className="mt-2 text-lg">{t("pastor.nostr.line")}</p>
          ) : (
            <>
              <p className="mt-2 text-lg font-semibold">{t("pastor.nostr.offLine")}</p>
              <p className="mt-1 text-lg">{t("pastor.nostr.ifOn")}</p>
            </>
          )}
          <label className="mt-4 flex min-h-11 items-center gap-3 text-lg font-semibold">
            <input type="checkbox" className="h-6 w-6 shrink-0 accent-leaf" disabled={nostr === null} checked={nostr === true} onChange={(event) => void toggleNostr(event.target.checked)} />
            {nostr ? t("pastor.nostr.on") : t("pastor.nostr.off")}
          </label>
        </>
      ) : (
        <>
          <p className="mt-2 text-lg">{t("pastor.nostr.offLine")}</p>
          <button type="button" aria-expanded={false} className="tap text-sm font-semibold text-leaf" onClick={() => setPublicOpen(true)}>
            {t("pastor.nostr.more")}
          </button>
        </>
      )}

      <div className="mt-10 flex flex-wrap gap-3">
        <button type="button" className="min-h-14 rounded-full border border-line bg-white px-6 font-semibold" onClick={() => void signOut()}>
          {t("common.signOut")}
        </button>
      </div>
      <p className="mt-2 text-base text-ink/80">{t("pastor.settings.signOutLine")}</p>
      {church.demo ? (
        /* Apart from Sign out, and quieter: resetting the shared demo is not part of signing out. */
        <section className="mt-16 border-t border-line pt-6">
          <p className="text-sm text-ink/70">{t("pastor.settings.resetLine")}</p>
          <button
            type="button"
            className="tap mt-2 text-sm font-semibold text-ink/60 underline"
            onClick={() => {
              void post(`/api/church/${church.id}`, { reset: true }).then(({ ok }) => {
                setResetNote(ok ? t("pastor.settings.resetDone") : t("pastor.settings.resetFailed"));
                void reload();
              });
            }}
          >
            {t("pastor.settings.reset")}
          </button>
          {resetNote ? (
            <p className="mt-2 text-base text-ink/80" role="status">
              {resetNote}
            </p>
          ) : null}
        </section>
      ) : null}
    </main>
  );
}
