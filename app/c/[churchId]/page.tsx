"use client";
import { milestoneLabel } from "@/lib/seed-facts";

import { Logo } from "@/components/Logo";
import { ParishTabs } from "@/components/ParishTabs";
import { Seedling, stageLabel } from "@/components/Seedling";
import type { RoughArea } from "@/lib/area";
import { roughAreaOnce, shrinkImage, submitVoice, type ShrunkPhoto } from "@/lib/client";
import { harvestAt } from "@/lib/domain";
import { jumpTask } from "@/lib/milestones";
import { neighbourGrowing, neighbourWins, type NeighbourHistory, type NeighbourView } from "@/lib/neighbour";
import { areaChoice, latestSince, MEMORY_DAYS, phoneKey, readRemembered, remember, rememberAreaChoice, type Remembered } from "@/lib/neighbour-memory";
import { useArrivalFocus } from "@/lib/focus";
import { useNeighbourView } from "@/lib/use-church";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { T } from "@/lib/i18n";
import { Scripture } from "@/components/Scripture";

type SendError = "photoFailed" | "tooLong" | "sendFailed";
type Receipt = { seedName: string | null; seedId: string | null; others: number; causeOthers?: number; text: string; noArea: boolean };

/** One short label for something that happened on a seed. */
function happenedLabel(entry: NeighbourHistory, t: T): string {
  if (entry.kind === "harvest") return t("voice.fixed");
  if (entry.kind === "fallow") return t("history.fallow");
  if (entry.kind === "woke") return t("history.woke");
  if (entry.kind === "replant") return t("story.replanted");
  return entry.title ? milestoneLabel(entry.title, t.locale) : entry.outcome ? t(`outcome.${entry.outcome}.sentence`) : t("story.step");
}

