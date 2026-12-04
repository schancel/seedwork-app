"use client";

import { Loading } from "@/components/Loading";
import { PastorFrame } from "@/components/PastorFrame";
import { Scripture } from "@/components/Scripture";
import { Seedling } from "@/components/Seedling";
import { outcomeCopy, type Church, type Outcome, type Stage } from "@/lib/domain";
import { currentMilestone } from "@/lib/milestones";
import { milestoneLabel } from "@/lib/seed-facts";
import { useArrivalFocus } from "@/lib/focus";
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
  const { church, ready, setChurch } = useChurch(churchId);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [note, setNote] = useState("");
  /* What the server stored: the stage now, and whether the milestone was marked done. The confirmation is written from this. */
  const [grown, setGrown] = useState<{ stage: Stage; done: boolean } | null>(null);
  const t = useT();
  const savedHeading = useArrivalFocus(grown);

  if (!ready || !church) return <Loading />;
  const seed = church.seeds.find((item) => item.id === params.id);
  if (!seed) return <main className="px-8 py-10 text-3xl">{t("pastor.happened.missing")}</main>;
  const current = currentMilestone(seed);
  if (!current && !grown) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-8">
        <Link href={`/pastor/seed/${seed.id}`} className="tap text-sm font-semibold text-leaf">
          {t("common.back")}
        </Link>
        <p className="mt-6 text-2xl">{t("pastor.happened.approveFirst")}</p>
      </main>
    );
  }

  async function save(written: string) {
    const response = await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "happened", seedId: seed!.id, outcome, note: written }),
    });
    const data = (await response.json().catch(() => ({}))) as { stage?: Stage; done?: boolean; church?: Church };
    if (!response.ok || !data.stage) return;
    if (data.church) setChurch(data.church);
    setGrown({ stage: data.stage, done: data.done === true });
  }

  if (grown && outcome) {
    const copy = outcomeCopy(outcome, t);
    return (
      <main className="mx-auto flex min-h-[78vh] max-w-3xl flex-col items-center justify-center px-6 text-center">
        <Seedling stage={grown.stage} pulse={grown.done} size={240} />
        <p className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-leaf">{copy.title}</p>
        <h1 ref={savedHeading} tabIndex={-1} className="mt-3 scroll-mt-4 break-words text-5xl font-semibold">
          {copy.sentence}
        </h1>
        {grown.done ? (
          <>
            <p className="mt-4 text-sm font-semibold tracking-[0.18em] text-leaf">{t("pastor.happened.doingIt")}</p>
            <p className="mt-2 text-xl">{t("pastor.happened.grew")}</p>
          </>
        ) : (
          <p className="mt-4 max-w-xl text-xl">{t("pastor.happened.stillOpen")}</p>
        )}
        <Link href={`/pastor/seed/${params.id}`} className="mt-8 inline-flex min-h-16 items-center rounded-full bg-leaf px-8 text-lg font-semibold text-white">
          {t("pastor.happened.chooseNext")}
        </Link>
        <Link href={`/pastor/seed/${params.id}/rest`} className="tap mt-4 text-sm font-semibold text-ink/50">
          {t("pastor.seed.rest")}
        </Link>
        {grown.done ? <Scripture id="increase" className="mt-8" /> : null}
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[78vh] max-w-3xl flex-col px-6 py-8">
      <Link href={`/pastor/seed/${seed.id}`} className="tap text-sm font-semibold text-leaf">
        {t("common.back")}
      </Link>
      <h1 className="mt-4 break-words text-2xl font-semibold tracking-tight md:text-5xl">{t("pastor.happened.with", { milestone: milestoneLabel(current?.title ?? "", t.locale) })}</h1>
      <p className="mt-2 text-lg">{t("pastor.happened.line")}</p>
      <div className="mt-3 grid gap-2">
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
