"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { touchChurch, useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

const CHOICES = [
  { label: "2 weeks", days: 14 },
  { label: "1 month", days: 30 },
  { label: "3 months", days: 90 },
];

export default function RestPage() {
  return <PastorFrame>{(id) => <Rest churchId={id} />}</PastorFrame>;
}

function Rest({ churchId }: { churchId: string }) {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { church, ready } = useChurch(churchId);
  const [note, setNote] = useState("");
  const [custom, setCustom] = useState("");
  const [until, setUntil] = useState<number | null>(null);

  if (!ready || !church) return <main className="min-h-[40vh]" />;
  const seed = church.seeds.find((item) => item.id === params.id);
  if (!seed) return <main className="px-8 py-10 text-3xl">Missing seed.</main>;

  async function rest(when: number) {
    await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "fallow", seedId: seed!.id, until: when, note }),
    });
    setUntil(when);
  }

  if (until) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 text-center">
        <h1 className="text-5xl font-semibold">Resting.</h1>
        <p className="mt-4 text-xl">Until {new Date(until).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}.</p>
        <button
          type="button"
          className="mt-8 min-h-16 rounded-full bg-leaf px-8 text-lg font-semibold text-white"
          onClick={() => {
            void fetch("/api/seed", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ churchId, op: "wake", seedId: seed.id }),
            }).then(() => {
              touchChurch();
              router.push(`/pastor/seed/${seed.id}`);
            });
          }}
        >
          Wake now
        </button>
        <Link href={`/pastor/seed/${seed.id}`} className="tap mt-4 text-sm font-semibold text-leaf">
          Back to seed
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-8">
      <Link href={`/pastor/seed/${seed.id}`} className="tap text-sm font-semibold text-leaf">
        Back
      </Link>
      <h1 className="mt-6 text-5xl font-semibold">Rest this seed</h1>
      <p className="mt-3 text-xl">{seed.name} waits until you wake it.</p>
      <div className="mt-8 grid gap-3">
        {CHOICES.map((choice) => (
          <button key={choice.label} type="button" className="min-h-14 rounded-3xl bg-white text-lg font-semibold shadow-card" onClick={() => void rest(Date.now() + choice.days * 86400000)}>
            {choice.label}
          </button>
        ))}
        <input className="min-h-14 rounded-3xl border border-line bg-white px-4" type="date" value={custom} onChange={(event) => setCustom(event.target.value)} />
        <button
          type="button"
          className="min-h-14 rounded-full bg-leaf font-semibold text-white"
          onClick={() => {
            if (!custom) return;
            void rest(new Date(custom).getTime());
          }}
        >
          Use this date
        </button>
      </div>
      <textarea className="mt-4 w-full rounded-3xl border border-line bg-white px-4 py-3" placeholder="Optional note" value={note} onChange={(event) => setNote(event.target.value)} />
    </main>
  );
}
