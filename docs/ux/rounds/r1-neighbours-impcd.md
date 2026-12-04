# IMPCD: neighbour side, round 1

Run on 4 Dec 2026 against the round-1 neighbour findings (`neighbours.md`, plus the neighbour-visible items in `stewards.md` and `mentors.md`). IMPCD v3.0.0 runtime (`conceptual-refinement/methodologies/iterative-multi-perspective-debugging-v3.0.0-runtime.md`).

**Who and what contributed.** Reviser A: Claude Opus (the implementing agent). Reviser B: a separate Claude Sonnet agent, given only the input ledger below and no access to reviser A's revision. Both are Anthropic models, so they may share a prior; this is weaker than the method's "different models" ideal. Evidence: the Playwright persona runs (counterexamples X1–X9) and, after implementation, unit tests and re-runs (see `r1-neighbours-after.md`). No real neighbour, pastor or Shona/Ndebele speaker took part.

## Intent (proposed from the brief; the user's fixed decisions are locked)

Every neighbour-facing confirmation states only what actually happened; nothing promises a channel that does not exist; neighbours are told plainly who reads what they give; neighbour-visible text carries no campaign- or protest-sounding words. Must not become: a new feature set, a removal of the core flow (speak, see your voice join a seed when it truly fits, see progress), or an edit of the simulated history file.

Locked by the user: L1 rough area on by default, located only on Send, "Only your pastor sees this, rounded to about 1 km" beside the box. L2 tagline off neighbour pages. L3 demo codes only for the demo church, labelled "Hills demo". L4 vendored history untouched. L5 simplest honest behaviour, no invented features.

## Completion criteria

Q1 When does a voice attach to a seed, and what does the receipt say otherwise? Q2 What do "Keep me posted" and "Add your voice" honestly do? Q3 What is a neighbour told about privacy, and where? Q4 What does "Since you spoke" show? Q5 Which labels are neutralised, and where? Q6 What do finished seeds show?

## Counterexamples (from the persona runs)

X1 "Streetlights on Seke Road…" filed to Kuwadzana clinic road (keyword "road"). X2 "Mvura haisi kubuda kuMabvuku" filed to Glen View tap days. X3 photo-only with Where "Budiriro 5" became "A photo from the neighbourhood.", default topic water, Glen View; the receipt quoted words she never wrote. X4 "Keep me posted" with no number: "We'll keep you posted", no channel. X5 "Add your voice": no API call, "Your voice is with this seed". X6 "The seed you raised just grew" whatever happened. X7 "anonymous" then WhatsApp/nickname asks with no word on who sees them. X8 "No reply — escalate", tagline. X9 fixed seed with "WE ARE DOING IT", "Lend a hand", steward-only "Choose the next step".

Found during the run: **X10** the WhatsApp number a neighbour gives is stored on the seed but shown nowhere in the pastor's UI, and nothing sends messages (`app/pastor/seed/[id]/page.tsx` lists nicknames only).

## Ledger v0 → findings → two revisions → consensus (iteration 1)

| Claim (v0) | Key findings (sev, evidence) | Reviser A | Reviser B | Consensus |
| --- | --- | --- | --- | --- |
| C1 topic confident: model picked an existing topic and not "new"; else best keyword score ≥1 and strictly above the next | B: keep, gate is weak alone (5, argument) | keep | keep (shorter wording) | **keep** |
| C2 attach only if topic confident AND seed's place named in words or Where; placeless seed only if the sole growing seed on the topic | B: substring risk "Glen View"/"Glen Norah" (8, counterexample); A: whole-word breaks Shona locatives, "kuMabvuku" (counterexample X2) | substring | whole word | **change**: whole word, case ignored, Shona/Ndebele locative prefix (ku-, mu-, pa-, kwa-, e-, o-) allowed |
| C3 otherwise heard: "Your voice was heard. Your pastor will read it." no seed, no count | — | keep | keep | **keep** (+ "It is not part of a seed yet.") |
| C4 attached receipt names seed, count, link | — | keep | keep | keep |
| C5 quote only typed words | — | keep | keep | keep |
| C6 one form: text always, photo optional, Where/When always, area independent of photo | — | keep | keep | keep |
| C7 if location fails at Send, send without and say so | — | keep | keep | keep |
| C8 privacy line under Send | B: too long, three sentences (6, preference); "mentor" undefined to neighbours (IMPRD later) | keep | shorten to two-three clauses | **change**: who reads + senior pastor only if the pastor shows it, never name or place + photos lose location |
| C9 since-you-spoke: up to 3 seeds with latest dated change | B: "up to 3" is an invented cap (5, argument); no-date case | keep | all seeds, newest first, "no change" line | **change**: every seed this phone spoke into or followed in 30 days, newest first; "Nothing new since {date}" |
| C10 remove "Add your voice" | — | keep | keep | **keep** |
| C11 "Keep me posted" collects a WhatsApp number the pastor uses | A and B: false (X10), invents a feature (9, counterexample) | change: drop the number; becomes "Follow on this phone", stored only on the phone | change: drop the number; "pastor will see this seed is in your list" | **change (agreed part)**: no number asked. **Disputed**: what the button does (see below) |
| C12 "Lend a hand" asks a nickname, says who sees it | — | keep | keep | keep |
| C13 finished seeds: badge "Fixed in May 2026", no join/task buttons, no "WE ARE DOING IT" | B: month only when known (6) | keep | change | **change**: "Fixed · {month year}" (harvest date always exists in the view) |
| C14 each step shows its milestone title | B: merge into C15 (3, preference) | keep | merge | merged (wording only) |
| C15 neutral display labels in neighbourView | B: "Ask again in writing" and "with the pastor" invent facts (6, argument) | specific labels | plainer labels | **change**: "Ask again", "Visit the office", "Meeting at the office", "Gather the facts", "Hear from more neighbours", "Neighbours tell the pastor", "Two neighbours check a week later", "Start the work and tell those who raised it", "Write it up and hand it in"; unmapped titles pass through; steward view unchanged |
| C16 next line: current milestone, else "Your pastor will choose the next step" | — | keep | keep | keep |
| C17 "Nothing to pay." | B: delete, not in intent (4) | keep | delete | **kept: author instruction** (the brief asks for the line; intent outranks a preference) |
| C18 counts are voices on the topic church-wide | B: say "N voices" (5) | keep | change | **disputed, kept**: the earlier IMPRD decision ("Neighbours raised this N times") stands; see minority report |

