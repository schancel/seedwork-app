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

export function Contribution({ church }: { church: Church }) {
  const wins = church.seeds.filter((seed) => seed.stage === "harvest").length;
  return (
    <p className="text-sm text-ink/60">
      {church.voices.length} voices · {handsRaised(church)} hands · {stepsTaken(church)} steps · {wins} wins
    </p>
  );
}
