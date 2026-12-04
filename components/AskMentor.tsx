"use client";

import { Folded } from "./Folded";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Asked = { id: string; body: string; status: "open" | "answered"; answer: string | null; mentorName: string; former: boolean; includedVoices: boolean; createdAt: number; answeredAt: number | null };
type Data = { mentors: { id: string; name: string }[]; questions: Asked[] };

function when(at: number): string {
  return new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Seed page: ask a linked mentor a question, and read the answers. Inline, no dialog. */
export function AskMentor({ seedId }: { seedId: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [body, setBody] = useState("");
  const [include, setInclude] = useState(false);
  const [mentorId, setMentorId] = useState("");
  const [nudge, setNudge] = useState<{ href: string; mentorId: string } | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`/api/steward/questions?seedId=${encodeURIComponent(seedId)}`, { cache: "no-store" }).catch(() => null);
    if (response?.ok) setData((await response.json()) as Data);
  }, [seedId]);

  useEffect(() => {
    void load();
  }, [load]);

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
        setNote(result.error || "The question did not send. Try again.");
        return;
      }
      setBody("");
      setInclude(false);
      setNudge(result.nudge ? { href: result.nudge, mentorId: to } : null);
      await load();
    } catch {
      setNote("Could not reach Seedwork. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-6 rounded-3xl bg-white p-5 shadow-card">
      <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">Ask your mentor</h2>
      {!data.mentors.length ? (
        <p className="mt-2 text-base">
          No mentor yet.{" "}
          <Link href="/pastor/settings" className="font-semibold text-leaf">
            Invite one in Settings
          </Link>
        </p>
      ) : (
        <>
          <p className="mt-2 text-base text-ink/80">They see the seed, the harvest goal, the milestone and your last three notes.</p>
          {data.mentors.length > 1 ? (
            <label className="mt-3 block text-sm font-semibold">
              Mentor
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
            placeholder="Your question"
            maxLength={2000}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
          <label className="mt-2 flex min-h-11 items-start gap-3 py-2 text-base">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-leaf" checked={include} onChange={(event) => setInclude(event.target.checked)} />
            Include neighbours' words (up to 5, no places or photos)
          </label>
          <button type="button" disabled={busy || !body.trim()} className="mt-3 min-h-12 rounded-full bg-leaf px-5 font-semibold text-white disabled:opacity-40" onClick={() => void ask()}>
            Ask
          </button>
          {nudge && data.mentors.some((mentor) => mentor.id === nudge.mentorId) ? (
            <p className="mt-3 text-base">
              Sent.{" "}
              <a href={nudge.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-leaf">
                Let them know on WhatsApp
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
                {when(question.createdAt)} · You asked {question.mentorName}
              </p>
              <Folded text={question.body} className="mt-1 text-lg" />
              {question.status === "answered" ? (
                <>
                  <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-leaf">{when(question.answeredAt ?? question.createdAt)} · Answer</p>
                  <p className="mt-1 whitespace-pre-wrap text-lg">{question.answer}</p>
                </>
              ) : (
                <p className="mt-1 text-sm text-ink/60">{question.former ? "The link ended before an answer." : "Waiting for an answer."}</p>
              )}
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