function SinceYouSpoke({ churchId, church, items }: { churchId: string; church: NeighbourView; items: Remembered[] }) {
  const { t, date } = useI18n();
  const day = (at: number) => date(at, "dayMonthYear");
  return (
    <section className="mt-4 rounded-3xl bg-white p-4 shadow-card" aria-labelledby="since-you-spoke">
      <h2 id="since-you-spoke" className="text-xs font-semibold uppercase tracking-widest text-leaf">
        {t("voice.sinceYouSpoke")}
      </h2>
      <ul className="mt-2 space-y-3">
        {items.map((item) => {
          const seed = item.seedId ? church.seeds.find((entry) => entry.id === item.seedId) : undefined;
          if (!seed) {
            return (
              <li key={item.seedId ?? "heard"} className="text-lg">
                {t("since.heard", { date: day(item.at) })}
              </li>
            );
          }
          const latest = latestSince(seed, item.at);
          return (
            <li key={seed.id}>
              <Link href={`/c/${churchId}/seed/${seed.id}`} className="block">
                <span className="block text-lg font-semibold">{seed.name}</span>
                <span className="block text-base text-ink/80">
                  {latest ? t("since.latest", { title: happenedLabel(latest, t), date: day(latest.at) }) : t("since.nothingNew", { date: day(item.at) })}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-ink/60">{t("since.kept")}</p>
    </section>
  );
}

export default function MyVoicePage() {
  const params = useParams<{ churchId: string }>();
  const churchId = decodeURIComponent(params.churchId);
  const { church, ready, reload } = useNeighbourView(churchId);
  const { t, date } = useI18n();
  const ids = useId();
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<ShrunkPhoto | undefined>();
  const [photoUrl, setPhotoUrl] = useState<string | undefined>();
  const [photoError, setPhotoError] = useState<SendError | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [shareArea, setShareArea] = useState(true);
  const [locating, setLocating] = useState(false);
  const [areaFailed, setAreaFailed] = useState(false);
  const [sendError, setSendError] = useState<SendError | null>(null);
  const [where, setWhere] = useState("");
  const [when, setWhen] = useState("");
  const [result, setResult] = useState<Receipt | null>(null);
  const [sending, setSending] = useState(false);
  const [composing, setComposing] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [memory, setMemory] = useState<Remembered[]>([]);
  const sendingRef = useRef(false);
  const composeHeading = useArrivalFocus(composing && !result && !dropping);
  const receiptHeading = useArrivalFocus(result);

  /* Ticked by default; once unticked on this phone it stays unticked. */
  useEffect(() => {
    setShareArea(areaChoice());
  }, []);

  useEffect(() => {
    if (!photoUrl) return;
    return () => URL.revokeObjectURL(photoUrl);
  }, [photoUrl]);

  useEffect(() => {
    const saved = readRemembered(churchId);
    if (saved.length) {
      setMemory(saved);
      return;
    }
    if (new URLSearchParams(window.location.search).get("returning") === "1") {
      /* The demo of a neighbour coming back: they spoke into the sewer seed almost a month ago. */
      setMemory(remember(churchId, { seedId: "hcc-2026-35-sewage", seedName: "Budiriro sewer burst", at: Date.now() - (MEMORY_DAYS - 1) * 86400000 }));
    }
  }, [churchId]);

  if (!ready) return <main className="min-h-dvh bg-sand" />;
  if (!church) {
    return (
      <main className="mx-auto max-w-md px-5 py-16">
        <h1 className="text-3xl font-semibold">{t("voice.notOpen")}</h1>
        <Link href="/" className="tap mt-6 inline-block font-semibold text-leaf">
          {t("voice.tryAnother")}
        </Link>
      </main>
    );
  }

  const growing = neighbourGrowing(church);
  const wins = neighbourWins(church).slice(0, 4);

  function clearPhoto() {
    setPhoto(undefined);
    setPhotoUrl(undefined);
  }

  async function pickPhoto(file: File) {
    clearPhoto();
    setPhotoError(null);
    setSendError(null);
    setPreparing(true);
    const shrunk = await shrinkImage(file);
    setPreparing(false);
    if (!shrunk) {
      setPhotoError("photoFailed");
      return;
    }
    setPhoto(shrunk);
    setPhotoUrl(URL.createObjectURL(shrunk.blob));
  }

  async function send() {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setSendError(null);
    /* The rough area is asked for only now, when the neighbour sends, and only if the box is still ticked. */
    let area: RoughArea | null = null;
    if (shareArea) {
      setLocating(true);
      area = await roughAreaOnce();
      setLocating(false);
      setAreaFailed(!area);
    }
    const words = text.trim();
    const sent = await submitVoice({
      churchId,
      text: words,
      photo: photo?.bytes,
      photoType: photo?.type ?? "",
      where,
      when,
      area: area ?? undefined,
      phoneKey: phoneKey(),
    });
    if (!sent.ok) {
      setSendError(sent.status === 415 ? "photoFailed" : sent.status === 413 ? "tooLong" : "sendFailed");
      setSending(false);
      sendingRef.current = false;
      return;
    }
    const next: Receipt = {
      seedName: sent.data.seedName || null,
      seedId: sent.data.seedId || null,
      others: sent.data.others,
      causeOthers: sent.data.causeOthers,
      text: words,
      noArea: shareArea && !area,
    };
    setMemory(remember(churchId, { seedId: next.seedId, seedName: next.seedName, at: Date.now() }));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setResult(next);
      setDropping(false);
    } else {
      setDropping(true);
      window.setTimeout(() => {
        setDropping(false);
        setResult(next);
      }, 1100);
    }
    setSending(false);
    await reload();
  }

  const home = !composing && !dropping && !result;
  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-36 pt-6">
      <div className="flex items-center gap-3">
        <Logo size={40} />
        <p className="text-lg font-semibold leading-tight">{church.name}</p>
      </div>
      {home ? (
        <>
          <h1 className="mt-4 text-xl font-semibold leading-snug">{t("voice.together")}</h1>
          <button type="button" className="mt-4 min-h-16 w-full rounded-full bg-leaf px-4 text-lg font-semibold text-white" onClick={() => setComposing(true)}>
            {t("voice.ask")}
          </button>
          <p className="mt-3 text-base text-ink/70">{t("voice.raise")}</p>
          <p className="mt-2 text-sm text-ink/70">{t("voice.privacy")}</p>
          <p className="mt-1 text-sm text-ink/70">{t("voice.nothingToPay")}</p>
          <p className="mt-2 text-base">{t("voice.spoken", { count: church.voiceTotal })}</p>
        </>
      ) : null}
      {home && memory.length ? <SinceYouSpoke churchId={churchId} church={church} items={memory} /> : null}
      {dropping ? (
        <div className="mt-8 flex flex-col items-center">
          <span className="drop-voice h-4 w-4 rounded-full bg-leaf" />
          <p className="mt-4 text-lg" role="status">
            {t("voice.joining")}
          </p>
          <button type="button" className="tap mt-4 text-sm font-semibold text-leaf" onClick={() => setDropping(false)}>
            {t("voice.skip")}
          </button>
        </div>
      ) : null}
      {home ? (
        <section className="mt-4">
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
            {growing.map((seed) => (
              <li key={seed.id}>
                <Link
                  href={`/c/${churchId}/seed/${seed.id}`}
                  aria-label={t("voice.tileAria", { name: seed.name, stage: stageLabel(seed.stage, t) })}
                  className="flex h-full flex-col items-center rounded-3xl bg-white p-2 text-center shadow-card"
                >
                  <Seedling stage={seed.stage} size={64} />
                  <span className="mt-1 line-clamp-3 break-words text-xs font-semibold">{seed.name}</span>
                  {jumpTask(seed) ? <span className="mt-1 text-xs font-semibold text-leaf">{t("voice.jumpIn")}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
          {wins.length ? (
            <>
              <h2 className="mt-4 text-xs font-semibold uppercase tracking-widest text-leaf">{t("voice.fixed")}</h2>
              <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
                {wins.map((seed) => (
                  <li key={seed.id}>
                    <Link
                      href={`/c/${churchId}/seed/${seed.id}`}
                      aria-label={t("voice.tileAria", { name: seed.name, stage: t("seed.fixedOn", { date: date(harvestAt(seed), "monthYear") }) })}
                      className="flex flex-col items-center"
                    >
                      <Seedling stage="harvest" size={56} />
                      <span className="mt-1 line-clamp-3 break-words text-center text-xs">{seed.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
      ) : null}
      {!result && composing && !dropping ? (
        <section className="mt-4 rounded-3xl bg-white p-5 shadow-card">
          <h1 ref={composeHeading} tabIndex={-1} className="scroll-mt-4 text-3xl font-semibold tracking-tight">
            {t("voice.ask")}
          </h1>
          <label htmlFor={`${ids}-text`} className="mt-4 block text-base font-semibold">
            {t("voice.whatsWrong")}
          </label>
          <textarea
            id={`${ids}-text`}
            rows={2}
            className="mt-1 w-full rounded-2xl border border-line px-3 py-3 text-lg"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-full bg-sage px-5 font-semibold">
              <span aria-hidden="true">{photo ? t("voice.changePhoto") : t("voice.addPhoto")}</span>
              <input
                className="sr-only"
                type="file"
                accept="image/*"
                capture="environment"
                aria-label={photo ? t("voice.changePhoto") : t("voice.addPhoto")}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void pickPhoto(file);
                }}
              />
            </label>
            <span className="text-sm text-ink/50">{t("voice.optional")}</span>
            {photo && photoUrl ? (
              <div className="relative h-20 w-20">
                <img src={photoUrl} alt="" className="h-20 w-20 rounded-2xl object-cover" />
                <button type="button" aria-label={t("voice.removePhoto")} className="tap absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg shadow-card" onClick={clearPhoto}>
                  ×
                </button>
              </div>
            ) : null}
          </div>
          {preparing ? (
            <p className="mt-3 text-sm text-ink/60" role="status">
              {t("voice.preparing")}
            </p>
          ) : null}
          {photoError ? (
            <p className="mt-3 rounded-2xl bg-sand px-3 py-2 text-sm" role="alert">
              {t(`voice.${photoError}`)}
            </p>
          ) : null}
          <div className="mt-4 grid gap-3">
            <div>
              <label className="text-base font-semibold">
                {t("voice.where")} <span className="font-normal text-ink/50">{t("voice.optional")}</span>
                <input className="mt-1 w-full rounded-2xl border border-line px-3 py-3 font-normal" placeholder={t("voice.wherePlaceholder")} aria-describedby={`${ids}-where`} value={where} onChange={(event) => setWhere(event.target.value)} />
              </label>
              <p id={`${ids}-where`} className="mt-1 text-sm text-ink/60">
                {t("voice.whereHelp")}
              </p>
            </div>
            <label className="text-base font-semibold">
              {t("voice.when")} <span className="font-normal text-ink/50">{t("voice.optional")}</span>
              <input className="mt-1 w-full rounded-2xl border border-line px-3 py-3 font-normal" value={when} onChange={(event) => setWhen(event.target.value)} />
            </label>
            <label className="flex min-h-12 items-start gap-3 text-base">
              <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-leaf" checked={shareArea}
                onChange={(event) => {
                  setShareArea(event.target.checked);
                  rememberAreaChoice(event.target.checked);
                }}
              />
              <span>
                <span className="font-semibold">{t("voice.addArea")}</span>
                <span className="block text-sm text-ink/70">{t("voice.areaBeside")}</span>
              </span>
            </label>
          </div>
          {locating ? (
            <p className="mt-3 text-sm text-ink/60" role="status">
              {t("voice.area.finding")}
            </p>
          ) : null}
          {sendError ? (
            <p className="mt-4 rounded-2xl bg-sand px-3 py-2 text-sm" role="alert">
              {t(`voice.${sendError}`)}
            </p>
          ) : null}
          <button type="button" disabled={sending || preparing || (!text.trim() && !photo)} className="mt-4 min-h-14 w-full rounded-full bg-leaf font-semibold text-white disabled:opacity-40" onClick={() => void send()}>
            {t("voice.send")}
          </button>
          <p className="mt-3 text-sm text-ink/70">{t("voice.whoReads")}</p>
          <button type="button" className="tap mt-3 min-h-12 font-semibold text-leaf" onClick={() => setComposing(false)}>
            {t("voice.back")}
          </button>
        </section>
      ) : null}
      {result && !dropping ? (
        <section className="mt-4 rounded-3xl bg-white p-5 shadow-card">
          <h1 ref={receiptHeading} tabIndex={-1} className="scroll-mt-4 break-words text-3xl font-semibold">{result.seedName ? t("receipt.addedTo", { seed: result.seedName }) : t("receipt.heard")}</h1>
          <p className="mt-3 text-lg">{result.seedName ? t("receipt.youAndOthers", { count: result.others }) : t("receipt.notInSeed")}</p>
          {!result.seedName && result.causeOthers ? <p className="mt-2 text-lg">{t("receipt.mayShareCause", { count: result.causeOthers })}</p> : null}
          {result.text ? <blockquote className="mt-4 line-clamp-3 break-words border-l-2 border-sage pl-3 text-lg">{result.text}</blockquote> : null}
          <p className="mt-4 text-base text-ink/70">{t("receipt.pastorReads")}</p>
          {result.noArea ? <p className="mt-1 text-base text-ink/70">{t("receipt.noArea")}</p> : null}
          {result.seedId ? (
            <Link href={`/c/${churchId}/seed/${result.seedId}`} className="mt-6 inline-flex min-h-14 w-full items-center justify-center rounded-full bg-leaf font-semibold text-white">
              {t("receipt.openSeed")}
            </Link>
          ) : (
            <Link href={`/c/${churchId}/garden`} className="mt-6 inline-flex min-h-14 w-full items-center justify-center rounded-full bg-leaf font-semibold text-white">
              {t("receipt.seeGarden")}
            </Link>
          )}
        </section>
      ) : null}
      <Link href={`/c/${churchId}/garden`} className="mt-4 flex min-h-14 w-full items-center justify-center rounded-full bg-white text-lg font-semibold shadow-card">
        {t("voice.seedsGrowing", { count: growing.length })}
      </Link>
      <Scripture id="love" />
      <ParishTabs churchId={churchId} tab="voice" />
    </main>
  );
}