Error estimate: 13 claims agreed unchanged or changed the same way, 3 changed with substantively the same direction (C2, C9, C11-number), 2 disputed (C11-behaviour, C18), 1 overruled by intent (C17). Within tolerance; step accepted.

### Disputed: what "Keep me posted" becomes

B proposed "Your pastor will see this seed is in your list". That is not true: a posted join stores a helper row the pastor UI does not show as a list of followers. A's form ("Follow on this phone": the phone remembers the seed for 30 days and shows what happened on it; nothing is sent) uses only what exists (the since-you-spoke memory) and is true. Decided by the evidence rule (B's line fails X10's check); A's form adopted.

## Iteration 2 (confirmation)

Scope narrowed to the changed claims (C2, C8, C9, C11, C13, C15) after implementation, with unit tests as evidence:
- C2: tests for Seke Road (null), kuMabvuku (null: no Mabvuku seed growing), "Budiriro 5" in Where (attached), "Glen Norah" vs "Glen View" (no match), photo with no words (null). All pass. No claim changed.
- C15: test that the neighbour view JSON contains none of the original titles nor /escalat|delegation|evidence|more voices|cultivator|people power/, and that the church record still has "No reply — escalate". Passes. No claim changed.
- C9/C11: persona re-runs show 0 API calls on Follow, and since-you-spoke lines with real dates. No claim changed.

**Stop rule: converged** on the second iteration in the method's sense (consensus step changed no claim; no open finding ≥8 except the minority report below; Q1–Q6 answered). A fixed point of this operator, not proof of correctness.

## Final ledger

1. A voice's topic is confident only when the live model picks an existing topic and does not call it new, or, with no model, when the best keyword score on the words plus Where is at least 1 and higher than every other topic.
2. A voice attaches to a growing seed only when its topic is confident and the seed's place (the leading place in its summary) is named as a whole word in the words or Where (Shona/Ndebele locative prefixes allowed). A seed with no recorded place takes it only if it is the one growing seed on that topic.
3. Otherwise the voice is saved for the pastor and the receipt says "Your voice was heard. Your pastor will read it. It is not part of a seed yet." No seed, no count.
4. An attached receipt names the seed, gives the count, and links to it.
5. The receipt quotes only words the neighbour typed.
6. One compose form: a labelled text box, an optional photo, Where and When, the rough-area box. Nothing is lost switching between them.
7. The rough area is asked for only on Send; if it fails, the voice goes without it and the receipt says so.
8. Under Send: "Only your pastor reads this. Your pastor may show a few lines to a senior pastor for advice, never your name or place. Photos lose their location." The landing says "No name or number needed. Only your pastor reads what you send."
9. Since you spoke lists every seed this phone spoke into or followed in the last 30 days, newest first, each with its latest dated change or "Nothing new since {date}"; a heard-only voice says the pastor has it and it is not part of a seed yet.
10. "Add your voice" is removed from seed pages.
11. "Keep me posted" becomes "Follow on this phone": the phone remembers the seed for 30 days; nothing is sent; no number is asked.
12. "Lend a hand" asks a nickname and says "Your pastor sees your nickname on the helpers list. Neighbours see only how many."
13. Fixed seeds show "Fixed · {month year}" at the top and no join or task buttons; stopped seeds say "This work has stopped."; "WE ARE DOING IT" is gone from neighbour pages.
14. The neighbour view shows neutral display labels for campaign-sounding milestone and task titles, and each finished step carries its milestone's label. The church record and the steward view keep the originals.
15. The next line shows the current milestone, else "Your pastor will choose the next step."
16. The landing says "Nothing to pay. Here a seed is a problem we fix together."
17. Counts stay as voices on the topic ("Neighbours raised this N times").

## Answers to the completion criteria

Q1: claims 1–4. Q2: 10, 11. Q3: 8, 12, L1. Q4: 9. Q5: 14 (in `lib/neighbour.ts`, `NEIGHBOUR_LABELS`). Q6: 13, 15.

## Minority report

1. **C18 (reviser B, sev 5).** "You and 25 others raised this" counts voices on the topic across the whole church, not voices about this seed's suburb, and repeats from one person. With attachment now place-gated the receipt is about the right seed, but the number is still the topic's. A per-seed count would cut the demo's numbers sharply (the sewer seed has 2 attached voices in the simulated record). Left for the user.
2. **Demo church (security trainer view).** "Only your pastor reads this" is true for a real church. On the shared Hills demo, anyone with the printed codes is "the pastor". The demo is labelled simulated on the sign-in card; the neighbour page does not say so.
