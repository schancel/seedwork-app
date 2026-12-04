import type { Stage } from "@/lib/domain";

export function Seedling({ stage, pulse = false, size = 180, marks = 0 }: { stage: Stage; pulse?: boolean; size?: number; marks?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      aria-hidden
      className={pulse ? "grow" : undefined}
    >
      <defs>
        <radialGradient id="soil" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#E7C99A" />
          <stop offset="100%" stopColor="#C4A06A" />
        </radialGradient>
        <linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7DCEA0" />
          <stop offset="100%" stopColor="#1F8A4C" />
        </linearGradient>
        <linearGradient id="seed" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F3D48A" />
          <stop offset="100%" stopColor="#C4893A" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="168" rx="62" ry="14" fill="#E7D7B8" />
      <ellipse cx="100" cy="158" rx="46" ry="16" fill="url(#soil)" />
      {stage === "seed" ? <ellipse cx="100" cy="150" rx="14" ry="18" fill="url(#seed)" /> : null}
      {stage !== "seed" ? (
        <path d="M100 156 C100 120 100 96 100 78" fill="none" stroke="#2F7D45" strokeWidth="5" strokeLinecap="round" />
      ) : null}
      {stage === "sprout" || stage === "plant" || stage === "harvest" ? (
        <path d="M100 118 C78 108 62 92 70 74 C88 82 98 98 100 116 Z" fill="url(#leaf)" />
      ) : null}
      {stage === "plant" || stage === "harvest" ? (
        <>
          <path d="M100 108 C124 96 146 100 150 80 C132 84 114 96 102 110 Z" fill="#176B3A" />
          <path d="M100 132 C74 128 58 116 64 100 C80 108 92 118 100 130 Z" fill="#3E9A5A" />
        </>
      ) : null}
      {marks >= 5 && stage !== "seed" ? <path d="M100 90 C82 78 70 64 76 52 C90 58 98 74 100 88 Z" fill="#8FD0A4" /> : null}
      {marks >= 7 && stage !== "seed" ? <circle cx="124" cy="78" r="5" fill="#E7B84A" /> : null}
      {stage === "harvest" ? (
        <>
          <path d="M100 96 C118 78 138 70 146 58 C128 66 112 80 102 96 Z" fill="#8FD0A4" />
          <circle cx="118" cy="86" r="7" fill="#E7B84A" />
          <circle cx="86" cy="100" r="6" fill="#F0C86A" />
        </>
      ) : null}
    </svg>
  );
}

export function stageLabel(stage: Stage): string {
  if (stage === "seed") return "Seed";
  if (stage === "sprout") return "Sprout";
  if (stage === "plant") return "Plant";
  return "Harvest";
}
