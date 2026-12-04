"use client";

import { MilestoneLadder } from "@/components/Progress";
import { useI18n } from "@/lib/i18n/client";
import { entryText, groupedQuotes, outcomeCopy, spoken, type HistoryEntry, type Seed, type Voice } from "@/lib/domain";
import type { NeighbourSeed } from "@/lib/neighbour";
import { progressLine } from "@/lib/milestones";
import { topicScore } from "@/lib/topics";
import { goalClause } from "@/lib/format";
import { seedVoiceCount } from "@/lib/seed-facts";

/** `voices` is the church's voices for the steward, or only a count for neighbours (no words, no photos). */
export function SeedStory({ seed, voices, next }: { seed: Seed | NeighbourSeed; voices: Voice[] | number; next?: string }) {
  const { t, date } = useI18n();
  const when = (at: number) => date(at, "dayMonthYear");
  const goalLine = seed.goal?.line || seed.winLine;
  /* The voices joined to this seed, and the same count the neighbours see (lib/seed-facts). */
  const mine = typeof voices === "number" ? [] : voices.filter((voice) => voice.seedId === seed.id);
  const spokenCount = typeof voices === "number" ? voices : seedVoiceCount(voices, seed.id);
  const history: HistoryEntry[] = seed.history;
  const starters = groupedQuotes(
    [...mine].sort((a, b) => topicScore(seed.topicId, spoken(b.text)) - topicScore(seed.topicId, spoken(a.text)) || a.createdAt - b.createdAt),
    3,
  );
  const planted = history.find((entry) => entry.kind === "planted");
  const beats = history.filter((entry) => entry.kind !== "planted");
  const harvest = history.find((entry) => entry.kind === "harvest");
  return (
    <ol className="mt-8 space-y-5 border-l-2 border-sage pl-5">
      <li>
        <p className="text-lg">{t("story.harvestWhen", { goal: goalClause(goalLine) })}</p>
        {seed.goal ? <p className="mt-1 text-sm text-ink/70">{t("story.check", { measure: seed.goal.measure })}</p> : null}
        <p className="mt-2 text-lg font-semibold">{progressLine(seed, t)}</p>
        <MilestoneLadder seed={seed} />
      </li>
      <li>
        <p className="text-xs font-semibold uppercase tracking-widest text-leaf">{t("story.voices")}</p>
        <ul className="mt-2 space-y-2">
          {starters.map(({ voice, extra }) => (
            <li key={voice.id}>
              <p className="text-lg">{spoken(voice.text)}</p>
              {extra > 0 ? <p className="text-sm text-ink/60">{t("story.sameExtra", { count: extra })}</p> : null}
              {voice.photo ? <img src={voice.photoThumb ?? voice.photo} alt="" loading="lazy" className="mt-2 h-16 w-16 rounded-2xl object-cover" /> : null}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-ink/70">{t("story.raised", { count: spokenCount })}</p>
      </li>
      <li>
        <p className="text-xs font-semibold uppercase tracking-widest text-leaf">{t("story.planted")}</p>
        <p className="mt-1 text-lg">{t("story.plantedLine", { date: planted ? when(planted.at) : when(seed.createdAt), goal: goalClause(seed.winLine) })}</p>
      </li>
      {beats.filter((entry) => entry.kind !== "harvest").map((entry) => {
        const photo = mine.find((voice) => voice.photo && Math.abs(voice.createdAt - entry.at) < 21 * 86400000);
        const label =
          entry.kind === "replant"
            ? t("story.replanted")
            : entry.kind === "fallow"
              ? t("story.resting")
              : entry.kind === "woke"
                ? t("story.awake")
                : entry.outcome && entryText(entry, t) !== outcomeCopy(entry.outcome, t).sentence
                  ? outcomeCopy(entry.outcome, t).title
                  : t("story.step");
        return (
          <li key={entry.id}>
            <p className="text-xs font-semibold uppercase tracking-widest text-leaf">
              {when(entry.at)} · {label}
            </p>
            <p className="mt-1 text-lg">{entryText(entry, t)}</p>
            {photo ? <img src={photo.photoThumb ?? photo.photo} alt="" loading="lazy" className="mt-2 h-16 w-16 rounded-2xl object-cover" /> : null}
          </li>
        );
      })}
      <li>
        {seed.stage === "harvest" || harvest ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest text-leaf">{t("story.harvest")}</p>
            <p className="mt-1 text-lg">{seed.story || harvest?.text || seed.winLine}</p>
          </>
        ) : (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest text-leaf">{t("story.next")}</p>
            <p className="mt-1 text-lg">{next || t("story.chooseNext")}</p>
          </>
        )}
      </li>
    </ol>
  );
}
