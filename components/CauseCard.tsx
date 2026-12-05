"use client";

import { causeText, healthRisk, knownPlaces, LOOK_MESSAGES, pareto, percent, placeCluster, causeTopicDefault, placeShapeOk, suburbOf, type CauseRow, type LookOutcome } from "@/lib/cause-core";
import { groupedQuotes, spoken, type Cause, type Church, type Voice } from "@/lib/domain";
import { topicTitle } from "@/lib/format";
import { useI18n } from "@/lib/i18n/client";
import type { T } from "@/lib/i18n";
import { topicById } from "@/lib/topics";
import { causeWork } from "@/lib/voice-receipt";
import { raisedBy } from "@/lib/seed-facts";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/** How many possible causes show before "Show all". */
const FIRST = 3;

type CauseResponse = { church?: Church; outcome?: LookOutcome; causeId?: string; error?: string; code?: string };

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

/** The cause's name and how-to-check in the reader's language (catalogue drafts for sn and nd). */
export function useCauseText() {
  const { t, locale } = useI18n();
  return (cause: Pick<Cause, "name" | "place" | "howToCheck" | "local">) => causeText(cause, locale, (vars) => t("pastor.causes.nameFor", vars));
}

/** After any change on the card: what it says, the row to focus (or the status line), and an Undo. */
type Status = { text: string; focus: string; undo?: { op: string; extra: Record<string, unknown> } };

/**
 * The Listening card (C9–C11): likely causes the pastor confirmed, ranked, with the share of the
 * last 30 days they explain; then possible shared causes to check, each confirmed or rejected in
 * one tap; then places the brain can look at. Everything inline: no dialogs. Every count is
 * causeCounts over the last 30 days (lib/cause-core), so a row does not change window when confirmed.
 * After every operation focus moves to the changed row or to the status line (round 3, M3).
 */
