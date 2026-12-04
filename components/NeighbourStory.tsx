"use client";
import { milestoneLabel } from "@/lib/seed-facts";

import { MilestoneLadder } from "@/components/Progress";
import { useI18n } from "@/lib/i18n/client";
import { entryText, harvestAt } from "@/lib/domain";
import type { NeighbourSeed } from "@/lib/neighbour";
import { currentMilestone, progressLine } from "@/lib/milestones";
import { goalClause } from "@/lib/format";

/**
 * A seed's story for neighbours: the goal, the milestones, how often neighbours raised it, and each
 * dated step with the milestone it finished. No voices' words, no steward notes. A finished seed
 * says so; a growing one names its next milestone, or that the pastor will choose it.
 */
export function NeighbourStory({ seed }: { seed: NeighbourSeed }) {
  const { t, date } = useI18n();
  const when = (at: number) => date(at, "dayMonthYear");
  const goalLine = seed.goal?.line || seed.winLine;
  const planted = seed.history.find((entry) => entry.kind === "planted");
  const beats = seed.history.filter((entry) => entry.kind !== "planted" && entry.kind !== "harvest");
  const harvest = seed.history.find((entry) => entry.kind === "harvest");
  const fixed = seed.stage === "harvest";
  const current = currentMilestone(seed)?.title;
  const next = current ? milestoneLabel(current, t.locale) : undefined;
  return (
    <ol className="mt-8 space-y-5 border-l-2 border-sage pl-5">
      <li>
        <p className="text-lg">{t("story.harvestWhen", { goal: goalClause(goalLine) })}</p>
        {seed.goal ? <p className="mt-1 text-sm text-ink/70">{t("story.check", { measure: seed.goal.measure })}</p> : null}
        {fixed ? null : <p className="mt-2 text-lg font-semibold">{progressLine(seed, t)}</p>}
        <MilestoneLadder seed={seed} />
        <p className="mt-3 text-sm text-ink/70">{t("story.raised", { count: seed.voices })}</p>
      </li>
      <li>
        <p className="text-xs font-semibold uppercase tracking-widest text-leaf">{t("story.planted")}</p>
        <p className="mt-1 text-lg">{t("story.plantedLine", { date: planted ? when(planted.at) : when(seed.createdAt), goal: goalClause(seed.winLine) })}</p>
      </li>
      {beats.map((entry) => {
        const label =
          entry.kind === "replant"
            ? t("story.replanted")
            : entry.kind === "fallow"
              ? t("story.resting")
              : entry.kind === "woke"
                ? t("story.awake")
                : entry.title ? milestoneLabel(entry.title, t.locale) : t("story.step");
        return (
          <li key={entry.id}>
            <p className="text-xs font-semibold uppercase tracking-widest text-leaf">
              {when(entry.at)} · {label}
            </p>
            <p className="mt-1 text-lg">{entryText(entry, t)}</p>
          </li>
        );
      })}
      <li>
        {fixed ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest text-leaf">
              {t("seed.fixedOn", { date: date(harvest?.at ?? harvestAt(seed), "monthYear") })}
            </p>
            <p className="mt-1 text-lg">{seed.story || harvest?.text || seed.winLine}</p>
          </>
        ) : seed.closed ? (
          <p className="text-lg">{t("seed.stopped")}</p>
        ) : (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest text-leaf">{t("story.next")}</p>
            <p className="mt-1 text-lg">{next || t("seed.nextPastor")}</p>
          </>
        )}
      </li>
    </ol>
  );
}
