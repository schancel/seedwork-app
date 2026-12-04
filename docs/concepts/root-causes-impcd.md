# IMPCD: root causes and a Pareto view of what neighbours raise

Run on 4 Dec 2026. Method: IMPCD v3.0.0 runtime (`conceptual-refinement/methodologies/iterative-multi-perspective-debugging-v3.0.0-runtime.md`). This is a concept only. No code was changed.

**Who and what contributed.** Author proposal and critique panel: Claude Opus (the run's orchestrator). Reviser A: a separate Claude Opus agent. Reviser B: a separate Claude Sonnet agent. In every iteration each reviser saw only the input ledger and findings, never the other's revision. All three are Anthropic models and may share a prior, which is weaker than the method's "different models" ideal. Evidence came from the repo: the vendored simulated history (`demo/history/export.json`, filtered to the app's one-year window) and the code in `lib/voice-receipt.ts`, `lib/area.ts`, `lib/domain.ts`, `lib/import-history.ts`, `lib/neighbour.ts` and `lib/mentor.ts`. No real neighbour, pastor, utility engineer, Zimbabwean security trainer or Shona or Ndebele speaker took part.

**Stop rule: the cap.** The run setting was three iterations. Iteration 3 still made small additions, so this is **not** a fixed point. When the run stopped, no finding of severity 8 or more was open, every completion criterion was answered, and one minor change was still disputed (G1-filter, below).

---

## Intent (the author's, from the brief)

Reports follow a Pareto pattern. A few physical root causes explain most of what neighbours raise, often across topics that look unrelated. One feeder fault can cut the power, stop the water pumps and spoil the clinic fridge. One burst trunk sewer can put sewage in the lanes, make the taps dirty, raise cholera fears and wash out a road. Seedwork should group voices around their likely root causes and rank the causes by how much each one explains, so the pastor and the neighbours know what to fix first. The AI proposes; the pastor decides.

The design must not become any of these:
- accusatory: it never blames people, officials, parties or corruption;
- a surveillance aid;
- open to spam;
- an over-engineered scoring system;
- a claim of certainty: a cause is "likely", never "the cause".

## Completion criteria

- Q1: What is a root cause, relative to topics?
- Q2: How does a voice link to a cause, who proposes the link and who decides?
- Q3: How are causes named, and how is non-accusatory naming enforced?
- Q4: How is the Pareto view on Listening computed and worded, and why is it hard to game?
- Q5: How do seeds change?
- Q6: What do neighbours and mentors see?
- Q7: What goes in the pilot, and what waits?
- Q8: Is "seed" the right word in the UI?

## Run settings

- **Disagreement measure:** the share of claims either reviser touched where the two revisions differed in substance.
- **Tolerance:** 35%.
- **Scope:** all claims in iteration 1, then only the disputed claims and new findings.
- **Cap:** 3 iterations.
- **Locking:** a claim is locked once it stays unchanged across two accepted iterations.

## Counterexamples from the repo

- **X1.** "The pump stopped when the power stopped." appears 11 times in the one-year simulated history. All 11 are filed under power, across 7 suburbs (Kambuzuma ×5, Glen View, Highfield, Glen Norah, Hatfield, Mbare, Kuwadzana). Matching on cause type without place would merge them into one "pump station" about 20 km wide.
- **X2.** "People are talking about cholera again. I want the tap fixed, not a rumour." appears 7 times, in 7 suburbs. A cause that links sewage to taps names a disease risk to neighbours.
- **X3.** The simulated history is 37 template sentences spread at random over about 11 suburbs. It has no causal structure, so any Pareto headline drawn from it is an artefact of the generator.
- **X4.** "A pile started on the corner." The natural cause name, "illegal dumping", blames neighbours.
- **X5.** School fees and ambulances have no physical fault a church can locate. The only "why" is money or administration.
- **X6.** Where and rough area are both optional. In the simulated history, a rough area exists only for voices with a photo.
- **X7.** Seed names travel: to Nostr when publishing is on, to the neighbour view, and to a mentor if the seed list is shared.
- **X8.** The app must work with no LLM key.
- **X9.** A rule locked in round 1: a voice joins a seed only if it names the seed's place.
- **X10.** A tester said, "idk what a seed is exactly." `docs/naming`: in Pentecostal Zimbabwe, "sow a seed" means giving money to the prophet. The sn and nd glossary already says basa / umsebenzi ("the work").

