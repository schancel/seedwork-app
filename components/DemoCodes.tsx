"use client";

import { useT } from "@/lib/i18n/client";
import { useEffect, useState } from "react";

type Demo = {
  enabled: boolean;
  /** The only church these codes are for: the shared demo. */
  church?: string;
  steward?: { churchId: string; passphrase: string } | null;
  mentor?: { mentorId: string; passphrase: string } | null;
};

/** The Hills demo sign-in codes, shown under a sign-in form when the deployment allows it. Never for another church. */
export function DemoCodes({ role, onUse }: { role: "steward" | "mentor"; onUse: (name: string, passphrase: string) => void }) {
  const [demo, setDemo] = useState<Demo | null>(null);
  const t = useT();
  useEffect(() => {
    void fetch("/api/demo", { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<Demo>) : null))
      .then(setDemo)
      .catch(() => setDemo(null));
  }, []);
  if (!demo?.enabled || demo.church !== "hills") return null;
  const codes = role === "steward" ? demo.steward : demo.mentor;
  if (!codes) return null;
  const name = "churchId" in codes ? codes.churchId : codes.mentorId;
  return (
    <section className="mt-8 w-full max-w-sm rounded-3xl bg-white p-5 text-left shadow-card" aria-label={t("demo.aria")}>
      <h2 className="text-lg font-semibold">{t("demo.hills")}</h2>
      <p className="mt-1 text-sm text-ink/70">{t("demo.line")}</p>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-base">
        <dt className="font-semibold">{role === "steward" ? t("common.churchCode") : t("common.mentorName")}</dt>
        <dd className="break-all font-mono">{name}</dd>
        <dt className="font-semibold">{t("common.passphrase")}</dt>
        <dd className="break-words font-mono">{codes.passphrase}</dd>
      </dl>
      <button
        type="button"
        className="mt-4 min-h-12 w-full rounded-full border border-line bg-sand font-semibold"
        onClick={() => onUse(name, codes.passphrase)}
      >
        {t("demo.use")}
      </button>
    </section>
  );
}
