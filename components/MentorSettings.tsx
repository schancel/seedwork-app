"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type MentorLink = { id: string; status: "invited" | "active"; mentorName: string | null; shareDetail: boolean; createdAt: number };

async function post(body: unknown): Promise<{ ok: boolean; data: { links?: MentorLink[]; code?: string; error?: string } }> {
  try {
    const response = await fetch("/api/steward/mentors", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { ok: response.ok, data: (await response.json().catch(() => ({}))) as { links?: MentorLink[]; code?: string } };
  } catch {
    return { ok: false, data: {} };
  }
}

/** Steward settings: invite a mentor with a one-time code, share detail, or remove them. */
export function MentorSettings() {
  const [links, setLinks] = useState<MentorLink[] | null>(null);
  const [code, setCode] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    void fetch("/api/steward/mentors", { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<{ links: MentorLink[] }>) : { links: [] }))
      .then((data) => setLinks(data.links))
      .catch(() => setLinks([]));
  }, []);

  async function run(body: unknown, after?: (data: { code?: string }) => void) {
    setNote("");
    const { ok, data } = await post(body);
    if (!ok) {
      setNote("That did not save. Try again.");
      return;
    }
    if (data.links) setLinks(data.links);
    after?.(data);
  }

  const origin = typeof window === "undefined" ? "" : window.location.origin;

  return (
    <>
      <h2 className="mt-10 text-2xl font-semibold">Mentor</h2>
      <p className="mt-2 text-lg">A mentor sees your church's totals, never neighbours' words. You can ask them about a seed.</p>
      <ul className="mt-4 grid gap-3">
        {(links ?? []).map((link) => (
          <li key={link.id} className="rounded-3xl bg-white p-4 shadow-card">
            <p className="text-lg font-semibold">{link.status === "active" ? link.mentorName : "Invite not used yet"}</p>
            {link.status === "active" ? (
              <label className="mt-2 flex min-h-11 items-start gap-3 py-2 text-base">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-leaf" checked={link.shareDetail} onChange={(event) => void run({ op: "share", linkId: link.id, shareDetail: event.target.checked })} />
                Share the seed list (names, goals, milestones, history)
              </label>
            ) : null}
            {removing === link.id ? (
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <span className="text-base">{link.status === "active" ? "Remove this mentor? Their questions close." : "Cancel this invite?"}</span>
                <button type="button" className="min-h-11 rounded-full bg-clay px-4 text-sm font-semibold text-white" onClick={() => void run({ op: "remove", linkId: link.id }, () => setRemoving(null))}>
                  {link.status === "active" ? "Remove" : "Cancel invite"}
                </button>
                <button type="button" className="tap text-sm font-semibold text-leaf" onClick={() => setRemoving(null)}>
                  Keep
                </button>
              </div>
            ) : (
              <button type="button" className="tap mt-2 text-sm font-semibold text-clay" onClick={() => setRemoving(link.id)}>
                {link.status === "active" ? "Remove" : "Cancel invite"}
              </button>
            )}
          </li>
        ))}
      </ul>
      <button type="button" className="mt-4 min-h-12 rounded-full bg-leaf px-5 font-semibold text-white" onClick={() => void run({ op: "invite" }, (data) => setCode(data.code ?? ""))}>
        Invite a mentor
      </button>
      {code ? (
        <div className="mt-4 rounded-3xl bg-white p-5 shadow-card">
          <p className="whitespace-nowrap text-2xl font-semibold tracking-widest sm:text-3xl">{code}</p>
          <p className="mt-2 text-base text-ink/80">
            Give this code to your mentor. They sign in at {origin}/mentor and enter it. It works once, for 7 days, and is shown only now.
          </p>
          <button type="button" className="tap mt-2 text-sm font-semibold text-leaf" onClick={() => setCode("")}>
            Done
          </button>
        </div>
      ) : null}
      {note ? <p className="mt-2 text-base text-ink/80">{note}</p> : null}
      <Link href="/mentor/lessons" className="tap mt-4 block text-sm font-semibold text-leaf">
        Kept answers
      </Link>
    </>
  );
}
