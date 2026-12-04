"use client";

import { PATH, handsRaised, milestonesReached, pathIndex, type Church, type MilestoneStatus, type Seed } from "@/lib/domain";
import type { NeighbourView } from "@/lib/neighbour";

export function Path({ seed }: { seed: Seed }) {
  const current = pathIndex(seed);
  return (
    <ol className="flex gap-1" aria-label="Seed path">
      {PATH.map((label, index) => (
        <li key={label} className="min-w-0 flex-1">
          <div className={`h-1.5 rounded-full ${index < current ? "bg-leaf/40" : index === current ? "bg-leaf" : "bg-line"}`} />
          <p className={`mt-1 truncate text-[11px] font-semibold ${index === current ? "text-leaf" : "text-ink/40"}`}>{label}</p>
        </li>
      ))}
    </ol>
  );
}

export function Contribution({ church, flash }: { church: Church | NeighbourView; flash?: string }) {
  const totals =
    "voiceTotal" in church
      ? { voices: church.voiceTotal, hands: church.hands, milestones: church.milestonesDone, wins: church.seeds.filter((seed) => seed.stage === "harvest").length }
      : { voices: church.voices.length, hands: handsRaised(church), milestones: milestonesReached(church), wins: church.seeds.filter((seed) => seed.stage === "harvest").length };
  const year = new Date(church.since ?? Date.UTC(2024, 0, 1)).getUTCFullYear();
  return (
    <p className="text-[15px] font-medium text-ink/80">
      Since {year} · {totals.voices} voices · {totals.hands} hands · {totals.milestones} milestones · {totals.wins} wins
      {flash ? <span className="ml-2 font-semibold text-leaf">{flash}</span> : null}
    </p>
  );
}

export function MilestoneLadder({ seed }: { seed: { milestones?: { id: string; status: MilestoneStatus; title: string; note?: string }[] } }) {
  const milestones = seed.milestones ?? [];
  if (!milestones.length) return null;
  return (
    <ol className="mt-4 space-y-2" aria-label="Milestones">
      {milestones.map((milestone) => {
        const label = milestone.status === "done" ? "Done" : milestone.status === "now" ? "Now" : milestone.status === "proposed" ? "Proposed" : "Upcoming";
        return (
          <li key={milestone.id} className="flex gap-3">
            <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${milestone.status === "done" ? "bg-leaf" : milestone.status === "now" || milestone.status === "proposed" ? "bg-leaf" : "bg-line"}`} />
            <span>
              <span className="block text-xs font-semibold uppercase tracking-widest text-leaf">{label}</span>
              <span className={`block text-lg ${milestone.status === "next" ? "text-ink/50" : "font-semibold"}`}>{milestone.title}</span>
              {milestone.note ? <span className="mt-1 block text-sm text-ink/70">{milestone.note}</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Bars over a faint baseline, so quiet months read as quiet rather than as a gap. */
export function Spark({ values, label = "Voices over time" }: { values: number[]; label?: string }) {
  const max = Math.max(1, ...values);
  const width = Math.max(values.length, 1) * 4;
  return (
    <svg viewBox={`0 0 ${width} 16`} preserveAspectRatio="none" className="h-4 w-24 shrink-0" role="img" aria-label={label}>
      <rect x="0" y="15.4" width={width - 1.6} height="0.6" fill="#146C38" opacity="0.25" />
      {values.map((value, index) => {
        if (!value) return null;
        const height = Math.max(1.5, (value / max) * 16);
        return <rect key={index} x={index * 4} y={16 - height} width="2.4" height={height} rx="0.6" fill="#146C38" opacity={0.85} />;
      })}
    </svg>
  );
}
