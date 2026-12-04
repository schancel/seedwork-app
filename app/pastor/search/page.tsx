"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { placeLabel, prettyWhen, spoken } from "@/lib/domain";
import { topicById } from "@/lib/topics";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useEffect, useState } from "react";

type Hit = { id: string; text?: string; name?: string; summary?: string; title?: string; folder?: string; topicId?: string; where?: string; when?: string };

export default function SearchPage() {
  return <PastorFrame>{(id) => <Search churchId={id} />}</PastorFrame>;
}

function Search({ churchId }: { churchId: string }) {
  const { ready } = useChurch(churchId);
  const [q, setQ] = useState("");
  const [voices, setVoices] = useState<Hit[]>([]);
  const [seeds, setSeeds] = useState<Hit[]>([]);
  const [playbook, setPlaybook] = useState<Hit[]>([]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search).get("q");
    if (params) setQ(params);
  }, []);

  useEffect(() => {
    if (!q.trim()) {
      setVoices([]);
      setSeeds([]);
      setPlaybook([]);
      return;
    }
    const handle = setTimeout(() => {
      void fetch(`/api/search?churchId=${churchId}&q=${encodeURIComponent(q.trim())}`)
        .then((response) => response.json() as Promise<{ voices: Hit[]; seeds: Hit[]; playbook: Hit[] }>)
        .then((data: { voices: Hit[]; seeds: Hit[]; playbook: Hit[] }) => {
          setVoices(data.voices);
          setSeeds(data.seeds);
          setPlaybook(data.playbook);
        });
    }, 120);
    return () => clearTimeout(handle);
  }, [q, churchId]);

  if (!ready) return <main className="min-h-[40vh]" />;
  const empty = q.trim() && !voices.length && !seeds.length && !playbook.length;
  return (
    <main className="mx-auto max-w-[45rem] px-5 py-8 md:px-8">
      <h1 className="text-5xl font-semibold tracking-tight">Search</h1>
      <p className="mt-3 text-xl text-ink/80">Voices, seeds, and the playbook, in one index.</p>
      <input
        className="mt-8 w-full rounded-full border border-line bg-white px-5 py-4 text-lg shadow-card"
        placeholder="Try sewage, ambulance, or water"
        value={q}
        onChange={(event) => setQ(event.target.value)}
        aria-label="Search"
      />
      {empty ? <p className="mt-8 text-lg">Nothing matched that.</p> : null}
      <Group
        title="Voices"
        query={q}
        rows={voices
          .map((row) => ({
            id: row.id,
            title: spoken(row.text ?? ""),
            meta: [topicById(row.topicId || "water").title, placeLabel(row.where), prettyWhen(row.when)].filter(Boolean).join(" · "),
          }))
          .filter((row) => hits(row.title, q))}
      />
      <Group
        title="Seeds"
        query={q}
        rows={seeds
          .map((row) => ({ id: row.id, title: row.name ?? "", meta: row.summary, href: `/pastor/seed/${row.id}` }))
          .filter((row) => hits(`${row.title} ${row.meta ?? ""}`, q))}
      />
      <Group
        title="Playbook"
        query={q}
        rows={playbook
          .map((row) => ({ id: row.id, title: row.title ?? "", meta: row.text }))
          .filter((row) => hits(`${row.title} ${row.meta ?? ""}`, q) && !/^id:/i.test(row.title))}
      />
    </main>
  );
}

function hits(text: string, query: string): boolean {
  return query.trim().length > 0 && text.toLowerCase().includes(query.trim().toLowerCase());
}

function Mark({ text, query }: { text: string; query: string }) {
  const needle = query.trim();
  if (!needle) return <>{text}</>;
  const parts = text.split(new RegExp(`(${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig"));
  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === needle.toLowerCase() ? (
          <mark key={index} className="bg-sage text-ink">
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

function Group({ title, query, rows }: { title: string; query: string; rows: { id: string; title: string; meta?: string; href?: string }[] }) {
  if (!rows.length) return null;
  return (
    <section className="mt-8">
      <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">
        {title} · {rows.length}
      </h2>
      <ul className="mt-3 space-y-2">
        {rows.map((row) => {
          const body = (
            <>
              <span className="block font-semibold">
                <Mark text={row.title} query={query} />
              </span>
              {row.meta ? (
                <span className="mt-1 block text-sm text-ink/70">
                  <Mark text={row.meta} query={query} />
                </span>
              ) : null}
            </>
          );
          return (
            <li key={row.id} className="rounded-2xl bg-white px-4 py-3 shadow-card">
              {row.href ? <Link href={row.href}>{body}</Link> : body}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
