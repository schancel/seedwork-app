"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { Seedling } from "@/components/Seedling";
import { outcomeCopy, type Outcome, type Stage } from "@/lib/domain";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useT } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n";

const CHOICES: { id: Outcome; label: MessageKey }[] = [
  { id: "worked", label: "pastor.happened.choice.worked" },
  { id: "partly", label: "pastor.happened.choice.partly" },
  { id: "didnt", label: "pastor.happened.choice.didnt" },
];

export default function HappenedPage() {
  return <PastorFrame>{(id) => <Happened churchId={id} />}</PastorFrame>;
}

function Happened({ churchId }: { churchId: string }) {
  const params = useParams<{ id: string }>();
  const { church, ready } = useChurch(churchId);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [note, setNote] = useState("");
  const [grown, setGrown] = useState<Stage | null>(null);
  const t = useT();

  if (!ready || !church) return <main className="min-h-[50vh]" />;
  const seed = church.seeds.find((item) => item.id === params.id);
  if (!seed) return <main className="px-8 py-10 text-3xl">{t("pastor.happened.missing")}</main>;

  async function save(written: string) {
    const response = await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "happened", seedId: seed!.id, outcome, note: written }),
    });
    const data = (await response.json()) as { stage: Stage };
    setGrown(data.stage);
  }

  if (grown && outcome) {
    const copy = outcomeCopy(outcome, t);
    return (
      <main className="mx-auto flex min-h-[78vh] max-w-3xl flex-col items-center justify-center px-6 text-center">
        <Seedling stage={grown} pulse size={240} />
        <p className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-leaf">{copy.title}</p>
        <h1 className="mt-3 break-words text-5xl font-semibold">{copy.sentence}</h1>
        {outcome === "worked" ? (
          <>
            <p className="mt-4 text-sm font-semibold tracking-[0.18em] text-leaf">{t("pastor.happened.doingIt")}</p>
            <p className="mt-2 text-xl">{t("pastor.happened.grew")}</p>
          </>
        ) : null}
        <Link href={`/pastor/seed/${params.id}`} className="mt-8 inline-flex min-h-16 items-center rounded-full bg-leaf px-8 text-lg font-semibold text-white">
          {t("pastor.happened.chooseNext")}
        </Link>
        <Link href={`/pastor/seed/${params.id}/rest`} className="tap mt-4 text-sm font-semibold text-ink/50">
          {t("pastor.seed.rest")}
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[78vh] max-w-3xl flex-col px-6 py-8">
      <Link href={`/pastor/seed/${seed.id}`} className="tap text-sm font-semibold text-leaf">
        {t("common.back")}
      </Link>
      <h1 className="mt-4 break-words text-5xl font-semibold tracking-tight">{t("pastor.seed.whatHappened")}</h1>
      <p className="mt-3 text-xl">{t("pastor.happened.line")}</p>
      <div className="mt-4 grid gap-2">
        {CHOICES.map((choice) => {
          const selected = outcome === choice.id;
          return (
            <button
              key={choice.id}
              type="button"
              aria-pressed={selected}
              className={`min-h-14 rounded-3xl text-2xl font-semibold shadow-card ${selected ? "bg-sage ring-2 ring-leaf" : "bg-white"}`}
              onClick={() => setOutcome(choice.id)}
            >
              {t(choice.label)}
            </button>
          );
        })}
      </div>
      {outcome ? (
        <div className="mt-4">
          <label className="block text-sm font-semibold">
            {t("pastor.happened.note")}
            <textarea
              className="mt-2 w-full rounded-3xl border border-line bg-white px-4 py-3 text-lg font-normal"
              rows={2}
              placeholder={t("pastor.happened.placeholder")}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
          <button type="button" className="mt-3 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white" onClick={() => void save(note.trim())}>
            {t("pastor.happened.save")}
          </button>
          <button type="button" className="tap mt-3 block text-sm font-semibold text-ink/50" onClick={() => void save("")}>
            {t("pastor.happened.skip")}
          </button>
        </div>
      ) : null}
    </main>
  );
}
