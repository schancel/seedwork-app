"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const DEMO_PHRASE = "hills community church key belongs to the people";

export default function SettingsPage() {
  return <PastorFrame>{(id) => <Settings id={id} />}</PastorFrame>;
}

function Settings({ id }: { id: string }) {
  const router = useRouter();
  const { church, ready, reload } = useChurch(id);
  const [show, setShow] = useState(false);
  const [phrase, setPhrase] = useState("");
  if (!ready || !church) return <main className="min-h-[40vh]" />;

  function download() {
    const blob = new Blob([JSON.stringify({ seedwork: 1, church: church!.name, phrase: DEMO_PHRASE }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "church-key.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-8">
      <Link href="/pastor" className="text-sm font-semibold text-leaf">
        Back
      </Link>
      <h1 className="mt-6 text-5xl font-semibold tracking-tight">Church key</h1>
      <p className="mt-4 text-xl">This key belongs to the community, and the steward can hand it on.</p>
      <button type="button" className="mt-6 text-sm font-semibold text-leaf" onClick={() => setShow(true)}>
        Show the backup phrase
      </button>
      {show ? <p className="mt-4 rounded-3xl bg-white p-5 text-2xl leading-snug shadow-card">{DEMO_PHRASE}</p> : null}
      <button type="button" className="mt-4 block text-sm font-semibold text-leaf" onClick={download}>
        Download a backup
      </button>
      <h2 className="mt-10 text-2xl font-semibold">Hand over to a new steward</h2>
      <p className="mt-2 text-lg">Give the phrase to the next steward. They restore it on their own phone.</p>
      <label className="mt-4 block text-sm font-semibold">
        Restore
        <textarea className="mt-2 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base" value={phrase} onChange={(event) => setPhrase(event.target.value)} />
      </label>
      <button
        type="button"
        className="mt-3 min-h-12 rounded-full bg-leaf px-5 font-semibold text-white"
        onClick={() => {
          if (phrase.trim().toLowerCase() === DEMO_PHRASE) {
            localStorage.setItem("seedwork.church", "hills");
            router.push("/pastor");
          }
        }}
      >
        Restore
      </button>
      <button
        type="button"
        className="mt-10 min-h-14 rounded-full border border-line bg-white px-6 font-semibold"
        onClick={() => {
          void fetch(`/api/church/${church.id}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reset: true }),
          }).then(() => reload());
        }}
      >
        Reset demo
      </button>
    </main>
  );
}
