"use client";

import { Loading } from "@/components/Loading";
import { PastorFrame } from "@/components/PastorFrame";
import { placeLabel, prettyWhen, spoken } from "@/lib/domain";
import { topicById } from "@/lib/topics";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { topicTitle } from "@/lib/format";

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
  const { t, locale } = useI18n();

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

  if (!ready) return <Loading />;
  const voiceRows = voices
    .map((row) => ({
      id: row.id,
      title: spoken(row.text ?? ""),
      meta: [topicTitle(topicById(row.topicId || "water"), t), placeLabel(row.where), prettyWhen(row.when, locale)].filter(Boolean).join(" · "),
    }))
    .filter((row) => hits(row.title, q));
  const seedRows = seeds.map((row) => ({ id: row.id, title: row.name ?? "", meta: row.summary, href: `/pastor/seed/${row.id}` })).filter((row) => hits(`${row.title} ${row.meta ?? ""}`, q));
  const playbookRows = playbook.map((row) => ({ id: row.id, title: row.title ?? "", meta: row.text })).filter((row) => hits(`${row.title} ${row.meta ?? ""}`, q) && !/^id:/i.test(row.title));
  /* Empty is judged on the rows shown, not on what the server sent (round 4, L3: every hit was filtered out and nothing was said). */
  const empty = q.trim() && !voiceRows.length && !seedRows.length && !playbookRows.length;
  return (
    <main className="mx-auto max-w-[45rem] px-5 py-8 md:px-8">
      <h1 className="break-words text-5xl font-semibold tracking-tight">{t("pastor.nav.search")}</h1>
      <p className="mt-3 text-xl text-ink/80">{t("pastor.search.line")}</p>
      <input
        className="mt-8 w-full rounded-full border border-line bg-white px-5 py-4 text-lg shadow-card"
        placeholder={t("pastor.search.placeholder")}
        value={q}
        onChange={(event) => setQ(event.target.value)}
        aria-label={t("pastor.nav.search")}
      />
      {empty ? (
        <p className="mt-8 text-lg" role="status">
          {t("pastor.search.empty")}
        </p>
      ) : null}
      <Group title={t("pastor.search.voices")} query={q} rows={voiceRows} />
      <Group title={t("pastor.search.seeds")} query={q} rows={seedRows} />
      <Group title={t("pastor.search.playbook")} query={q} rows={playbookRows} />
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
