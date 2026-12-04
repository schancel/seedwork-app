"use client";

import { MentorFrame, useShortDate, type MentorOverview } from "@/components/MentorFrame";
import { QUIET_DAYS } from "@/lib/mentor";
import { apiErrorText, useT } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n";
import Link from "next/link";
import { percent } from "@/lib/cause-core";
import { useState } from "react";

export default function MentorPage() {
  return <MentorFrame>{(overview, reload) => <Home overview={overview} reload={reload} />}</MentorFrame>;
}

const STAGES: { key: keyof MentorOverview["churches"][number]["seedsByStage"]; label: MessageKey }[] = [
  { key: "seed", label: "mentor.stage.seed" },
  { key: "sprout", label: "mentor.stage.sprout" },
  { key: "plant", label: "mentor.stage.plant" },
  { key: "harvest", label: "mentor.stage.harvest" },
  { key: "resting", label: "mentor.stage.resting" },
  { key: "closed", label: "mentor.stage.closed" },
];

function Home({ overview, reload }: { overview: MentorOverview; reload: () => Promise<void> }) {
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const t = useT();
  const shortDate = useShortDate();
  const open = overview.questions.filter((question) => question.status === "open");
  const answered = overview.questions.filter((question) => question.status === "answered");

  async function link() {
    if (busy) return;
    setBusy(true);
    setNote("");
    try {
      const response = await fetch("/api/mentor/link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const data = (await response.json().catch(() => ({}))) as { churchName?: string; error?: string; code?: string };
      if (response.ok) {
        setCode("");
        setNote(t("mentor.link.done", { church: data.churchName || t("mentor.link.theChurch") }));
        await reload();
      } else {
        setNote(apiErrorText(t, data, "mentor.link.failed"));
      }
    } catch {
      setNote(t("common.cantReach"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-5 pb-16 md:px-8">
      <h1 className="mt-4 text-5xl font-semibold tracking-tight">{t("mentor.home.title")}</h1>
      <p className="mt-3 text-xl text-ink/80">{t("mentor.home.line")}</p>

      {open.length ? (
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">{t("mentor.home.waiting")}</h2>
          <ul className="mt-3 grid gap-3">
            {open.map((question) => (
              <li key={question.id}>
                <Link href={`/mentor/questions/${question.id}`} className="block rounded-3xl bg-white p-5 shadow-card">
                  <span className="block text-sm text-ink/60">
                    {question.churchName} · {question.seed} · {shortDate(question.createdAt)}
                  </span>
                  {/* line-clamp needs its own display (-webkit-box): a `block` class here undid the clamp. */}
                  <span className="mt-1 line-clamp-3 whitespace-pre-wrap break-words text-lg">{question.body}</span>
                  <span className="mt-2 block text-sm font-semibold text-leaf">{t("mentor.home.answer")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-8 grid gap-4">
        {overview.churches.map((church) => (
          <article key={church.churchId} className="rounded-3xl bg-white p-6 shadow-card">
            <h2 className="text-2xl font-semibold">{church.name}</h2>
            <p className="mt-1 text-sm text-ink/60">{t("mentor.home.lastActivity", { date: shortDate(church.lastActivity) })}</p>
            <div className="mt-3 rounded-2xl bg-sage/60 px-4 py-3">
              <h3 className="text-sm font-semibold uppercase tracking-widest text-leaf">{t("mentor.home.stepIn")}</h3>
              {church.waiting || church.need.quiet ? (
                <ul className="mt-1 space-y-1 text-lg">
                  {church.waiting ? <li>{t("mentor.home.waitingCount", { count: church.waiting })}</li> : null}
                  {church.need.quietSeeds?.length
                    ? church.need.quietSeeds.map((seed) => <li key={seed.name}>{t("mentor.home.quietSeed", { seed: seed.name, days: seed.days })}</li>)
                    : church.need.quiet
                      ? <li>{t("mentor.home.quietCount", { count: church.need.quiet, days: QUIET_DAYS })}</li>
                      : null}
                </ul>
              ) : (
                <p className="mt-1 text-lg">{t("mentor.home.allMoving")}</p>
              )}
            </div>
            <h3 className="mt-5 text-sm font-semibold uppercase tracking-widest text-leaf">{t("mentor.home.voices90")}</h3>
            {church.voicesByTopic.length ? (
              <ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 text-lg sm:grid-cols-2">
                {church.voicesByTopic.map((topic) => (
                  <li key={topic.topicId} className="flex justify-between gap-3">
                    <span>{topic.title}</span>
                    <span className="font-semibold">{topic.count}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-lg">{t("mentor.home.none")}</p>
            )}
            <p className="mt-1 text-sm text-ink/60">{t("mentor.home.inAll", { count: church.voices90 })}</p>
            {church.confirmedCauses ? <p className="mt-1 text-sm text-ink/60">{t("mentor.home.causes", { count: church.confirmedCauses, percent: percent(church.explainedShare30) })}</p> : null}
            <h3 className="mt-5 text-sm font-semibold uppercase tracking-widest text-leaf">{t("mentor.home.seeds")}</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {STAGES.filter((stage) => church.seedsByStage[stage.key] > 0).map((stage) => (
                <li key={stage.key} className="rounded-full bg-sage px-4 py-1 text-base">
                  {t(stage.label)} <span className="font-semibold">{church.seedsByStage[stage.key]}</span>
                </li>
              ))}
            </ul>
            {church.shareDetail ? (
              <Link href={`/mentor/church/${church.churchId}`} className="tap mt-4 inline-block text-sm font-semibold text-leaf">
                {t("mentor.home.seedList")}
              </Link>
            ) : (
              <p className="mt-4 text-sm text-ink/60">{t("mentor.home.notShared")}</p>
            )}
          </article>
        ))}
        {!overview.churches.length ? <p className="rounded-3xl bg-white p-5 text-lg shadow-card">{t("mentor.home.noChurch")}</p> : null}
      </div>

      {answered.length ? (
        <section className="mt-10">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">{t("mentor.home.answered")}</h2>
          <ul className="mt-3 space-y-2">
            {answered.map((question) => (
              <li key={question.id}>
                <Link href={`/mentor/questions/${question.id}`} className="text-lg underline decoration-line underline-offset-4">
                  {question.body.length > 90 ? `${question.body.slice(0, 90)}…` : question.body}
                </Link>
                <span className="ml-2 text-sm text-ink/60">{question.churchName}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="mt-10 max-w-md">
        <h2 className="text-2xl font-semibold">{t("mentor.link.title")}</h2>
        <p className="mt-2 text-lg">{t("mentor.link.line")}</p>
        <label className="mt-4 block text-sm font-semibold">
          {t("mentor.link.code")}
          <input
            className="mt-2 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base uppercase tracking-widest"
            autoCapitalize="characters"
            autoComplete="off"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </label>
        <button
          type="button"
          disabled={busy || code.replace(/[^A-Za-z0-9]/g, "").length < 12}
          /* The main action until a church is linked; after that, a quiet one below the totals. */
          className={`mt-3 min-h-12 rounded-full px-5 font-semibold disabled:opacity-60 ${overview.churches.length ? "border border-line bg-white" : "bg-leaf text-white"}`}
          onClick={() => void link()}
        >
          {t("mentor.link.button")}
        </button>
        {note ? <p className="mt-2 text-base text-ink/80">{note}</p> : null}
      </section>

    </main>
  );
}
