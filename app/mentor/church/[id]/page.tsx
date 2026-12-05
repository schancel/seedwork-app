"use client";

import { Loading } from "@/components/Loading";
import { MentorFrame, useShortDate } from "@/components/MentorFrame";
import { useT } from "@/lib/i18n/client";
import { localSeeds } from "@/lib/stored-text";
import { entryText } from "@/lib/domain";
import type { MentorSeed } from "@/lib/mentor";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { goalClause } from "@/lib/format";
import { milestoneLabel } from "@/lib/seed-facts";

export default function MentorChurchPage() {
  return <MentorFrame>{() => <Seeds />}</MentorFrame>;
}

function Seeds() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<{ name: string; seeds: MentorSeed[] } | null>(null);
  const [denied, setDenied] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const t = useT();
  const shortDate = useShortDate();

  useEffect(() => {
    void fetch(`/api/mentor/church/${encodeURIComponent(params.id)}`, { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<{ name: string; seeds: MentorSeed[] }>) : Promise.reject(new Error("denied"))))
      .then(setData)
      .catch(() => setDenied(true));
  }, [params.id]);

  if (denied) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-10 md:px-8">
        <p className="text-xl">{t("mentor.church.nothing")}</p>
        <Link href="/mentor" className="tap mt-4 inline-block text-sm font-semibold text-leaf">
          {t("common.back")}
        </Link>
      </main>
    );
  }
  if (!data) return <Loading />;

  return (
    <main className="mx-auto max-w-3xl px-5 pb-16 md:px-8">
      <Link href="/mentor" className="tap text-sm font-semibold text-leaf">
        {t("common.back")}
      </Link>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight">{data.name}</h1>
      <p className="mt-2 text-lg text-ink/80">{t("mentor.church.shared")}</p>
      <ul className="mt-6 grid gap-3">
        {localSeeds(data, t.locale ?? "en").seeds.map((seed) => (
          <li key={seed.id} className="rounded-3xl bg-white p-5 shadow-card">
            <p className="text-sm text-ink/60">
              {seed.topic} · {seed.status === "growing" ? t(`stage.${seed.stage === "harvest" ? "plant" : seed.stage}`) : t(`mentor.status.${seed.status}`)}
            </p>
            <h2 className="mt-1 text-2xl font-semibold">{seed.name}</h2>
            <p className="mt-1 text-lg">{t("mentor.church.harvestWhen", { goal: goalClause(seed.goal.line) })}</p>
            {seed.goal.who ? <p className="text-sm text-ink/70">{t("mentor.church.whoDelivers", { who: seed.goal.who })}</p> : null}
            {seed.goalChanges.map((change) => (
              <p key={change.at} className="text-sm text-ink/70">
                {t("pastor.goal.changed", { date: shortDate(change.at), from: change.from })}
              </p>
            ))}
            <button type="button" className="tap mt-3 text-sm font-semibold text-leaf" onClick={() => setOpen(open === seed.id ? null : seed.id)}>
              {open === seed.id ? t("mentor.church.less") : t("mentor.church.more")}
            </button>
            {open === seed.id ? (
              <div className="mt-3 space-y-4">
                <ol className="space-y-1">
                  {seed.milestones.map((milestone) => (
                    <li key={milestone.n} className="text-base">
                      {milestone.n}. {milestoneLabel(milestone.title, t.locale)} <span className="text-ink/60">({t(`mentor.milestone.${milestone.status as "done" | "now" | "proposed" | "next"}`)})</span>
                    </li>
                  ))}
                </ol>
                <ol className="space-y-2 border-l-2 border-sage pl-4">
                  {seed.history.map((entry, index) => (
                    <li key={index}>
                      <p className="text-xs font-semibold uppercase tracking-widest text-leaf">
                        {shortDate(entry.at)} · {t(`mentor.history.${entry.kind}`)}
                      </p>
                      <p className="text-base">{entryText({ text: entry.text, outcome: entry.outcome as "worked" | "partly" | "didnt" | undefined }, t)}</p>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </main>
  );
}
