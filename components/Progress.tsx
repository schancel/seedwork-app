"use client";

import { PATH, handsRaised, milestonesReached, pathIndex, type Church, type MilestoneStatus, type Seed } from "@/lib/domain";
import type { NeighbourView } from "@/lib/neighbour";
import { useT } from "@/lib/i18n/client";
import { milestoneLabel, raisedBy } from "@/lib/seed-facts";

export function Path({ seed }: { seed: Seed }) {
  const current = pathIndex(seed);
  const t = useT();
  return (
    <ol className="flex gap-1" aria-label={t("path.aria")}>
      {PATH.map((stage, index) => (
        <li key={stage} className="min-w-0 flex-1">
          <div className={`h-1.5 rounded-full ${index < current ? "bg-leaf/40" : index === current ? "bg-leaf" : "bg-line"}`} />
          <p className={`mt-1 break-words text-[0.6875rem] font-semibold leading-tight ${index === current ? "text-leaf" : "text-ink/40"}`}>{t(`stage.${stage}`)}</p>
        </li>
      ))}
    </ol>
  );
}

export function Contribution({ church, flash }: { church: Church | NeighbourView; flash?: string }) {
  const t = useT();
  const totals =
    "voiceTotal" in church
      ? { voices: church.voiceTotal, hands: church.hands, milestones: church.milestonesDone, wins: church.seeds.filter((seed) => seed.stage === "harvest").length }
      : { voices: raisedBy(church.voices), hands: handsRaised(church), milestones: milestonesReached(church), wins: church.seeds.filter((seed) => seed.stage === "harvest").length };
  const year = new Date(church.since ?? Date.UTC(2024, 0, 1)).getUTCFullYear();
  return (
    <p className="text-[0.9375rem] font-medium text-ink/80">
      {t("contribution.line", { year, voices: totals.voices, hands: totals.hands, milestones: totals.milestones, wins: totals.wins })}
      {flash ? <span className="ml-2 font-semibold text-leaf">{flash}</span> : null}
    </p>
  );
}

export function MilestoneLadder({ seed }: { seed: { milestones?: { id: string; status: MilestoneStatus; title: string; note?: string }[] } }) {
  const milestones = seed.milestones ?? [];
  const t = useT();
  if (!milestones.length) return null;
  return (
    <ol className="mt-4 space-y-2" aria-label={t("milestones.aria")}>
      {milestones.map((milestone) => {
        const label = t(`milestone.status.${milestone.status}`);
        return (
          <li key={milestone.id} className="flex gap-3">
            <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${milestone.status === "done" ? "bg-leaf" : milestone.status === "now" || milestone.status === "proposed" ? "bg-leaf" : "bg-line"}`} />
            <span>
              <span className="block text-xs font-semibold uppercase tracking-widest text-leaf">{label}</span>
              <span className={`block text-lg ${milestone.status === "next" ? "text-ink/50" : "font-semibold"}`}>{milestoneLabel(milestone.title, t.locale)}</span>
              {milestone.note ? <span className="mt-1 block text-sm text-ink/70">{milestone.note}</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Bars over a faint baseline, so quiet months read as quiet rather than as a gap. */
export function Spark({ values, label }: { values: number[]; label?: string }) {
  const t = useT();
  const max = Math.max(1, ...values);
  const width = Math.max(values.length, 1) * 4;
  return (
    <svg viewBox={`0 0 ${width} 16`} preserveAspectRatio="none" className="h-4 w-24 shrink-0" role="img" aria-label={label ?? t("spark.aria")}>
      <rect x="0" y="15.4" width={width - 1.6} height="0.6" fill="#146C38" opacity="0.25" />
      {values.map((value, index) => {
        if (!value) return null;
        const height = Math.max(1.5, (value / max) * 16);
        return <rect key={index} x={index * 4} y={16 - height} width="2.4" height={height} rx="0.6" fill="#146C38" opacity={0.85} />;
      })}
    </svg>
  );
}
