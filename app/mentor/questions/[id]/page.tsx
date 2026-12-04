"use client";

import { Loading } from "@/components/Loading";
import { Folded } from "@/components/Folded";
import { MentorFrame, useShortDate } from "@/components/MentorFrame";
import { apiErrorText, useT } from "@/lib/i18n/client";
import { distinctTexts, type QuestionContext } from "@/lib/mentor";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { goalClause } from "@/lib/format";

export default function MentorQuestionPage() {
  return <MentorFrame>{(_, reload) => <Question reloadOverview={reload} />}</MentorFrame>;
}

type View = {
  id: string;
  churchName: string;
  body: string;
  context: QuestionContext;
  status: "open" | "answered";
  answer: string | null;
  keep: boolean;
  shared: boolean;
  createdAt: number;
  answeredAt: number | null;
  editedAt?: number | null;
};

function Question({ reloadOverview }: { reloadOverview: () => Promise<void> }) {
  const params = useParams<{ id: string }>();
  const [view, setView] = useState<View | null>(null);
  const [missing, setMissing] = useState(false);
  const [answer, setAnswer] = useState("");
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [showSeed, setShowSeed] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const confirmBox = useRef<HTMLDivElement>(null);
  const t = useT();
  const shortDate = useShortDate();

  const load = useCallback(async () => {
    const response = await fetch(`/api/mentor/questions/${encodeURIComponent(params.id)}`, { cache: "no-store" }).catch(() => null);
    if (!response?.ok) {
      setMissing(true);
      return;
    }
    const data = (await response.json()) as View;
    setView(data);
    setAnswer(data.answer ?? "");
    /* The short title starts empty: the mentor writes it, without the question's words or a place (checked on the server). */
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  /* The confirm opens below the fold on a phone: bring it, and its button, into view. */
  useEffect(() => {
    if (confirming || withdrawing) confirmBox.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [confirming, withdrawing]);

  async function send(body: Record<string, unknown>): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    setNote("");
    try {
      const response = await fetch(`/api/mentor/questions/${encodeURIComponent(params.id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json().catch(() => ({}))) as View & { error?: string; code?: string };
      if (!response.ok) {
        setNote(apiErrorText(t, data, "common.didntSave"));
        return false;
      }
      setView(data);
      return true;
    } catch {
      setNote(t("common.cantReach"));
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (missing) {
    return (
      <main className="mx-auto max-w-2xl px-5 py-10 md:px-8">
        <p className="text-xl">{t("mentor.question.missing")}</p>
        <Link href="/mentor" className="tap mt-4 inline-block text-sm font-semibold text-leaf">
          {t("common.back")}
        </Link>
      </main>
    );
  }
  if (!view) return <Loading />;
  const context = view.context;
  /* Questions saved before the summary dropped repeats can still carry them. */
  const notes = distinctTexts(context.notes);
  const voices = context.voices ? distinctTexts(context.voices) : [];

  return (
    <main className="mx-auto max-w-2xl px-5 pb-16 md:px-8">
      <Link href="/mentor" className="tap text-sm font-semibold text-leaf">
        {t("common.back")}
      </Link>
      <h1 className="mt-4 text-sm font-semibold text-ink/70">
        {t("mentor.question.heading", { church: view.churchName, seed: context.seed })} · {shortDate(view.createdAt)}
      </h1>
      <Folded text={view.body} className="mt-1 whitespace-pre-wrap break-words text-lg" />

      <section className="mt-4 rounded-3xl bg-white px-5 py-3 shadow-card" aria-labelledby="about-seed">
        <h2 id="about-seed" className="pt-1 text-sm font-semibold uppercase tracking-widest text-leaf">
          {t("mentor.question.about")}
        </h2>
        <p className="mt-1 text-lg font-semibold">{context.seed}</p>
        {voices.length > 0 && !showSeed ? <p className="mt-1 text-sm text-ink/70">{t("mentor.question.addedWords")}</p> : null}
        <div id="seed-detail" hidden={!showSeed}>
          <p className="mt-1 text-lg">{t("mentor.question.harvestWhen", { goal: goalClause(context.harvestGoal) })}</p>
          {context.milestone ? <p className="mt-1 text-lg">{t("mentor.question.now", { milestone: context.milestone })}</p> : null}
          {notes.length ? (
            <>
              <h3 className="mt-4 text-sm font-semibold">{t("mentor.question.lately")}</h3>
              <ul className="mt-1 space-y-1">
                {notes.map((text, index) => (
                  <li key={index} className="border-l-2 border-sage pl-3 text-base">
                    {text}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {voices.length ? (
            <>
              <h3 className="mt-4 text-sm font-semibold">{t("mentor.question.words")}</h3>
              <ul className="mt-1 space-y-1">
                {voices.map((text, index) => (
                  <li key={index} className="border-l-2 border-sage pl-3 text-base">
                    {text}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
        <button type="button" aria-expanded={showSeed} aria-controls="seed-detail" className="flex min-h-11 items-center text-sm font-semibold text-leaf" onClick={() => setShowSeed(!showSeed)}>
          {showSeed ? t("mentor.question.hideSeed") : t("mentor.question.showSeed")}
        </button>
      </section>

      {view.status === "open" || editing ? (
        <section className="mt-5">
          <label className="block text-sm font-semibold">
            {t("mentor.question.yourAnswer")}
            <textarea className="mt-2 min-h-32 w-full rounded-2xl border border-line bg-white px-4 py-3 text-lg" value={answer} onChange={(event) => setAnswer(event.target.value)} />
          </label>
          <p className="mt-1 text-sm text-ink/60">{t("mentor.question.factsOnly")}</p>
          <button
            type="button"
            disabled={busy || !answer.trim()}
            className="mt-3 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white disabled:opacity-40"
            onClick={() =>
              void send({ op: "answer", answer }).then((ok) => {
                if (!ok) return;
                setEditing(false);
                void reloadOverview();
              })
            }
          >
            {t("mentor.question.send")}
          </button>
        </section>
      ) : (
        <section className="mt-5 rounded-3xl bg-sage p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-leaf">{t("mentor.question.answeredOn", { date: shortDate(view.answeredAt ?? 0) })}
            {view.editedAt ? ` · ${t("mentor.question.edited")}` : ""}
          </p>
          <p className="mt-2 whitespace-pre-wrap text-lg">{view.answer}</p>
          <button type="button" className="tap mt-3 text-sm font-semibold text-leaf" onClick={() => setEditing(true)}>
            {t("mentor.question.change")}
          </button>
          <label className="mt-4 flex min-h-11 items-center gap-3 text-lg font-semibold">
            <input type="checkbox" className="h-6 w-6 shrink-0 accent-leaf" checked={view.keep} disabled={busy || view.shared} onChange={(event) => void send({ op: "keep", keep: event.target.checked })} />
            {t("mentor.question.keep")}
          </label>
          {view.keep ? <p className="text-sm text-ink/70">{t("mentor.question.keepWhat")}</p> : null}
          {view.keep ? (
            view.shared ? (
              <div className="mt-3">
                <p className="text-base">{t("mentor.question.inGuide")}</p>
                {withdrawing ? (
                  <div ref={confirmBox} className="mt-3 rounded-3xl bg-white p-4">
                    <p className="text-base">{t("mentor.question.withdrawQ")}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
                      <button
                        type="button"
                        disabled={busy}
                        className="min-h-12 rounded-full bg-clay px-5 py-2 font-semibold text-white disabled:opacity-40"
                        onClick={() => void send({ op: "withdraw" }).then((ok) => ok && setWithdrawing(false))}
                      >
                        {t("mentor.question.withdraw")}
                      </button>
                      <button type="button" className="tap text-sm font-semibold text-leaf" onClick={() => setWithdrawing(false)}>
                        {t("mentor.question.leaveIt")}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="tap mt-1 text-sm font-semibold text-clay" onClick={() => setWithdrawing(true)}>
                    {t("mentor.question.withdraw")}
                  </button>
                )}
              </div>
            ) : confirming ? (
              <div ref={confirmBox} className="mt-3 rounded-3xl bg-white p-4">
                <p className="text-base">{t("mentor.question.shareWarning")}</p>
                <label className="mt-3 block text-sm font-semibold">
                  {t("mentor.question.shortTitle")}
                  <input className="mt-2 w-full rounded-2xl border border-line px-3 py-3 text-base" value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} />
                </label>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
                  <button
                    type="button"
                    disabled={busy || !title.trim()}
                    className="min-h-12 rounded-full bg-leaf px-5 py-2 font-semibold text-white disabled:opacity-40"
                    onClick={() => void send({ op: "share", title }).then((ok) => ok && setConfirming(false))}
                  >
                    {t("mentor.question.addToGuide")}
                  </button>
                  <button type="button" className="tap text-sm font-semibold text-leaf" onClick={() => setConfirming(false)}>
                    {t("mentor.question.notNow")}
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="tap mt-3 text-sm font-semibold text-leaf" onClick={() => setConfirming(true)}>
                {t("mentor.question.addToGuide")}
              </button>
            )
          ) : null}
        </section>
      )}
      {note ? <p className="mt-3 text-base text-ink/80">{note}</p> : null}
    </main>
  );
}