export function CauseCard({ church, setChurch }: { church: Church; setChurch: (church: Church) => void }) {
  const { t, date } = useI18n();
  const text = useCauseText();
  const [all, setAll] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [marked, setMarked] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [place, setPlace] = useState("");
  /* The topic is required; until the pastor picks one it follows the place's most-raised topic (round 4, H3). */
  const [topicPick, setTopicPick] = useState("");
  const [nameError, setNameError] = useState("");
  const [focusTick, setFocusTick] = useState(0);
  const card = useRef<HTMLElement>(null);
  const now = Date.now();
  const view = pareto(church, now);
  const proposed = all ? view.proposed : view.proposed.slice(0, FIRST);

  /* Focus after the re-render that shows the change: the row in its new place, else the status line. */
  useEffect(() => {
    if (!focusTick || !status) return;
    const root = card.current;
    const target = root?.querySelector<HTMLElement>(`[data-focus="${status.focus}"]`) ?? root?.querySelector<HTMLElement>('[data-focus="status"]');
    if (!target) return;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "center" });
  }, [focusTick, status]);

  function say(next: Status) {
    setStatus(next);
    setFocusTick((tick) => tick + 1);
  }

  async function run(key: string, op: string, extra: Record<string, unknown>) {
    setBusy(key);
    setError(false);
    const result = await causeOp(church.id, op, extra);
    setBusy(null);
    if (result.data?.church) setChurch(result.data.church);
    else setError(true);
    return result;
  }

  async function decide(row: CauseRow, op: "confirm" | "reject") {
    const label = text(row.cause).name;
    const result = await run(`${op}-${row.cause.id}`, op, { causeId: row.cause.id });
    if (!result.data?.church) return;
    setMarked(op === "confirm" ? row.cause.id : null);
    say({
      text: t(op === "confirm" ? "pastor.causes.confirmed" : "pastor.causes.rejected", { name: label }),
      focus: op === "confirm" ? `cause-${row.cause.id}` : "status",
      undo: { op: "undo", extra: { causeId: row.cause.id } },
    });
  }

  async function undo(current: Status) {
    if (!current.undo) return;
    const id = String(current.undo.extra.causeId ?? "");
    const cause = church.causes?.find((item) => item.id === id);
    const result = await run(`undo-${id}`, current.undo.op, current.undo.extra);
    if (!result.data?.church) return;
    setMarked(id);
    setAll(true);
    say({ text: t("pastor.causes.undone", { name: cause ? text(cause).name : "" }), focus: `cause-${id}` });
  }

  async function look(at: string) {
    setStatus(null);
    setMarked(null);
    const result = await run(`look-${at}`, "reason", { place: at });
    const fresh = result.data?.church;
    if (!fresh) return;
    const outcome: LookOutcome = result.data?.outcome ?? "none";
    const cause = result.data?.causeId ? fresh.causes?.find((item) => item.id === result.data?.causeId) : undefined;
    if (cause && outcome !== "none") {
      /* The row it names is shown (opening "Show all" if it sits behind it), marked and focused. */
      setMarked(cause.id);
      if (cause.status === "proposed") setAll(true);
    }
    say({ text: `${at}: ${t(LOOK_MESSAGES[outcome], { name: cause ? text(cause).name : "" })}`, focus: cause && outcome !== "none" ? `cause-${cause.id}` : "status" });
  }

  async function create() {
    setNameError("");
    const result = await causeOp(church.id, "create", { name, place, topicId: topic });
    if (result.data?.church) {
      setChurch(result.data.church);
      setName("");
      setPlace("");
      setTopicPick("");
      setNaming(false);
      const id = result.data.causeId ?? "";
      const made = result.data.church.causes?.find((item) => item.id === id);
      setMarked(id);
      say({ text: t("pastor.causes.confirmed", { name: made ? text(made).name : name }), focus: `cause-${id}`, undo: { op: "undo", extra: { causeId: id } } });
      return;
    }
    /* The server says why, in the reader's language (errors.causeBlame, errors.causePlace…). */
    setNameError(result.status === 400 && result.data?.error ? result.data.error : t("pastor.causes.failed"));
  }

  const placeDefault = placeShapeOk(place) ? causeTopicDefault(church, name, suburbOf(place)) : undefined;
  const topic = topicPick || placeDefault || "";

  /* Places with at least two reports in the last 30 days: the brain can look across their topics. */
  const places = knownPlaces(church)
    .map((at) => ({ at, count: raisedBy(placeCluster(church, at, now)) }))
    .filter((item) => item.count >= 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  /* The SIMULATED tag sits at the start of the headline, so it costs no extra line on a phone. */
  const tag = church.simulated ? <span className="mr-2 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 align-middle text-xs font-semibold uppercase tracking-wide text-amber-900">{t("pastor.causes.simulatedTag")}</span> : null;
  const chips = (row: CauseRow) => row.byTopic.map((item) => `${topicTitle(topicById(item.topicId), t)} ${item.count}`).join(" · ");
  const ring = (id: string) => (marked === id ? " rounded-xl bg-sage/40 ring-2 ring-leaf" : "");

  return (
    <section ref={card} className="rise mt-4 rounded-3xl bg-white p-5 shadow-card md:mt-6 md:p-6" aria-labelledby="causes-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="causes-title" className="text-sm font-semibold uppercase tracking-widest text-leaf">
          {t("pastor.causes.title")}
        </h2>
      </div>
      {view.confirmed.length ? (
        <>
          <p className="mt-2 text-xl font-semibold leading-snug">{tag}{t("pastor.causes.headline", { count: view.likely, percent: percent(view.share) })}</p>
          <ol className="mt-3 space-y-3">
            {view.confirmed.map((row) => {
              const work = causeWork(church, row.cause, now);
              const shown = text(row.cause);
              return (
                <li key={row.cause.id} data-cause={row.cause.id} data-focus={`cause-${row.cause.id}`} tabIndex={-1} className={`scroll-mt-24 border-l-2 border-leaf pl-3 outline-none focus-visible:ring-2 focus-visible:ring-leaf${ring(row.cause.id)}`}>
                  <p className="break-words text-lg font-semibold">{shown.name}</p>
                  <p className="text-sm text-ink/70">
                    {t("pastor.voices.recent", { count: row.count })}
                    {healthRisk(row.cause) ? <span className="ml-2 rounded-full bg-sage px-2 py-0.5 font-semibold text-ink">{t("pastor.causes.healthRisk")}</span> : null}
                  </p>
                  {row.byTopic.length ? <p className="text-sm text-ink/60">{chips(row)}</p> : null}
                  {work ? (
                    <Link href={`/pastor/seed/${work.id}`} className="tap break-words text-sm font-semibold text-leaf">
                      {t("pastor.causes.open", { name: work.name })}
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

      {status ? (
        <p data-focus="status" tabIndex={-1} className="mt-3 scroll-mt-24 rounded-2xl bg-sage/40 px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-leaf" role="status">
          <span className="break-words">{status.text}</span>
          {status.undo ? (
            <button type="button" disabled={busy !== null} className="tap ml-3 font-semibold text-leaf underline disabled:opacity-50" onClick={() => void undo(status)}>
              {t("pastor.causes.undo")}
            </button>
          ) : null}
        </p>
      ) : null}

      {view.proposed.length ? (
        <div className="mt-3">
          <h3 className="text-base font-semibold">{t("pastor.causes.possibleTitle")}</h3>
          <ul className="mt-1 space-y-4">
            {proposed.map((row) => (
              <Possible key={row.cause.id} row={row} chips={chips(row)} busy={busy} date={date} t={t} shown={text(row.cause)} marked={ring(row.cause.id)} onDecide={(op) => void decide(row, op)} />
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
                  aria-label={t("pastor.causes.lookLabel", { place: item.at, count: item.count })}
                  className="min-h-11 rounded-full border border-line px-4 text-left text-sm font-semibold text-leaf disabled:opacity-50"
                  onClick={() => void look(item.at)}
                >
                  {busy === `look-${item.at}` ? t("pastor.causes.looking") : t("pastor.causes.look", { place: item.at })}
                  <span className="ml-1 font-normal text-ink/60" aria-hidden="true">
                    {item.count}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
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
            <label className="mt-3 block text-sm font-semibold">
              {t("pastor.causes.topicLabel")}
              <select className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-white px-4 py-3 text-lg font-normal" value={topic} onChange={(event) => setTopicPick(event.target.value)}>
                <option value="" disabled>
                  {t("pastor.causes.topicPick")}
                </option>
                {church.topics.map((item) => (
                  <option key={item.id} value={item.id}>
                    {topicTitle(item, t)}
                  </option>
                ))}
              </select>
            </label>
            {nameError ? <p className="mt-2 text-base" role="alert">{nameError}</p> : null}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <button type="button" disabled={!name.trim() || !place.trim() || !topic} className="min-h-12 rounded-full bg-leaf px-5 font-semibold text-white disabled:opacity-40" onClick={() => void create()}>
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
      </div>
    </section>
  );
}

function Possible({
  row,
  chips,
  busy,
  date,
  t,
  shown,
  marked,
  onDecide,
}: {
  row: CauseRow;
  chips: string;
  busy: string | null;
  date: (at: number, style: "dayMonthYear") => string;
  t: T;
  shown: { name: string; howToCheck?: string };
  marked: string;
  onDecide: (op: "confirm" | "reject") => void;
}) {
  const cause: Cause = row.cause;
  const quotes = groupedQuotes([...row.voices].sort((a: Voice, b: Voice) => b.createdAt - a.createdAt), 2);
  return (
    <li className={`scroll-mt-24 border-l-2 border-sage pl-3 outline-none focus-visible:ring-2 focus-visible:ring-leaf${marked}`} data-cause={cause.id} data-focus={`cause-${cause.id}`} tabIndex={-1}>
      <p className="break-words text-lg font-semibold leading-snug">{shown.name}</p>
      <p className="text-sm text-ink/70">
        {t("pastor.voices.recent", { count: row.count })}
        {chips ? ` · ${chips}` : ""}
        {healthRisk(cause) ? <span className="ml-2 rounded-full bg-sage px-2 py-0.5 font-semibold text-ink">{t("pastor.causes.healthRisk")}</span> : null}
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
      {shown.howToCheck ? <p className="mt-1 text-sm text-ink/70">{t("pastor.causes.check", { text: shown.howToCheck })}</p> : null}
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
