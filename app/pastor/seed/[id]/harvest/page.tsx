"use client";

import { Loading } from "@/components/Loading";
import { PastorFrame } from "@/components/PastorFrame";
import { Seedling } from "@/components/Seedling";
import { groupedQuotes, spoken } from "@/lib/domain";
import { touchChurch, useChurch, waLink } from "@/lib/use-church";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { goalClause } from "@/lib/format";
import { useI18n } from "@/lib/i18n/client";

/** A keyword guess, so it only decides which voices to show first, never the harvest. */
function toneOf(text: string): "done" | "notYet" | "other" {
  const line = text.toLowerCase();
  if (/\b(fixed|repaired|restocked|came back|working now|cleared|delivered)\b/.test(line)) return "done";
  if (/\b(still|again|none|never|waiting|overflow)\b/.test(line) || /\bno (water|power|medicine|ambulance|collection|reply)\b/.test(line)) return "notYet";
  return "other";
}

/** Only voices from the last 30 days can say the problem is not finished. */
const RECENT_DAYS = 30;

export default function HarvestPage() {
  return <PastorFrame>{(id) => <Harvest churchId={id} />}</PastorFrame>;
}

function Harvest({ churchId }: { churchId: string }) {
  const params = useParams<{ id: string }>();
  const { church, ready } = useChurch(churchId);
  const [story, setStory] = useState("");
  const [done, setDone] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { t, locale, date } = useI18n();

  if (!ready || !church) return <Loading />;
  const seed = church.seeds.find((item) => item.id === params.id);
  if (!seed) return <main className="px-8 py-10 text-3xl">{t("pastor.happened.missing")}</main>;
  const since = Date.now() - RECENT_DAYS * 86400000;
  const recent = groupedQuotes(
    church.voices.filter((voice) => (voice.seedId === seed.id || voice.topicId === seed.topicId) && voice.createdAt >= since).sort((a, b) => b.createdAt - a.createdAt),
    4,
  ).map(({ voice, extra }) => ({ ...voice, extra, tone: toneOf(voice.text) }));
  const notFinished = recent.some((voice) => voice.tone === "notYet");
  /* Evidence only: when reports stopped joining never says the problem is fixed (minority report 4). */
  const lastJoined = seed.causeId ? church.voices.filter((voice) => voice.seedId === seed.id).reduce((max, voice) => Math.max(max, voice.createdAt), 0) : 0;

  async function confirm() {
    const response = await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "harvest", seedId: seed!.id, story: story || seed!.winLine }),
    }).catch(() => null);
    if (!response?.ok) return;
    setDone(true);
    touchChurch(t("pastor.harvest.flash"));
  }

  if (done) {
    const line = t("pastor.harvest.doneLine", { church: church.name, seed: seed.name });
    const share = `${line} ${window.location.origin}/c/${church.id}/seed/${seed.id}`;
    return (
      <main className="mx-auto flex min-h-[78vh] max-w-[45rem] flex-col items-center justify-center px-6 text-center">
        <div className="ceremony">
          <Seedling stage="harvest" pulse size={220} />
        </div>
        <h1 className="mt-4 text-5xl font-semibold">{t("pastor.harvest.harvested")}</h1>
        <p className="mt-4 max-w-xl text-xl">{line}</p>
        <a href={waLink(share)} className="tap mt-6 text-sm font-semibold text-leaf">
          {t("pastor.share.whatsapp")}
        </a>
        <Link href={`/pastor/seed/${seed.id}`} className="mt-8 inline-flex min-h-16 items-center rounded-full bg-leaf px-8 text-lg font-semibold text-white">
          {t("pastor.continue")}
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-8">
      <Link href={`/pastor/seed/${seed.id}`} className="tap text-sm font-semibold text-leaf">
        {t("common.back")}
      </Link>
      <h1 className="mt-6 break-words text-4xl font-semibold">{t("pastor.harvest.title")}</h1>
      <p className="mt-4 text-xl">{t("story.harvestWhen", { goal: locale === "en" ? goalClause(seed.goal?.line || seed.winLine) : (seed.goal?.line || seed.winLine).trim().replace(/\.+$/, "") })}</p>
      <p className="mt-3 rounded-2xl bg-white px-4 py-3 text-lg">{t("story.check", { measure: seed.goal?.measure || seed.winLine })}</p>
      <label className="mt-4 block text-sm font-semibold">
        {t("pastor.happened.note")}
        <textarea className="mt-2 w-full rounded-3xl border border-line bg-white px-4 py-3 text-lg font-normal" rows={2} placeholder={t("pastor.happened.placeholder")} value={story} onChange={(event) => setStory(event.target.value)} />
      </label>
      {lastJoined ? (
        <p className="mt-4 text-base text-ink/80">
          {t("pastor.harvest.lastJoined", { date: date(lastJoined, "dayMonthYear") })} {t("pastor.harvest.evidenceOnly")}
        </p>
      ) : null}
      {notFinished ? <p className="mt-4 text-lg">{t("pastor.harvest.notFinished")}</p> : null}
      {confirming ? (
        <div className="mt-4 rounded-3xl bg-white p-4 shadow-card" role="status">
          <p className="text-lg">{t("pastor.harvest.confirm")}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button type="button" className="min-h-14 rounded-full bg-leaf px-6 font-semibold text-white" onClick={() => void confirm()}>
              {t("pastor.harvest.yes")}
            </button>
            <button type="button" className="tap text-sm font-semibold text-leaf" onClick={() => setConfirming(false)}>
              {t("pastor.harvest.notYet")}
            </button>
          </div>
        </div>
      ) : notFinished ? (
        <div className="mt-4 flex flex-col items-start gap-3">
          <Link href={`/pastor/seed/${seed.id}`} className="inline-flex min-h-14 items-center rounded-full bg-leaf px-6 font-semibold text-white">
            {t("pastor.harvest.followUp")}
          </Link>
          <button type="button" className="tap text-sm font-semibold text-ink/60" onClick={() => setConfirming(true)}>
            {t("pastor.harvest.anyway")}
          </button>
        </div>
      ) : (
        <button type="button" className="mt-4 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white" onClick={() => setConfirming(true)}>
          {t("pastor.seed.harvest")}
        </button>
      )}
      <section className="mt-6">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">{t("pastor.harvest.toCheck")}</h2>
        {recent.length ? (
          <ul className="mt-2 space-y-2">
            {recent.map((voice) => (
              <li key={voice.id} className="rounded-2xl bg-white px-4 py-3">
                <span className="block text-sm text-ink/60">{date(voice.createdAt, "dayMonthYear")}</span>
                {spoken(voice.text)}
                {voice.extra > 0 ? <span className="mt-1 block text-sm text-ink/60">{t("story.sameExtra", { count: voice.extra })}</span> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-ink/70">
            {t("pastor.harvest.noRecent")} {lastJoined ? null : t("pastor.harvest.evidenceOnly")}
          </p>
        )}
      </section>
    </main>
  );
}
