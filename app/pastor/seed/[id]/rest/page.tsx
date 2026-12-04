"use client";

import { Loading } from "@/components/Loading";
import { PastorFrame } from "@/components/PastorFrame";
import { Scripture } from "@/components/Scripture";
import { calendarDay, DAY_ZONE, daysFromToday } from "@/lib/calendar";
import { touchChurch, useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { useArrivalFocus } from "@/lib/focus";
import type { MessageKey } from "@/lib/i18n";

const CHOICES: { label: MessageKey; days: number }[] = [
  { label: "pastor.rest.twoWeeks", days: 14 },
  { label: "pastor.rest.oneMonth", days: 30 },
  { label: "pastor.rest.threeMonths", days: 90 },
];

export default function RestPage() {
  return <PastorFrame>{(id) => <Rest churchId={id} />}</PastorFrame>;
}

function Rest({ churchId }: { churchId: string }) {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { church, ready } = useChurch(churchId);
  const [note, setNote] = useState("");
  const [custom, setCustom] = useState("");
  const [until, setUntil] = useState<number | null>(null);
  const { t, date } = useI18n();
  const restedHeading = useArrivalFocus(until);

  if (!ready || !church) return <Loading />;
  const seed = church.seeds.find((item) => item.id === params.id);
  if (!seed) return <main className="px-8 py-10 text-3xl">{t("pastor.happened.missing")}</main>;

  async function rest(when: number) {
    const response = await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "fallow", seedId: seed!.id, until: when, note }),
    }).catch(() => null);
    /* "Resting until" names the date the server stored, and only once it is stored. */
    const data = response?.ok ? ((await response.json().catch(() => null)) as { until?: number } | null) : null;
    if (typeof data?.until === "number") setUntil(data.until);
  }

  if (until) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 text-center">
        <h1 ref={restedHeading} tabIndex={-1} className="scroll-mt-4 text-5xl font-semibold">
          {t("pastor.rest.resting")}
        </h1>
        <p className="mt-4 text-xl">{t("pastor.rest.until", { date: date(until, "dayMonthLong", DAY_ZONE) })}</p>
        <button
          type="button"
          className="mt-8 min-h-16 rounded-full bg-leaf px-8 text-lg font-semibold text-white"
          onClick={() => {
            void fetch("/api/seed", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ churchId, op: "wake", seedId: seed.id }),
            }).then(() => {
              touchChurch();
              router.push(`/pastor/seed/${seed.id}`);
            });
          }}
        >
          {t("pastor.seed.wakeNow")}
        </button>
        <Link href={`/pastor/seed/${seed.id}`} className="tap mt-4 text-sm font-semibold text-leaf">
          {t("pastor.rest.backToSeed")}
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-8">
      <Link href={`/pastor/seed/${seed.id}`} className="tap text-sm font-semibold text-leaf">
        {t("common.back")}
      </Link>
      <h1 className="mt-6 break-words text-5xl font-semibold">{t("pastor.seed.rest")}</h1>
      <p className="mt-3 text-xl">{t("pastor.rest.waits", { seed: seed.name })}</p>
      <div className="mt-8 grid gap-3">
        {CHOICES.map((choice) => (
          <button key={choice.label} type="button" className="min-h-14 rounded-3xl bg-white text-lg font-semibold shadow-card" onClick={() => void rest(daysFromToday(choice.days))}>
            {t(choice.label)}
          </button>
        ))}
        <input className="min-h-14 rounded-3xl border border-line bg-white px-4" type="date" aria-label={t("pastor.rest.dateAria")} value={custom} onChange={(event) => setCustom(event.target.value)} />
        <button
          type="button"
          className="min-h-14 rounded-full bg-leaf font-semibold text-white"
          onClick={() => {
            const day = calendarDay(custom);
            if (day) void rest(day);
          }}
        >
          {t("pastor.rest.useDate")}
        </button>
      </div>
      <textarea className="mt-4 w-full rounded-3xl border border-line bg-white px-4 py-3" placeholder={t("pastor.rest.note")} value={note} onChange={(event) => setNote(event.target.value)} />
      <Scripture id="rest" />
    </main>
  );
}
