"use client";

import { pareto, percent, placeCluster, knownPlaces, type CauseRow } from "@/lib/cause-core";
import { groupedQuotes, isClosed, spoken, type Cause, type Church, type Voice } from "@/lib/domain";
import { topicTitle } from "@/lib/format";
import { useI18n } from "@/lib/i18n/client";
import { topicById } from "@/lib/topics";
import Link from "next/link";
import { useState } from "react";

/** How many possible causes show before "Show all". */
const FIRST = 3;

type CauseResponse = { church?: Church; outcome?: "proposed" | "existing" | "none"; warn?: boolean; causeId?: string };

/** POST /api/cause; the steward gets the saved church back. */
export async function causeOp(churchId: string, op: string, extra: Record<string, unknown>): Promise<{ ok: boolean; status: number; data: CauseResponse | null }> {
  const response = await fetch("/api/cause", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ churchId, op, ...extra }),
  }).catch(() => null);
  const data = response ? ((await response.json().catch(() => null)) as CauseResponse | null) : null;
  return { ok: Boolean(response?.ok), status: response?.status ?? 0, data };
}

function workFor(church: Church, causeId: string) {
  return church.seeds.find((seed) => seed.causeId === causeId && seed.stage !== "harvest" && !isClosed(seed));
}

/**
 * The Listening card (C9–C11): likely causes the pastor confirmed, ranked, with the share of the
 * last 30 days they explain; then possible shared causes to check, each confirmed or rejected in
 * one tap; then places the brain can look at. Everything inline: no dialogs.
 */
