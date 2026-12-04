"use client";

import { MentorSettings } from "@/components/MentorSettings";
import { PastorFrame } from "@/components/PastorFrame";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function SettingsPage() {
  return <PastorFrame>{(id) => <Settings id={id} />}</PastorFrame>;
}

async function post(url: string, body: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  try {
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    return { ok: response.ok, data };
  } catch {
    return { ok: false, data: { error: "Could not reach Seedwork. Try again." } };
  }
}

function errorText(data: Record<string, unknown>, fallback: string): string {
  return typeof data.error === "string" && data.error.length > 8 ? data.error : fallback;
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

  useEffect(() => {
    void fetch("/api/steward/key", { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<{ nostrEnabled: boolean }>) : null))
      .then((data) => setNostr(data ? data.nostrEnabled : false))
      .catch(() => setNostr(false));
  }, []);

  if (!ready || !church) return <main className="min-h-[40vh]" />;

  async function reveal() {
    const { ok, data } = await post("/api/steward/key", { op: "reveal", passphrase: keyPass });
    if (ok && typeof data.mnemonic === "string") {
      setMnemonic(data.mnemonic);
      setKeyNote("");
    } else {
      setKeyNote(errorText(data, "The key could not be shown."));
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
      setRestoreNote("Restored. This church now uses that key.");
      void reload();
    } else {
      setRestoreNote(errorText(data, "That key could not be restored."));
    }
  }

  async function toggleNostr(enabled: boolean) {
    const { ok } = await post("/api/steward/key", { op: "nostr", enabled });
    if (ok) setNostr(enabled);
  }

  async function changePassphrase() {
    const { ok, data } = await post("/api/steward/passphrase", { current, next });
    if (ok) {
      setCurrent("");
      setNext("");
      setPassNote("Changed. Every other device is now signed out.");
    } else {
      setPassNote(errorText(data, "The passphrase was not changed."));
    }
  }

  async function signOut() {
    await post("/api/auth/logout", {});
    window.location.href = "/pastor";
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-8">
      <Link href="/pastor" className="tap text-sm font-semibold text-leaf">
        Back
      </Link>
      <h1 className="mt-6 text-5xl font-semibold tracking-tight">Church key</h1>
      <p className="mt-4 text-xl">This key belongs to the community, and the steward can hand it on.</p>
      <label className="mt-6 block text-sm font-semibold">
        Your passphrase, to show or restore the key
        <input type="password" autoComplete="current-password" className="mt-2 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base" value={keyPass} onChange={(event) => setKeyPass(event.target.value)} />
      </label>
      <button type="button" disabled={!keyPass} className="tap mt-4 text-sm font-semibold text-leaf disabled:opacity-60" onClick={() => void reveal()}>
        Show the church key
      </button>
      {keyNote ? <p className="mt-2 text-base text-ink/80">{keyNote}</p> : null}
      {mnemonic ? (
        <>
          <p className="mt-4 rounded-3xl bg-white p-5 text-2xl leading-snug shadow-card">{mnemonic}</p>
          <p className="mt-2 text-base text-ink/80">Write these 24 words down and keep them somewhere safe. Anyone with them can sign as this church.</p>
          <button type="button" className="tap mt-4 block text-sm font-semibold text-leaf" onClick={download}>
            Download a backup
          </button>
        </>
      ) : null}

      <h2 className="mt-10 text-2xl font-semibold">Restore a saved key</h2>
      <p className="mt-2 text-lg">Paste the 24 words to bring back a key this church used before.</p>
      <label className="mt-4 block text-sm font-semibold">
        Key words
        <textarea className="mt-2 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base" value={phrase} onChange={(event) => setPhrase(event.target.value)} />
      </label>
      <button type="button" disabled={!phrase.trim() || !keyPass} className="mt-3 min-h-12 rounded-full bg-leaf px-5 font-semibold text-white disabled:opacity-60" onClick={() => void restore()}>
        Restore
      </button>
      {restoreNote ? <p className="mt-2 text-base text-ink/80">{restoreNote}</p> : null}

      <h2 className="mt-10 text-2xl font-semibold">Publish to Nostr</h2>
      <p className="mt-2 text-lg">Public relays keep what they receive for good, and anyone can read it.</p>
      <label className="mt-4 flex min-h-11 items-center gap-3 text-lg font-semibold">
        <input type="checkbox" className="h-6 w-6 shrink-0 accent-leaf" disabled={nostr === null} checked={nostr === true} onChange={(event) => void toggleNostr(event.target.checked)} />
        {nostr ? "On" : "Off"}
      </label>

      <MentorSettings />

      <h2 className="mt-10 text-2xl font-semibold">Hand over to a new steward</h2>
      <p className="mt-2 text-lg">Set a new passphrase and give it to the next steward. Every other device is signed out.</p>
      <label className="mt-4 block text-sm font-semibold">
        Current passphrase
        <input type="password" autoComplete="current-password" className="mt-2 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base" value={current} onChange={(event) => setCurrent(event.target.value)} />
      </label>
      <label className="mt-4 block text-sm font-semibold">
        New passphrase
        <input type="password" autoComplete="new-password" className="mt-2 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base" value={next} onChange={(event) => setNext(event.target.value)} />
      </label>
      <button type="button" disabled={!current || next.length < 8} className="mt-3 min-h-12 rounded-full bg-leaf px-5 font-semibold text-white disabled:opacity-60" onClick={() => void changePassphrase()}>
        Change passphrase
      </button>
      {passNote ? <p className="mt-2 text-base text-ink/80">{passNote}</p> : null}

      <div className="mt-10 flex flex-wrap gap-3">
        {church.demo ? (
          <button
            type="button"
            className="min-h-14 rounded-full border border-line bg-white px-6 font-semibold"
            onClick={() => {
              void post(`/api/church/${church.id}`, { reset: true }).then(({ ok }) => {
                setResetNote(ok ? "The demo is back to its starting year." : "The demo could not be reset.");
                void reload();
              });
            }}
          >
            Reset demo
          </button>
        ) : null}
        <button type="button" className="min-h-14 rounded-full border border-line bg-white px-6 font-semibold" onClick={() => void signOut()}>
          Sign out
        </button>
      </div>
      <p className="mt-2 text-base text-ink/80">This signs you out on every phone and computer.</p>
      {resetNote ? <p className="mt-2 text-base text-ink/80">{resetNote}</p> : null}
    </main>
  );
}
