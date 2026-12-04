import { MilestoneLadder } from "@/components/Progress";
import { entryText, groupedQuotes, outcomeCopy, spoken, type HistoryEntry, type Seed, type Voice } from "@/lib/domain";
import type { NeighbourSeed } from "@/lib/neighbour";
import { progressLine } from "@/lib/milestones";
import { topicScore } from "@/lib/topics";
import { goalClause } from "@/lib/format";

function when(at: number): string {
  return new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** `voices` is the church's voices for the steward, or only a count for neighbours (no words, no photos). */
export function SeedStory({ seed, voices, next }: { seed: Seed | NeighbourSeed; voices: Voice[] | number; next?: string }) {
  const mine = typeof voices === "number" ? [] : voices.filter((voice) => voice.topicId === seed.topicId);
  const spokenCount = typeof voices === "number" ? voices : mine.length;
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
        <p className="text-lg">We'll harvest when {goalClause(seed.goal?.line || seed.winLine)}.</p>
        {seed.goal ? <p className="mt-1 text-sm text-ink/70">Check: {seed.goal.measure}</p> : null}
        <p className="mt-2 text-lg font-semibold">{progressLine(seed)}</p>
        <MilestoneLadder seed={seed} />
      </li>
      <li>
        <p className="text-xs font-semibold uppercase tracking-widest text-leaf">Voices</p>
        <ul className="mt-2 space-y-2">
          {starters.map(({ voice, extra }) => (
            <li key={voice.id}>
              <p className="text-lg">{spoken(voice.text)}</p>
              {extra > 0 ? <p className="text-sm text-ink/60">+{extra} said the same</p> : null}
              {voice.photo ? <img src={voice.photoThumb ?? voice.photo} alt="" loading="lazy" className="mt-2 h-16 w-16 rounded-2xl object-cover" /> : null}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-ink/70">Neighbours raised this {spokenCount === 1 ? "once" : `${spokenCount} times`}.</p>
      </li>
      <li>
        <p className="text-xs font-semibold uppercase tracking-widest text-leaf">Planted</p>
        <p className="mt-1 text-lg">{planted ? when(planted.at) : when(seed.createdAt)}. Harvest when: {seed.winLine}</p>
      </li>
      {beats.filter((entry) => entry.kind !== "harvest").map((entry) => {
        const photo = mine.find((voice) => voice.photo && Math.abs(voice.createdAt - entry.at) < 21 * 86400000);
        const label = entry.kind === "replant" ? "Replanted" : entry.kind === "fallow" ? "Resting" : entry.kind === "woke" ? "Awake" : entry.outcome && entryText(entry) !== outcomeCopy(entry.outcome).sentence ? outcomeCopy(entry.outcome).title : "Step";
        return (
          <li key={entry.id}>
            <p className="text-xs font-semibold uppercase tracking-widest text-leaf">
              {when(entry.at)} · {label}
            </p>
            <p className="mt-1 text-lg">{entryText(entry)}</p>
            {photo ? <img src={photo.photoThumb ?? photo.photo} alt="" loading="lazy" className="mt-2 h-16 w-16 rounded-2xl object-cover" /> : null}
          </li>
        );
      })}
      <li>
        {seed.stage === "harvest" || harvest ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest text-leaf">Harvest</p>
            <p className="mt-1 text-lg">{seed.story || harvest?.text || seed.winLine}</p>
          </>
        ) : (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest text-leaf">What's next</p>
            <p className="mt-1 text-lg">{next || "Choose the next step."}</p>
          </>
        )}
      </li>
    </ol>
  );
}
