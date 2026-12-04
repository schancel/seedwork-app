"use client";

import { Folded } from "@/components/Folded";
import { MentorFrame, MentorSignIn, useShortDate } from "@/components/MentorFrame";
import { useT } from "@/lib/i18n/client";
import { PastorFrame } from "@/components/PastorFrame";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Kept = { id: string; churchName: string; seed: string; question: string; answer: string | null; shared: boolean; answeredAt: number | null };
type Data = { viewer: "mentor" | "steward"; lessons: Kept[] };

/** Kept answers, for the mentor who gave them or the steward who asked. Each sees their own header. */
export default function KeptLessonsPage() {
  const [data, setData] = useState<Data | null>(null);
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch("/api/mentor/lessons", { cache: "no-store" }).catch(() => null);
    setData(response?.ok ? ((await response.json()) as Data) : null);
    setReady(true);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (!ready) return <main className="min-h-dvh bg-sand" />;
  if (!data) return <MentorSignIn onSignedIn={() => void load()} />;
  if (data.viewer === "mentor") return <MentorFrame>{() => <Lessons data={data} />}</MentorFrame>;
  return <PastorFrame>{() => <Lessons data={data} />}</PastorFrame>;
}

function Lessons({ data }: { data: Data }) {
  const mentor = data.viewer === "mentor";
  const t = useT();
  const shortDate = useShortDate();
  return (
    <main className="mx-auto max-w-3xl px-5 pb-16 text-ink md:px-8">
      <Link href={mentor ? "/mentor" : "/pastor/settings"} className="tap text-sm font-semibold text-leaf">
        {t("common.back")}
      </Link>
      <h1 className="mt-4 text-5xl font-semibold tracking-tight">{t("mentor.kept.title")}</h1>
      <p className="mt-3 text-xl text-ink/80">
        {mentor ? t("mentor.kept.mine") : t("mentor.kept.theirs")} {t("mentor.kept.who")}
      </p>
      <ul className="mt-8 grid gap-4">
        {data.lessons.map((lesson) => (
          <li key={lesson.id} className="rounded-3xl bg-white p-5 shadow-card">
            <p className="text-sm text-ink/60">
              {mentor ? `${lesson.churchName} · ` : ""}
              {lesson.seed} · {shortDate(lesson.answeredAt ?? 0)}
              {lesson.shared ? ` · ${t("mentor.kept.inGuide")}` : ""}
            </p>
            <Folded text={lesson.question} className="mt-2 text-lg font-semibold" />
            <p className="mt-2 whitespace-pre-wrap text-lg">{lesson.answer}</p>
            {mentor ? (
              <Link href={`/mentor/questions/${lesson.id}`} className="tap mt-2 inline-block text-sm font-semibold text-leaf">
                {t("mentor.kept.open")}
              </Link>
            ) : null}
          </li>
        ))}
        {!data.lessons.length ? <p className="rounded-3xl bg-white p-5 text-lg shadow-card">{t("mentor.kept.empty")}</p> : null}
      </ul>
    </main>
  );
}