Found during the run:
- **N1.** No code turns a rough area (rounded lat/lng) into a suburb.
- **N2.** `seedPlace()` reads a seed's place only from a "Suburb. …" prefix of 1–3 capitalised words.
- **R1.** The import defaults `church.suburb` to "Harare", a whole city (`lib/import-history.ts:72,117`).

---

## Iteration 1 (all claims in scope)

Ledger v0 had 23 claims, and the panel raised 23 findings. The panel was the anchor, an adversary, a minimalist, a utility engineer, a Zimbabwe digital-security trainer, a Harare pastor and an LLM implementer. The findings of severity 8 or more:

- **F1** (8, counterexample X1): a cause type without a place merges voices that are far apart.
- **F3** (9): names travel, and some cause types blame by implication: "treatment works without chemicals" (funding), "illegal connections", "vandalised transformer", "illegal dumping".
- **F5** (8): counting the brain's own proposals in X% lets the model manufacture the Pareto.
- **F13** (8, X9): linking through a cause would bypass the place gate.
- **F18** (8, X3): a demo Pareto drawn from random templates would be invented.

| Claim | Reviser A | Reviser B | Consensus |
| --- | --- | --- | --- |
| C1: layer above topics | keep | keep | keep |
| C2: cause catalogue | physical chains only; no types for school-fees or ambulance; health label | same | **change** |
| C3: cause instances | drop "fixed" (read it from the seed's harvest); one suburb per cause | drop "fixed" | **change** |
| C4: voice link | `{causeId, status}` | `{causeId, by}`; state follows the cause | **disputed** |
| C5: proposal | place from words or Where only (N1) | also rough area resolved to a suburb | **change**: place required and topic must be in the type's topics; **disputed**: where the place comes from |
| C6: "Look for shared causes" button | delete | delete | **delete** |
| C7: pastor confirms | as a group, in one tap; take one out; free text with a non-blocking note | same | **change** |
| C8: enum and server-built name | same | same | **change** |
| C9: headline | confirmed causes only; denominator is every voice | same | **change** |
| C10: weight | distinct (day, rough area) | distinct (day, place) | **disputed** |
| C11: "likely" | proposed = "possible", confirmed = "likely" | same | **change** |
| C12: seed targets a cause | harvest stays the fix on the ground; reports are only evidence | same | **change** |
| C14: join through a cause | only if confirmed and the place is named | same | **change** |
| C15: receipt | confirmed causes only | same | **change** |
| C17: mentor | counts only | same | **change** |
| C19: later | merging across suburbs moves here | same | **change** |
| C20: wording | "the work" | "the work" | **change** (both chose the same word) |
| C22: two confidence levels | delete | delete | **delete** |
| C23: demo | labelled SIMULATED; no scripted cluster | same | **change** |
| C24: new | lint test on the catalogue | naming rule plus lint test | **new** |

Error estimate: 3 of 24 claims disputed (12.5%), within tolerance, so the step was accepted. F2 (merging a feeder across several suburbs) went to "later" in both revisions.

## Iteration 2 (scope: C4, C5, C10, and the parts of C9, C12, C13 and C16 that new findings touched)

New findings:
- **F24:** there is no list of known places.
- **N1:** no area-to-suburb resolver exists.
- **F27** (7, counterexample by construction): every linked voice carries its cause's own place, so "distinct (day, place)" reduces to "distinct days". Ten neighbours on one day would count as 1, and one sender on ten days as 10. Rough area is opt-in, so Reviser A's version counts every voice without an area separately.
- **F28:** should the headline cut at the top 3?
- **N4:** should a line explain the voices that have no place?
- **N2:** the prefix that `seedPlace` reads.
- **F26:** a seed could show two different counts.

| Claim | Reviser A | Reviser B | Consensus |
| --- | --- | --- | --- |
| C4 | bare `causeId`; state follows the cause; drop `by` | `{causeId, by}`; state follows the cause | **change** (state follows the cause); `by` **disputed** |
| C5 | known places = church suburb + seed places + Where values; exactly one match; no rough area; a rejected type+place is not proposed again | same known places; no rough area | **change**; >1 match and the rejected rule **disputed** |
| C10 | count voices; the same sentence on the same day counts once | same (B wanted "per sender", but no sender id exists) | **change** |
| C9 | all confirmed causes; no top-3 cut | same, plus an N4 line | **change**; N4 line **disputed** |
| C12 | summary starts "{place}. "; linked voices join at planting | summary prefix | **change** (prefix); joining at planting **disputed** |
| C13/C16 | one count: voices joined to the seed (`seedId`) | same, plus a "linked, not joined" list | **change** (one count); list **disputed** |

Accepted: the agreed parts are within tolerance.

## Iteration 3 (scope: the disputes from iteration 2, plus G1–G4)

New findings:
- **G1** (5): Where is free text, so a Where value such as a party office could become a "known place" and end up in a cause name built from the template. C7's free-text note never sees that name.
- **G2** (4): one receipt could show two different counts.
- **G3** (4): a voice can auto-link to a cause the pastor already confirmed.
- **G4** (3, counterexample from the repo): `cause.place` must fit the shape `seedPlace` reads.

| Item | A | B | Consensus |
| --- | --- | --- | --- |
| `by` field | drop: the brain links only when the voice arrives, so the field has nothing to guard | drop (B changed sides on that argument) | **drop** |
| Voice names two places | no proposal; a place nested inside a longer one counts once | same (`attachSeed` precedent) | **change** |
| Rejected type+place | never re-proposed | same | **change** |
| Line about voices with no place | reject | reject | **rejected** |
| Join at planting | linked voices that name the place join | all linked voices join | **change**, in A's form, which is stricter and keeps X9 for hand-linked voices; B gave the same reason: "every linked voice names the place" |
| "Linked, not joined" list | reject | reject | **rejected** |
| G1 | keep Where values as known places, but drop any that hit the banned list or fail the place shape | keep them; shape check only; the pastor is the guard | **shape filter accepted**; **banned-list filter disputed** |
| G2 | joined voice: seed line only; otherwise the cause line if the cause is confirmed | same | **change** |
| G3 | accept the auto-link; no "new since" marker | same | **accept** |
| G4 | blocking shape check on the place, including the pastor's | same | **change** |

Stop: the cap was reached. No finding of severity 8 or more is open, and Q1–Q8 are answered.

**Locked** (unchanged across iterations 2 and 3): C1, C2, C7, C8, C9, C10, C11, C13, C14, C16, C17, C18, C19, C20, C21, C23, C24.

**Still open:** C3, C4, C5, C12 and C15 changed in iteration 3.

---

## Final ledger

**The model**

1. **C1.** A root cause is a layer above topics. Topics stay as symptom labels, so neighbour counts, mentor totals, the Brain graph and i18n keep working.
2. **C2.** A cause catalogue in the brain lists allow-listed cause *types*, and only for physical chains. Each type has:
   - an id and a name template;
   - its symptom topics (the chain; the brain may link a voice only if the voice's topic is in this list);
   - symptom keywords for the no-key fallback;
   - how to check the cause on the ground;
   - a harvest hint;
   - an optional "health risk" label.

   No type is rooted in school fees or ambulances. Voices on those topics stay unlinked, though a road type may list ambulance as one of its symptoms.
3. **C3.** The church doc holds cause *instances*: `{id, typeId, place, name, status: proposed|confirmed|rejected, createdAt}`. `place` is one suburb of 1–3 capitalised words (the shape `seedPlace` reads). "Fixed" is not stored; it is read from the harvest of a seed that targets the cause.
4. **C4.** A voice has an optional `causeId`, like `seedId`, and at most one cause. The link has no state or author of its own; it reads as its cause's status. Taking a voice out clears `causeId`; moving it or linking it by hand sets it. The brain sets `causeId` only when the voice arrives. A new voice that matches a confirmed cause (same type and place) links to it directly and counts at once. The pastor can take it out.

**Proposing and deciding**

5. **C5.** The brain proposes in the same request as classify.
   - The model, or the catalogue keywords when there is no key, picks only a type id.
   - The server finds the place: the one *known place* the voice names, as a whole word (`namesPlace`, with locative prefixes), in its words or Where.
   - *Known places* are the church's suburb, the places of seeds, and the Where values on the church's voices. Each must fit the place shape.
   - If the voice names no known place or two of them, there is no proposal. A place nested inside a longer matched place counts once.
   - The voice's topic must be among the type's symptom topics.
   - A rough area is never turned into a suburb.
   - The link goes to an existing proposed or confirmed cause of the same type and place. If that cause was rejected, there is no link and no new cause. Otherwise a new proposed cause is made.
6. **C6.** Deleted. There is no batch button.
7. **C7.** The pastor confirms or rejects a proposed cause, with all its links, in one tap. The pastor can take one voice out, move it, or link a voice by hand. The pastor may also write a cause by hand. If that name hits the banned list, a non-blocking note says: "Neighbours may see this name. Naming the broken thing is safer." A place that does not fit the shape is refused, with "Write the suburb as one to three words, each starting with a capital letter."
8. **C8.** The model's type id is an enum. The server rejects unknown ids, finds and checks the place, and builds the name from the template. Free text comes only from the pastor.

**Prioritising**

9. **C9.** Listening opens with: "These N likely causes explain X% of what neighbours raised in the last 30 days."
   - N is every confirmed cause, ranked. There is no top-3 cut.
   - The denominator counts all voices in the window, on every topic, in the C10 unit.
   - Below the headline: "Possible shared causes to check": the proposed causes with their counts and no percentage.
10. **C10.** The count is voices, with the same sentence (the `groupedQuotes` key) on the same calendar day counted once. The numerator and denominator use the same unit. Causes are ranked by this count. "Health risk" is a label and never changes the count.
11. **C11.** A confirmed cause reads "likely cause", and a proposed one reads "possible shared cause". The app never says "the cause". Only confirmed causes count in X%.

**Seeds** (in the UI, "the work"; see C20)

12. **C12.** A seed may target a confirmed cause (`seed.causeId`) and be planted from it. Its summary starts "{cause.place}. ". When it is planted, each voice linked to the cause that names the place joins the seed (`seedId`). The harvest goal defaults from the type's hint and stays the fix on the ground. Joined reports are evidence only and never set the harvest.
13. **C13.** The seed page lists the reports joined to it, grouped by topic.
14. **C14.** A voice joins a seed through a cause only when the cause is confirmed, the seed is growing, and the voice names the cause's place. The round-1 place gate stands.
15. **C15.** If a voice joined a seed, the receipt shows only "You and N others raised this" (N counts voices on the seed). Otherwise, if the voice is linked to a confirmed cause, the receipt says "Your report may share a cause with N others" (N in the C10 unit). A proposed link adds no text.

**Who sees what**

16. **C16.** In the neighbour view, the pages for the work show the count of joined reports, the same number the receipt uses. Causes that were never planted are never shown, and neither is the word "cause".
17. **C17.** Mentors see counts only: the number of confirmed causes and the share of 30-day voices they explain. They never see names, types or places.

**Pilot and later**

18. **C18.** No D1 migration is needed. Causes and links live in the church doc JSON.
19. **C19.** For later:
    - merging causes of the same type across neighbouring suburbs (spans of a feeder or a trunk sewer);
    - turning a rough area into a suburb;
    - clustering on the map;
    - automatic discovery of clusters;
    - aggregation across churches;
    - numeric confidence.

**Wording and naming**

20. **C20.** "Seed" stays in the product name only. The English UI says "the work" ("Start the work", "This work is fixed"), the same word the sn and nd UI already uses (basa / umsebenzi), with no "sow a seed" money sense. The garden stage names stay.
21. **C21.** Name template: "{physical thing} {state} in {place}", with the state taken from a fixed set (off, without power, broken, blocked, burst, missing, flooded, full, not collected). Example: "Pump station without power in Glen View". *Rendering note:* the iteration-1 state list left out "without power" and "not collected" while using them in examples. They are listed here as wording, not as a change of substance.
22. **C22.** Deleted. The status is the confidence.
23. **C23.** The demo import runs the same rules over the simulated history. Anything it shows is labelled SIMULATED, `export.json` is not edited, and no cluster is scripted. Few causes, or none, is an acceptable result.
24. **C24.** Catalogue naming rule: a type names a physical thing and its state. It never names an act, an actor, a reason, or a disease, and never uses a word about vandalism, theft, illegality, corruption, mismanagement, funding, a party or an official. A unit test lints the catalogue against the banned list.

## Answers to the completion criteria

- **Q1.** C1, C2, C3. A cause is a layer above topics, not a replacement.
- **Q2.** C4, C5, C7, C8. Many voices link to one cause. Confidence is the status: the brain proposes ("possible"), the pastor confirms ("likely") or rejects.
- **Q3.** C21, C24 and C8 cover the brain. C7 covers the pastor (a note, not a block, because the pastor owns the moral voice, decision 3).
- **Q4.** C9, C10, C11. The view resists gaming because:
  - only the pastor's confirmed causes enter X%;
  - a place is required;
  - the same sentence on the same day counts once;
  - the existing per-IP and per-church rate limits still apply;
  - the type and place are a closed set, not free model text.
- **Q5.** C12, C13, C14, C15.
- **Q6.** C15, C16, C17.
- **Q7.** C18 and C23 are the pilot; C19 is for later.
- **Q8.** C20.

## Disputed at the stop

- **G1, the banned-list filter on known places.** Reviser A wants Where values that hit the banned list removed from known places. Reviser B says the pastor's confirmation is enough. Neither side has a counterexample. One argument favours A: C7's note covers only names the pastor writes, but a template name built from a neighbour's Where ("… in Zanu Office") never passes through C7. **The orchestrator recommends A's filter.** It is one line in `knownPlaces()` and invents no threshold, but it is the author's call. The build spec marks it as recommended.

## Minority report (findings that were not fully resolved, or that matter beyond the loop)

1. **The Pareto claim rests on catalogue authoring, not on code** (Reviser A N3, severity 4, X1). Topics cross only where a type's topic list says they do. A thin or wrong catalogue makes the Pareto view look flat or misleading. The catalogue needs review by someone who knows Harare's water, sewer and ZESA network. The repo has nobody who does.
2. **One suburb per cause splits real causes** (F2, severity 6). A feeder or a trunk sewer crosses suburbs, so in the pilot one fault can show as two or three confirmed causes of the same type. That is visible and honest, but it understates the Pareto. Merging is listed under C19.
3. **X% will read low** (N4, rejected 2–0). Voices with no place never link but still count in the denominator. Revisers found this honest. A pastor may still read "explains 18%" as "the tool doesn't work". Watch for it in the pilot.
4. **"Report fatigue" can fake a fix** (F16, severity 7, resolved by keeping harvest as the fix on the ground). The pull to read "reports stopped" as "fixed" stays strong in the UI. The harvest screen must not suggest it.
5. **The demo cannot show the idea honestly** (F18, severity 8, resolved by labelling). Because of X3, the Hills demo will show a few proposed per-suburb causes (for example, Kambuzuma's five pump-and-power voices) and no confirmed headline until someone confirms one live. Any pitch use must say "simulated".
6. **Shona and Ndebele words for "cause"** are not in the glossary. Candidates: sn *chikonzero*, nd *imbangela*. NEEDS NATIVE-SPEAKER CHECK, including whether the word leans towards "who is to blame".
7. **`church.suburb` = "Harare"** (R1). The default fits the place shape, so on imported churches a whole city becomes a known place. That is exactly the X1 failure. The build must exclude the city default (spec below).

## What this result means

This is the state of the concept after three capped iterations of this operator, anchored to the author's intent. It is not proof of correctness. The simulated data cannot test the Pareto claim (X3). The real tests are a pilot church's actual voices, a review of the catalogue by someone who knows the local networks, Evan or a pastor reading the Listening headline, and a native speaker reading the new words.

---

## Build spec

### Data model (`lib/domain.ts`), no D1 migration

```ts
export type CauseStatus = "proposed" | "confirmed" | "rejected";
export type Cause = {
  id: string;            // newId("cause")
  typeId: string | null; // null = written by the pastor
  place: string;         // 1–3 capitalised words (seedPlace shape)
  name: string;          // built from the type template, or the pastor's text
  status: CauseStatus;
  createdAt: number;
};
// Voice:  causeId?: string
// Seed:   causeId?: string
// Church: causes?: Cause[]   (optional: older docs have none)
```

Voices archived to `voices_archive` keep `causeId` inside their JSON. Counts use only the voices in the doc, which is fine for a 30-day window.

### Knowledge base: `brain/causes/` (also `brain-seed/causes/`)

- Add `"causes"` to `FOLDERS` in `lib/brain.ts` and to `folders` in `scripts/pull-brain.mjs`.
- Write one file per type. The frontmatter uses flat `key: value` lines, the form `parseFrontmatter` reads, with lists comma-separated.

```markdown
---
id: pump-station-no-power
thing: Water pump station
state: without power
topics: water, power
keywords: pump, pumps, borehole pump, no pressure, mvura, amanzi
health_risk: yes
---
## How to check
Do the taps fail at the same hours the power is off? Is the pump house on this street silent?
## Harvest when
Water runs at the posted times for two weeks with the pump station powered.
## Care in the wording
Describe the pump and the hours. No guesses about why.
```

Starter set. Every type has a "Care in the wording" section.

| id | name template | topics (chain) | health risk |
| --- | --- | --- | --- |
| `feeder-off` | Power off longer than the schedule in {place} | power, water, medicine, sewage | yes (clinic cold chain, sewage pumps) |
| `transformer-broken` | Transformer broken in {place} | power, water, medicine | yes |
| `pump-station-no-power` | Water pump station without power in {place} | water, power | yes |
| `water-main-burst` | Water main burst in {place} | water, roads | no |
| `borehole-broken` | Borehole broken in {place} | water | no |
| `sewer-burst` | Sewer burst in {place} | sewage, water, roads | yes (never name a disease) |
| `sewer-blocked` | Sewer blocked in {place} | sewage, refuse | yes |
| `drain-blocked` | Storm drain blocked in {place} | roads, sewage, refuse, wetlands | yes |
| `refuse-not-collected` | Refuse not collected in {place} | refuse, sewage | yes |
| `road-washed-out` | Road washed out in {place} | roads, ambulance, medicine | no |
| `wetland-filled` | Wetland ground filled in {place} | wetlands, water, roads | no |

Excluded by C24: anything about chemicals or funding, illegal connections, vandalism, dumping, and any named office or party. `borehole-broken` lists only `water`: queuing before school is a symptom of the water fault, and school-fees is the wrong topic for it.

Update `brain/prompts/classify.md` to return `{ nodeId, title, summary, issueId, isNew, causeType }`, where `causeType` is one of the catalogue ids or `null`. Tell the model to choose the type only from the listed ids and never to name a place or a reason.

### Library: `lib/causes.ts` (new)

- `loadCauseTypes()`: parses `brain/causes`.
- `BANNED`: the shared word list (vandal, theft, steal, illegal, corrupt, mismanag, fund, budget, party, ZANU, CCC, councillor, minister, official, cholera, typhoid, outbreak, …). `lintName(text): boolean`.
- `placeShapeOk(text)`: the same regex as `seedPlace`, without the trailing ". ".
- `knownPlaces(church)`: the church's suburb (**excluding the import default "Harare"** and any value equal to a city name), the `seedPlace` of each seed, and `placeLabel(voice.where)` for each voice. Title-cased and deduplicated. Each must pass `placeShapeOk`. *Recommended (G1, disputed):* also drop any that fail `lintName`.
- `namedPlace(said, places)`: the one match from `namesPlace`, with nested matches collapsed, otherwise `null`.
- `proposeCause(church, voice, typeId)`: implements C5 and mutates `church.causes` and `voice.causeId`.
- `countUnit(voices)`: the C10 dedupe (key = `spoken(text).trim().toLowerCase()` + calendar day).
- `pareto(church, now, days = 30)`: returns `{ confirmed: {cause, count, byTopic}[], proposed: […], explained, total }`.
- `nameFor(type, place)`: builds the name from the template.

### API

- **`POST /api/voice`.** Inside the existing `classify`, read `causeType`. With no key, score the catalogue keywords on the words plus Where, take the single best type, and ignore ties. After the topic, run `proposeCause` inside the `mutateChurch` callback, before `attachSeed`. Extend `attachSeed` so that a confirmed cause with a growing seed (`seed.causeId === voice.causeId`), where the voice names the place, sets `seedId`. That lets a water voice join a power-cause seed. Receipts follow C15: add `causeOthers?: number` to the receipt protobuf, set only when the voice has no `seedId` and its cause is confirmed.
- **`POST /api/cause`** (new, steward only via `requireSteward`, `SEED_CHURCH_LIMIT`). Ops:
  - `confirm {causeId}`
  - `reject {causeId}`: also clears the `causeId` of its voices
  - `unlink {voiceId}`
  - `link {voiceId, causeId}`
  - `create {name, place}`: free text; refused if `!placeShapeOk(place)`; returns a `warn: true` flag when `lintName(name)` hits, and saves anyway

  None of these ops publish to Nostr.
- **`POST /api/seed` op `plant`.** Accept `causeId` (it must be confirmed). Set `seed.causeId`. Set `topicId` to the most common topic among the cause's linked voices (a seed still needs one). Start the summary with "{place}. ". Default the goal line from the type's "Harvest when". Join the linked voices that name the place.
- **`GET /api/church/[id]`.** The steward gets `causes` in the doc. `neighbourView` adds nothing, because it is an allow-list; check that `causes` and `causeId` do not leak.
- **`lib/mentor.ts`.** Add `confirmedCauses: number` and `explainedShare30: number` to `MentorTotals`.

### UI per role

- **Pastor, Listening (`app/pastor/voices`).**
  - A new card sits above the topic cards. Headline per C9. Then a ranked list of the confirmed causes, each with:
    - its name;
    - its count;
    - topic chips ("Power 12 · Water 7 · Clinic medicine 3");
    - a "Health risk" label where the type has one;
    - "Start the work" (to `/pastor/plant?cause=<id>`), or "Open the work" if a seed targets the cause.
  - "Possible shared causes to check" lists each proposed cause with its count, topic chips and two sample quotes, plus two inline buttons: **"Yes, likely the same cause"** and **"No"**.
  - A linked quote in a topic card shows a small "Take out". An unlinked quote shows "Link to a cause", an inline list (no dialogs).
  - "Name a cause yourself" is an inline two-field form (name, place) with C7's note and the shape error.
  - The empty state reads: "No likely causes yet. When you confirm one, it shows here."
- **Pastor, Plant.** `?cause=` prefills the name (the cause name, which the pastor can edit) and the harvest line.
- **Pastor, the work's page.**
  - A "Likely cause: {name}" line.
  - "Reports joined" grouped by topic.
  - The harvest check adds "Last report joined: {date}" as evidence only. No "reports stopped" wording.
- **Neighbour.**
  - Receipts per C15. New key: `receipt.mayShareCause` = "{count, plural, one {Your report may share a cause with # other.} other {Your report may share a cause with # others.}}"
  - Nothing else changes, and the word "cause" appears nowhere else.
- **Mentor.** One line per church: "{n} likely causes · explain {x}% of the last 30 days". No names.
- **Wording (C20), as a separate change.**
  - Replace "seed" with "the work" in the English UI strings (`lib/i18n/messages/en/*.ts`, about 130 occurrences). For example, "Plant a seed" becomes "Start the work", "Open seed" becomes "Open the work", "It is not part of a seed yet." becomes "It is not part of the work yet.", and "Here a seed is a problem we fix together." becomes "Here the work is a problem we fix together."
  - Keep the stage names and the Garden.
  - The route names (`/seed/`) and the code identifiers stay.

### i18n

- Add en keys for every new string.
- Add sn and nd drafts marked DRAFT.
- Add glossary rows for "likely cause" and "possible shared cause" (NEEDS NATIVE-SPEAKER CHECK).
- Put the receipt line and the mentor line in the review checklist's "who sees what" section.

### Demo

`lib/import-history.ts` runs `proposeCause` with the keyword path over the one-year window. The causes stay proposed, and the Listening card shows a SIMULATED tag. Expected result: small per-suburb proposals, for example "Water pump station without power in Kambuzuma" with 5 voices. Do not edit `export.json`.

### Tests (vitest, `test/causes.test.ts`)

1. **Catalogue lint (C24):** every type's template, thing and state pass `lintName`, and every `topics` entry is a real topic id.
2. **X1:** the 11 "pump stopped" voices across 7 suburbs give 7 different causes, never one.
3. **No place, no proposal:** a voice with no Where and no named place gets no `causeId`.
4. **Two places:** "Glen View and Budiriro" gives no proposal. "Glen View" with a known place "Glen" counts as one place.
5. **Topic gate:** a school-fees voice never links. A power voice links to `pump-station-no-power`, but not to `sewer-burst`.
6. **A rejected type+place is not proposed again;** a hand link still works.
7. **Auto-link to a confirmed cause** (G3) counts at once; `unlink` removes it.
8. **C10:** the same sentence twice on one day counts 1, on two days counts 2. Numerator and denominator use the same unit.
9. **C9:** X% uses confirmed causes only; proposed causes add 0.
10. **C14 / X9:** a water voice joins a power-cause seed only when the cause is confirmed and the voice names the place.
11. **C12:** a seed planted from a cause has the "{place}. " prefix, `seedPlace` reads it back, and the linked voices that name the place get `seedId`.
12. **C15 / G2:** a joined voice's receipt carries no `causeOthers`. A voice linked to a confirmed cause with no growing seed carries it. A proposed link carries nothing.
13. **Privacy:** the `neighbourView` JSON contains no `causes`, no `causeId` and no cause name, and `mentorTotals` contains no cause names, types or places.
14. **R1:** a church whose suburb is "Harare" (the import default) does not offer "Harare" as a known place.
15. **G4:** `create` with the place "near the bridge by the market" is refused.
16. **No key:** with `TFF_API_KEY` unset, the keyword path proposes the same causes as tests 2 and 5.
17. **(If G1 is adopted)** a Where value that hits the banned list never becomes a known place.

One Playwright journey: the pastor opens Listening, confirms a possible cause, starts the work from it, and a neighbour's water voice naming that suburb gets "You and N others raised this".

### Left for later (C19)

- merging causes across suburbs;
- turning a rough area into a suburb;
- clustering on the map;
- automatic cluster discovery;
- aggregation across churches;
- numeric confidence;
- a home-screen nudge to check possible causes;
- a "new since you confirmed" marker (G3 was accepted without one).

---

## Decisions taken at build (4 Dec 2026)

- **G1: reviser A adopted.** A Where value that hits the banned list never becomes a known place (`cleanPlace` in `lib/cause-core.ts`).
- **R1 fixed.** A whole city ("Harare", and the other city names in `CITY_NAMES`) is never a known place, from any source. The vendored history's place, "Harare high-density suburb", fails the place shape and is dropped too.
- Known places drop a trailing section number ("Glen View 7" reads as "Glen View"). A value typed all in lower case is title-cased; a mixed-case value must already fit the shape, so a phrase never becomes a place.
- "Shared" means at least two reports: a proposed cause with one linked voice is stored but listed under "Possible shared causes to check" only when a second report links to it.
- The "seed" to "the work" English pass (C20) is a separate change. New strings use "the work".

## Addendum: reasoned causes with news evidence (user decision)

The author changed C2, C5 and C8 after the run. Where this addendum and the ledger disagree, this addendum wins.

1. **The catalogue is hints, not an allow-list.** `brain/causes/` lists common physical causes and their symptom chains as examples for the model. The model may reason towards a cause that is not in it. The automatic per-voice proposal (C5) stays cheap and catalogue-based: the classify call returns a catalogue id or null, and with no key the catalogue keywords pick one.
2. **"Look for a shared cause" (the pastor asks).** On Listening, each place with at least two reports in the last 30 days has a button. One tap is one model call plus a few news searches, under the existing `MODEL_LIMIT`. This brings back C6's button in a narrower form: one place, on request, never in the background.
3. **News as evidence.** `lib/news.ts` searches FairGazette's public story search (`NEWS_SEARCH_URL` in `wrangler.jsonc`, no key). Queries are built only from the place and fixed physical words, in the area form `<term> within:50mi(<Place>)` plus one near the city; if those find nothing, bare physical terms are tried. Every result is filtered in code: it must name the place (or the city, for the area form) and a physical term. Results are deduplicated, newest first, at most eight, and cached per query in the isolate. A neighbour's words, a name or a rough area never go into a query. A timeout or failure reads as "no news found".
4. **Structured output only.** The model returns `{thing, state, place, hintId, topicsExplained, confidence, reasoning, evidence, howToCheck}`. The server checks the place is the one asked about, keeps only topics raised there, trims the reasoning to two sentences, and keeps evidence only when it cites a supplied news id or URL (headline, date and source are taken from the search, not from the model). The name is built from thing + state + place, never free model text.
5. **Safety gate.** If the thing, state, reasoning or check hits the banned list, the whole answer is discarded and the pastor sees "No clear physical cause found." News links are shown to the pastor only ("From the news: …" with source and date); never to neighbours or mentors, never published. The pastor still confirms or rejects, and a rejected thing at a place is never proposed again.
6. **No key.** The button falls back to the catalogue keywords over the place's voices (the type most of them point to; a tie gives none). No news is searched.
