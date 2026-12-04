"use client";

import { useEffect, useState } from "react";

type Demo = {
  enabled: boolean;
  steward?: { churchId: string; passphrase: string } | null;
  mentor?: { mentorId: string; passphrase: string } | null;
};

/** The demo sign-in codes, shown inline under a sign-in form when the deployment allows it. */
export function DemoCodes({ role, onUse }: { role: "steward" | "mentor"; onUse: (name: string, passphrase: string) => void }) {
  const [demo, setDemo] = useState<Demo | null>(null);
  useEffect(() => {
    void fetch("/api/demo", { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<Demo>) : null))
      .then(setDemo)
      .catch(() => setDemo(null));
  }, []);
  if (!demo?.enabled) return null;
  const codes = role === "steward" ? demo.steward : demo.mentor;
  if (!codes) return null;
  const name = "churchId" in codes ? codes.churchId : codes.mentorId;
  return (
    <section className="mt-8 w-full max-w-sm rounded-3xl bg-white p-5 text-left shadow-card" aria-label="Demo sign-in">
      <h2 className="text-lg font-semibold">Try the demo</h2>
      <p className="mt-1 text-sm text-ink/70">Everything here is simulated. Anyone with these codes can sign in.</p>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-base">
        <dt className="font-semibold">{role === "steward" ? "Church code" : "Mentor name"}</dt>
        <dd className="break-all font-mono">{name}</dd>
        <dt className="font-semibold">Passphrase</dt>
        <dd className="break-words font-mono">{codes.passphrase}</dd>
      </dl>
      <button
        type="button"
        className="mt-4 min-h-12 w-full rounded-full border border-line bg-sand font-semibold"
        onClick={() => onUse(name, codes.passphrase)}
      >
        Use the demo
      </button>
    </section>
  );
}
