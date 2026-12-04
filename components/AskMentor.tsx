"use client";

import { Folded } from "./Folded";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiErrorText, useI18n } from "@/lib/i18n/client";

type Asked = { id: string; body: string; status: "open" | "answered"; answer: string | null; mentorName: string; former: boolean; includedVoices: boolean; createdAt: number; answeredAt: number | null; editedAt?: number | null };
type Data = { mentors: { id: string; name: string }[]; questions: Asked[] };

/** Seed page: ask a linked mentor a question, and read the answers. Inline, no dialog. */
export function AskMentor({ seedId }: { seedId: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [body, setBody] = useState("");
  const [include, setInclude] = useState(false);
  const [mentorId, setMentorId] = useState("");
  const [nudge, setNudge] = useState<{ href: string; mentorId: string } | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const { t, date } = useI18n();
  const when = (at: number) => date(at, "dayMonthYear");

  const load = useCallback(async () => {
    const response = await fetch(`/api/steward/questions?seedId=${encodeURIComponent(seedId)}`, { cache: "no-store" }).catch(() => null);
    if (response?.ok) setData((await response.json()) as Data);
  }, [seedId]);

  useEffect(() => {
    void load();
  }, [load]);

  /* Opened from the home card: bring the answers into view once they arrive. */
  useEffect(() => {
    if (data && window.location.hash === "#ask-mentor") document.getElementById("ask-mentor")?.scrollIntoView({ block: "start" });
  }, [data]);

  if (!data) return null;

  async function ask() {
    if (busy) return;
    setBusy(true);
    setNote("");
    const to = mentorId || data?.mentors[0]?.id || "";
    try {
      const response = await fetch("/api/steward/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seedId, body, includeVoices: include, mentorId: to }),
      });
      const result = (await response.json().catch(() => ({}))) as { nudge?: string; error?: string };
      if (!response.ok) {
        setNote(apiErrorText(t, result, "pastor.ask.notSent"));
        return;
      }
      setBody("");
      setInclude(false);
      setNudge(result.nudge ? { href: result.nudge, mentorId: to } : null);
      await load();
    } catch {
      setNote(t("common.cantReach"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="ask-mentor" className="mt-6 scroll-mt-4 rounded-3xl bg-white p-5 shadow-card">
      <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">{t("pastor.ask.title")}</h2>
      {!data.mentors.length ? (
        <p className="mt-2 text-base">
          {t("pastor.ask.noMentor")}{" "}
          <Link href="/pastor/settings" className="font-semibold text-leaf">
            {t("pastor.ask.invite")}
          </Link>
        </p>
      ) : (
        <>
          <p className="mt-2 text-base text-ink/80">{t("pastor.ask.sees")}</p>
          {data.mentors.length > 1 ? (
            <label className="mt-3 block text-sm font-semibold">
              {t("pastor.ask.mentor")}
              <select className="mt-2 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base" value={mentorId || data.mentors[0].id} onChange={(event) => setMentorId(event.target.value)}>
                {data.mentors.map((mentor) => (
                  <option key={mentor.id} value={mentor.id}>
                    {mentor.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <textarea
            className="mt-3 w-full rounded-2xl border border-line px-4 py-3 text-lg"
            placeholder={t("pastor.ask.placeholder")}
            aria-label={t("pastor.ask.placeholder")}
            maxLength={2000}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
          <label className="mt-2 flex min-h-11 items-start gap-3 py-2 text-base">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-leaf" checked={include} onChange={(event) => setInclude(event.target.checked)} />
            {t("pastor.ask.include")}
          </label>
          <button type="button" disabled={busy || !body.trim()} className="mt-3 min-h-12 rounded-full bg-leaf px-5 font-semibold text-white disabled:opacity-40" onClick={() => void ask()}>
            {t("pastor.ask.ask")}
          </button>
          {nudge && data.mentors.some((mentor) => mentor.id === nudge.mentorId) ? (
            <p className="mt-3 text-base">
              {t("pastor.ask.sent")}{" "}
              <a href={nudge.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-leaf">
                {t("pastor.ask.whatsapp")}
              </a>
            </p>
          ) : null}
          {note ? <p className="mt-2 text-base text-ink/80">{note}</p> : null}
        </>
      )}
      {data.questions.length ? (
        <ol className="mt-5 space-y-4 border-l-2 border-sage pl-4">
          {data.questions.map((question) => (
            <li key={question.id}>
              <p className="text-xs font-semibold uppercase tracking-widest text-leaf">
                {t("pastor.ask.asked", { date: when(question.createdAt), mentor: question.former ? t("pastor.ask.formerMentor") : question.mentorName })}
              </p>
              <Folded text={question.body} className="mt-1 text-lg" />
              {question.status === "answered" ? (
                <>
                  <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-leaf">{t("pastor.ask.answer", { date: when(question.answeredAt ?? question.createdAt) })}
                    {question.editedAt ? ` · ${t("pastor.ask.edited")}` : ""}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-lg">{question.answer}</p>
                </>
              ) : (
                <p className="mt-1 text-sm text-ink/60">{question.former ? t("pastor.ask.ended") : t("pastor.ask.waiting")}</p>
              )}
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
