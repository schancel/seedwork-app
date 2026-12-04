"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { Seedling } from "@/components/Seedling";
import { spoken } from "@/lib/domain";
import { touchChurch, useChurch, waLink } from "@/lib/use-church";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { goalClause } from "@/lib/format";
import { useI18n } from "@/lib/i18n/client";

function toneOf(text: string): string {
  const line = text.toLowerCase();
  if (/\b(fixed|repaired|restocked|came back|working now|cleared|delivered)\b/.test(line)) return "Sounds done";
  if (/\b(still|again|none|never|waiting|overflow|no )\b/.test(line)) return "Not yet";
  return "Recent";
}

export default function HarvestPage() {
  return <PastorFrame>{(id) => <Harvest churchId={id} />}</PastorFrame>;
}

function Harvest({ churchId }: { churchId: string }) {
  const params = useParams<{ id: string }>();
  const { church, ready } = useChurch(churchId);
  const [story, setStory] = useState("");
  const [done, setDone] = useState(false);
  const { t, locale } = useI18n();

  if (!ready || !church) return <main className="min-h-[40vh]" />;
  const seed = church.seeds.find((item) => item.id === params.id);
  if (!seed) return <main className="px-8 py-10 text-3xl">{t("pastor.happened.missing")}</main>;
  const recent = church.voices
    .filter((voice) => voice.topicId === seed.topicId)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 3)
    .map((voice) => ({ ...voice, tone: toneOf(voice.text) }));

  async function confirm() {
    await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "harvest", seedId: seed!.id, story: story || seed!.winLine }),
    });
    setDone(true);
    touchChurch(t("pastor.harvest.flash"));
  }

  if (done) {
    const line = t("pastor.harvest.doneLine", { church: church.name, seed: seed.name });
    return (
      <main className="mx-auto flex min-h-[78vh] max-w-[45rem] flex-col items-center justify-center px-6 text-center">
        <div className="ceremony">
          <Seedling stage="harvest" pulse size={220} />
        </div>
        <h1 className="mt-4 text-5xl font-semibold">{t("pastor.harvest.harvested")}</h1>
        <p className="mt-4 max-w-xl text-xl">{line}</p>
        <a href={waLink(line)} className="tap mt-6 text-sm font-semibold text-leaf">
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
      {recent.some((voice) => voice.tone === "Sounds done") && !recent.some((voice) => voice.tone === "Not yet") ? (
        <button type="button" className="mt-4 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white" onClick={() => void confirm()}>
          {t("pastor.seed.harvest")}
        </button>
      ) : (
        <>
          <p className="mt-4 text-lg">{t("pastor.harvest.notFinished")}</p>
          <div className="mt-4 flex flex-col items-start gap-3">
            <Link href={`/pastor/seed/${seed.id}`} className="inline-flex min-h-14 items-center rounded-full bg-leaf px-6 font-semibold text-white">
              {t("pastor.harvest.followUp")}
            </Link>
            <button type="button" className="tap text-sm font-semibold text-ink/50" onClick={() => void confirm()}>
              {t("pastor.harvest.anyway")}
            </button>
          </div>
        </>
      )}
      <div className="mt-6 grid gap-4">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">{t("pastor.harvest.for")}</h2>
          <ul className="mt-2 space-y-2">
            {recent.filter((voice) => voice.tone === "Sounds done").map((voice) => (
              <li key={voice.id} className="rounded-2xl bg-white px-4 py-3">{spoken(voice.text)}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">{t("pastor.harvest.against")}</h2>
          <ul className="mt-2 space-y-2">
            {recent.filter((voice) => voice.tone === "Not yet").map((voice) => (
              <li key={voice.id} className="rounded-2xl bg-white px-4 py-3">{spoken(voice.text)}</li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}
