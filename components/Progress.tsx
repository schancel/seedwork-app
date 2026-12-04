"use client";

import { PATH, handsRaised, pathIndex, stepsTaken, type Church, type Seed } from "@/lib/domain";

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

export function Contribution({ church, flash }: { church: Church; flash?: string }) {
  const wins = church.seeds.filter((seed) => seed.stage === "harvest").length;
  const year = new Date(church.since ?? Date.UTC(2024, 0, 1)).getUTCFullYear();
  return (
    <p className="text-[15px] font-medium text-ink/80">
      Since {year} · {church.voices.length} voices · {handsRaised(church)} hands · {stepsTaken(church)} steps · {wins} wins
      {flash ? <span className="ml-2 font-semibold text-leaf">{flash}</span> : null}
    </p>
  );
}

export function Spark({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  const width = Math.max(values.length, 1) * 4;
  return (
    <svg viewBox={`0 0 ${width} 16`} className="h-4 w-24 shrink-0" role="img" aria-label="Voices over time">
      {values.map((value, index) => {
        const height = Math.max(value ? 1.5 : 0, (value / max) * 16);
        return <rect key={index} x={index * 4} y={16 - height} width="2.4" height={height} rx="0.6" fill="#146C38" opacity={value ? 0.85 : 0.15} />;
      })}
    </svg>
  );
}