export function CauseCard({ church, setChurch }: { church: Church; setChurch: (church: Church) => void }) {
  const { t, date } = useI18n();
  const [all, setAll] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ place: string; text: string } | null>(null);
  const [error, setError] = useState(false);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [place, setPlace] = useState("");
  const [nameError, setNameError] = useState("");
  const [warned, setWarned] = useState(false);
  const now = Date.now();
  const view = pareto(church, now);
  const proposed = all ? view.proposed : view.proposed.slice(0, FIRST);

  async function run(key: string, op: string, extra: Record<string, unknown>) {
    setBusy(key);
    setError(false);
    const result = await causeOp(church.id, op, extra);
    setBusy(null);
    if (result.data?.church) setChurch(result.data.church);
    else setError(true);
    return result;
  }

  async function look(at: string) {
    setNote(null);
    const result = await run(`look-${at}`, "reason", { place: at });
    if (result.data?.church) setNote({ place: at, text: result.data.outcome === "none" ? t("pastor.causes.none") : t("pastor.causes.found") });
  }

  async function create() {
    setNameError("");
    setWarned(false);
    const result = await causeOp(church.id, "create", { name, place });
    if (result.data?.church) {
      setChurch(result.data.church);
      setWarned(Boolean(result.data.warn));
      setName("");
      setPlace("");
      if (!result.data.warn) setNaming(false);
      return;
    }
    setNameError(result.status === 400 ? t("errors.causePlace") : t("pastor.causes.failed"));
  }

  /* Places with at least two reports in the last 30 days: the brain can look across their topics. */
  const places = knownPlaces(church)
    .map((at) => ({ at, count: placeCluster(church, at, now).length }))
    .filter((item) => item.count >= 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  /* The SIMULATED tag sits at the start of the headline, so it costs no extra line on a phone. */
  const tag = church.simulated ? <span className="mr-2 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 align-middle text-xs font-semibold uppercase tracking-wide text-amber-900">{t("pastor.causes.simulatedTag")}</span> : null;
  const chips = (row: CauseRow) => row.byTopic.map((item) => `${topicTitle(topicById(item.topicId), t)} ${item.count}`).join(" · ");

  return (
    <section className="rise mt-4 rounded-3xl bg-white p-5 shadow-card md:mt-6 md:p-6" aria-labelledby="causes-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="causes-title" className="text-sm font-semibold uppercase tracking-widest text-leaf">
          {t("pastor.causes.title")}
        </h2>
      </div>
      {view.confirmed.length ? (
        <>
          <p className="mt-2 text-xl font-semibold leading-snug">{tag}{t("pastor.causes.headline", { count: view.confirmed.length, percent: percent(view.share) })}</p>
          <ol className="mt-3 space-y-3">
            {view.confirmed.map((row) => {
              const work = workFor(church, row.cause.id);
              return (
                <li key={row.cause.id} className="border-l-2 border-leaf pl-3">
                  <p className="break-words text-lg font-semibold">{row.cause.name}</p>
                  <p className="text-sm text-ink/70">
                    {t("pastor.voices.recent", { count: row.count })}
                    {row.cause.healthRisk ? <span className="ml-2 rounded-full bg-sage px-2 py-0.5 font-semibold text-ink">{t("pastor.causes.healthRisk")}</span> : null}
                  </p>
                  {row.byTopic.length ? <p className="text-sm text-ink/60">{chips(row)}</p> : null}
                  {work ? (
                    <Link href={`/pastor/seed/${work.id}`} className="tap text-sm font-semibold text-leaf">
                      {t("pastor.causes.open")}
                    </Link>
                  ) : (
                    <Link href={`/pastor/plant?cause=${row.cause.id}`} className="mt-1 inline-flex min-h-11 items-center rounded-full bg-leaf px-4 text-sm font-semibold text-white">
                      {t("pastor.causes.start")}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      ) : (
        <p className="mt-1 text-lg leading-snug">{tag}{t("pastor.causes.empty")}</p>
      )}

      {view.proposed.length ? (
        <div className="mt-3">
          <h3 className="text-base font-semibold">{t("pastor.causes.possibleTitle")}</h3>
          <ul className="mt-1 space-y-4">
            {proposed.map((row) => (
              <Possible key={row.cause.id} row={row} chips={chips(row)} busy={busy} date={date} onDecide={(op) => void run(`${op}-${row.cause.id}`, op, { causeId: row.cause.id })} />
            ))}
          </ul>
          {view.proposed.length > FIRST ? (
            <button type="button" className="tap mt-2 text-sm font-semibold text-leaf" aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? t("pastor.voices.fewer") : t("pastor.causes.showAll", { count: view.proposed.length })}
            </button>
          ) : null}
        </div>
      ) : null}

      {places.length ? (
        <div className="mt-5">
          <h3 className="text-base font-semibold">{t("pastor.causes.lookTitle")}</h3>
          <p className="text-sm text-ink/70">{t("pastor.causes.lookLine")}</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {places.map((item) => (
              <li key={item.at}>
                <button
                  type="button"
                  disabled={busy !== null}
                  className="min-h-11 rounded-full border border-line px-4 text-left text-sm font-semibold text-leaf disabled:opacity-50"
                  onClick={() => void look(item.at)}
                >
                  {busy === `look-${item.at}` ? t("pastor.causes.looking") : t("pastor.causes.look", { place: item.at })}
                  <span className="ml-1 font-normal text-ink/60">{item.count}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {note ? (
        <p className="mt-3 text-base" role="status">
          {note.place}: {note.text}
        </p>
      ) : null}
      {error ? (
        <p className="mt-3 text-base" role="status">
          {t("pastor.causes.failed")}
        </p>
      ) : null}

      {church.simulated ? <p className="mt-4 text-sm text-ink/60">{t("pastor.causes.simulated")}</p> : null}
      <div className="mt-4">
        {naming ? (
          <div className="rounded-2xl bg-sage/40 p-4">
            <label className="block text-sm font-semibold">
              {t("pastor.causes.nameLabel")}
              <input className="mt-1 w-full rounded-2xl border border-line bg-white px-4 py-3 text-lg font-normal" value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="mt-3 block text-sm font-semibold">
              {t("pastor.causes.placeLabel")}
              <input className="mt-1 w-full rounded-2xl border border-line bg-white px-4 py-3 text-lg font-normal" value={place} onChange={(event) => setPlace(event.target.value)} />
            </label>
            {nameError ? <p className="mt-2 text-base" role="alert">{nameError}</p> : null}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <button type="button" disabled={!name.trim() || !place.trim()} className="min-h-12 rounded-full bg-leaf px-5 font-semibold text-white disabled:opacity-40" onClick={() => void create()}>
                {t("pastor.causes.save")}
              </button>
              <button type="button" className="tap text-sm font-semibold text-leaf" onClick={() => setNaming(false)}>
                {t("pastor.goal.cancel")}
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="tap text-sm font-semibold text-leaf" onClick={() => setNaming(true)}>
            {t("pastor.causes.nameOwn")}
          </button>
        )}
        {warned ? (
          <p className="mt-2 text-base" role="status">
            {t("pastor.causes.warn")}
          </p>
        ) : null}
      </div>
    </section>
  );
}

function Possible({
  row,
  chips,
  busy,
  date,
  onDecide,
}: {
  row: CauseRow;
  chips: string;
  busy: string | null;
  date: (at: number, style: "dayMonthYear") => string;
  onDecide: (op: "confirm" | "reject") => void;
}) {
  const { t } = useI18n();
  const cause: Cause = row.cause;
  const quotes = groupedQuotes([...row.voices].sort((a: Voice, b: Voice) => b.createdAt - a.createdAt), 2);
  return (
    <li className="border-l-2 border-sage pl-3" data-cause={cause.id}>
      <p className="break-words text-lg font-semibold leading-snug">{cause.name}</p>
      <p className="text-sm text-ink/70">
        {t("pastor.causes.reports", { count: row.count })}
        {chips ? ` · ${chips}` : ""}
        {cause.healthRisk ? <span className="ml-2 rounded-full bg-sage px-2 py-0.5 font-semibold text-ink">{t("pastor.causes.healthRisk")}</span> : null}
      </p>
      {quotes.length ? (
        <ul className="mt-1 space-y-0.5 text-base leading-snug text-ink/90">
          {quotes.map(({ voice }) => (
            <li key={voice.id} className="break-words">“{spoken(voice.text)}”</li>
          ))}
        </ul>
      ) : null}
      {cause.reasoning ? <p className="mt-1 text-sm text-ink/70">{cause.reasoning}</p> : null}
      {cause.confidence === "likely-if-checked" ? <p className="mt-1 text-sm text-ink/70">{t("pastor.causes.likelyIfChecked")}</p> : null}
      {cause.howToCheck ? <p className="mt-1 text-sm text-ink/70">{t("pastor.causes.check", { text: cause.howToCheck })}</p> : null}
      {cause.evidence?.length ? (
        <div className="mt-1 text-sm">
          <span className="text-ink/70">{t("pastor.causes.news")}</span>
          <ul className="space-y-1">
            {cause.evidence.map((item) => (
              <li key={item.url} className="break-words">
                <a href={item.url} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-leaf underline">
                  {item.headline}
                </a>
                <span className="text-ink/60">
                  {" "}
                  · {item.source}
                  {item.date && !Number.isNaN(Date.parse(item.date)) ? ` · ${date(Date.parse(item.date), "dayMonthYear")}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" disabled={busy !== null} className="min-h-12 rounded-full bg-leaf px-5 font-semibold text-white disabled:opacity-50" onClick={() => onDecide("confirm")}>
          {t("pastor.causes.yes")}
        </button>
        <button type="button" disabled={busy !== null} className="tap min-h-12 px-2 text-sm font-semibold text-leaf disabled:opacity-50" onClick={() => onDecide("reject")}>
          {t("pastor.causes.no")}
        </button>
      </div>
    </li>
  );
}
