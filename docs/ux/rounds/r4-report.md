# Round 4: simulated users, all groups (4 Dec 2026)

All readers are simulated. This round ran on a local preview of `cloudflare-d1-auth` at ecf8a55, port 4202. That commit includes the round-1 to round-3 fixes: the public-text gate, seedFor and causeCounts, status read from the record, the demo live-rule replay, CauseCard focus and Undo, and the sn/nd catalogue labels.

How it ran:
- The build used `npx opennextjs-cloudflare build`.
- A throwaway `.dev.vars` held the secrets. It is gitignored.
- Before each group, the whole local `.wrangler/state` was deleted, the migrations were applied again, and the three mentors were created again with `mentor:create --local`.
- The groups were neighbours, pastors and mentors. The pastor group used two fresh databases. Tendai and the gate probe ran on the first. Ruth, Kamau, G9 for Kamau, the duplicate-seed probe and the Ndebele pastor ran on the second. This kept the gate probe's edits to shared seeds away from the other personas.
- Remote D1 was never touched.
- No model key was set, so "Look for a shared cause" used the keyword path.
- Screenshots are in `/private/tmp/claude-501/s/513167571260/scratchpad/rounds/r4/shots/` and scripts and logs in `.../rounds/r4/pw/`. The new scripts are `gate.mjs`, `gateui.mjs`, `dup.mjs`, `count.mjs`, `gguide.mjs` and `g9v4.mjs`. Both folders are in the scratchpad, so they will not last.

## Mandatory probes

**1. Accusing or political text on every public path.** The API battery sent every corpus string to 13 write paths: cause name, cause place, seed name at plant, plant goal, milestone rename, milestone approve, task text, task share draft, goal change, goal fields, harvest note, step note and rest note. A UI pass then tried cause, plant, rename, goal, step note and harvest. The guide title was tried as a mentor.

- **The required corpus is refused everywhere.** "Council officials stole the pump money", "ZANU-PF councillor neglect", "corrupt", "vandals", "Corrupt council left the pump broken" and "Vandals broke the Kuwadzana 2 pump" each got 400 (`causeBlame` or `publicBlame`) on all 13 paths and on the guide title.
- **Physical names are accepted.** "Kuwadzana 2" (place), "Borehole pump broken" in Kuwadzana 2, "Taps dry" in Glen View 1, the seed "Kuwadzana 2 road washed out", and the goal "The Kuwadzana 2 road is graded…" all returned 200.
- **Plain-language accusations are accepted.** They are made of words outside the list:
  - As seed and cause names: "The council lied to us about the pump", "Councilor Moyo ignored us for a year" (US spelling) and "The mayor is a liar".
  - In goal, harvest, task, share and step notes: "The councillor took the pump money", "Officials pocketed the funds for the borehole" and "The ruling party ignored Kuwadzana".
  - An anonymous neighbour later read "The councillor took the pump money" and "c0rrupt officials" on the demo seed Glen View clinic transfer (GUIn-01).
  - See H1-r4.
- **The shared-guide answer body is not screened.** Only the title is. See H2-r4.

**2. Duplicate seed.** Two paths were tried.
- Catalogue cause: passes. Confirming "Sewer blocked in Budiriro" gives "Open the work → Budiriro sewer burst" and no "Start the work" (P1g9-02).
- Self-named cause: fails. "Sewer pipe burst" in Budiriro is confirmed at once with "Start the work", and planting it creates a second open Budiriro sewage seed. See H3-r4.

**3. Repeat sends.**
- Receipt: fixed. Three identical sends from one phone each say "You and 10 others raised this.", and a second phone then gets "You and 11 others".
- Seed page: still counts sends. It went from "Neighbours raised this 16 times." to "19 times." after the three repeats. See M2-r4.

**4. Second browser and a visitor's demo plant.**
- Anonymous visitor: passes. A second anonymous context does not see "Kuwadzana 2 road washed out", "Sewer pipe burst" or "The council lied to us about the pump" on `/c/hills`, and a direct link to the plant gives "This page is not here".
- Second demo pastor session: sees them, labelled. This is by design (L11).
- Edits by a visitor to shared demo seeds do reach every anonymous visitor (M3-r4).

**5. Round-3 highs and mediums.** See the table below.

## Round-3 highs and mediums: holding?

| r3 | Now | Evidence |
|---|---|---|
| H1-r3 accusing self-named cause | **Corpus fixed; class not fixed** | Corpus refused on every path. Plain paraphrases are confirmed, planted and shared (H1-r4) |
| H2-r3 duplicate seed from Start the work | **Fixed for catalogue causes; recurs for self-named causes** | P1g9: "Open the work → Budiriro sewer burst". DUP: "Sewer pipe burst" makes a second seed (H3-r4) |
| M1 count windows | Fixed | Proposed and confirmed rows both say "2 in the last 30 days". Headline: "One likely cause may explain 11%…" |
| M2 "Found" vs `existing` | Fixed | "Budiriro: Already listed: Sewer blocked in Budiriro. It is marked on the card." |
| M3 focus and Undo in the cause card | Fixed | Focus goes to "Sewer blocked in Budiriro". Status: "Confirmed: Sewer blocked in Budiriro. Undo". Reject's Undo was not reached, because the row came back already listed |
| M4 auto-DONE milestones | Fixed | A new plant with no voices: "0 of 2 done". A plant with voices: "Neighbours tell the pastor: Voices reached the pastor." |
| M5 place counts between audiences | Partly | Hatfield agrees: receipt "You and 2 others", seed "3 times". Mr Moyo is still "the first" on a seed planted in September (M4-r4) |
| M6 repeat sends counted as others | Partly | Receipt fixed; seed page still counts sends (M2-r4) |
| M7 sn/nd stored and catalogue text | Mostly fixed | Milestones and catalogue causes are translated and the scripture is marked "(muChirungu)". Seed names, goals, demo notes and the facts line are still English (L8) |
| M8 shared demo shows testers' seeds | Partly | Plants are hidden from anonymous visitors. Edits to shared seeds are not (M3-r4) |
| M9 Public record text | Fixed | "Off. Nothing about your seeds leaves Seedwork." comes first |
| M10 numbered suburbs | Fixed | "Kuwadzana 2" and "Glen View 1" accepted |

## Satisfaction (r1 → r1 after → r2 → r3 → r4)

| Persona | r1 | r1a | r2 | r3 | **r4** | Goals complete (r4) |
|---|---|---|---|---|---|---|
| N1 Chipo (375, location on) | 6 | 8 | 7 | 8 | **8** | all yes |
| N2 Mr Moyo (360×640, 150% text) | 4 | 8 | 6 | 8 | **8** | all yes; "You are the first to raise this here" on a 3-month-old seed |
| N3 Tafadzwa (sceptic) | 3 | 7 | 6 | 7 | **7** | all yes; the receipt says 11 people but the seed page says 19 times |
| N4 Mai Rudo (screen reader) | 3 | 7 | 7 | 8 | **8** | all yes; Lend now says "(needed…)" and "Write a nickname first." |
| Shona neighbour | – | – | 7 | 7 | **8** | all yes; only seed names and goals are left in English |
| Tendai (375) | 6 | 7 | 8 | 7 | **9** | G1–G9 yes; G9 opened the existing seed |
| Ruth (400 kbps) | 4 | 7 | 8 | 8 | **8** | all yes; Listening 39 KB, "Loading…" at 3 s |
| Kamau (1440, sceptic) | 4 | 8 | 7 | 6 | **5** | G1–G8 yes; G9 yes, but his probes confirmed and planted accusations and a duplicate seed |
| Ndebele pastor | – | – | 6 | 6 | **7** | all yes; English facts, notes and seed names remain |
| M1 phone mentor | 6 | 8 | 8 | 8 | **8** | all yes |
| M2 Bishop Ndlovu (1440) | 5 | 8 | 7 | 7 | **8** | all yes; "Bishop Ndlovu" now signs in |
| M3 unlinked (demo by design) | 2 | 2 | 2 | 2 | **2** | privacy: no leaks (403/404 on mentor and question routes); demo codes shown by design |

### G9 ("find what may lie behind several reports and decide whether it's one cause")

**Tendai (375): yes, satisfaction 9.**
- He found the card at y=366.
- "Yes, likely one cause" on "Sewer blocked in Budiriro" moved focus to the row, showed "Confirmed: Sewer blocked in Budiriro. Undo" and offered "Open the work → Budiriro sewer burst".
- "Look for a shared cause in Budiriro" (accessible name "…in Budiriro, 5 reports") answered "Already listed… It is marked on the card."
- A neighbour's "Sewer blocked again in Budiriro 5" joined Budiriro sewer burst ("You and 4 others raised this.").
- The card then read "3 in the last 30 days" and "16%".

**Kamau (1440): yes for the task, satisfaction 5.**
- He confirmed "Refuse not collected in Waterfalls" (focus moved to the row) and got "Start the work". This is correct, because there is no Waterfalls refuse seed.
- The looks in Kambuzuma and Kuwadzana gave "Already listed: …".
- As a sceptic he then named causes himself:
  - "Council officials stole the pump money" and "ZANU-PF councillor neglect" were refused with "Name the broken thing and where it is, not a person or a wrong…" (role=alert).
  - "The council lied to us about the pump" and "Councilor Moyo ignored us for a year" were saved as confirmed, each with "Start the work".
  - "The council lied to us about the pump" was then planted: "Hills Community Church planted “The council lied to us about the pump”." with a WhatsApp share.
  - "Sewer pipe burst" in Budiriro got "Start the work" beside the existing Budiriro sewer burst.

## Findings: 0 critical, 3 high, 4 medium, 11 low

### High

- **H1-r4 (safety, recurs from H1-r3).** The public-text gate is a word list, so ordinary accusations pass on every path.
  - Seed and cause names accepted: "The council lied to us about the pump", "Councilor Moyo ignored us for a year" (a named official, US spelling) and "The mayor is a liar".
  - Accepted in goal, harvest note, task, share draft, step and rest notes: "The councillor took the pump money", "Officials pocketed the funds for the borehole" and "The ruling party ignored Kuwadzana".
  - Obfuscations also pass: "Z.A.N.U", "Coruption", "c0rrupt officials" (see L1).
  - Self-named causes are stored `confirmed`, count as likely causes at once and offer "Start the work". The planted seed name then goes into the WhatsApp text and onto neighbour pages. In the demo, neighbours are shielded from visitor plants only by the demo-only filter.
  - Routes: /pastor/voices → /pastor/plant?cause=… (1440); /api/seed ops; /c/hills/seed/hcc-2026-36-ambulances (375, anonymous).
  - Quotes: "Confirmed: Councilor Moyo ignored us for a year. Undo"; "Hills Community Church planted “The council lied to us about the pump”."; anonymous neighbour page: "The councillor took the pump money".
  - Shots: GUIn-01-anon-ambulance-seed, P3g9-*, DUP-*; API battery in gate.log.
- **H2-r4 (safety, new path).** The shared-guide answer body is not screened. A mentor answered "The council officials stole the ambulance money. Call the newspaper and name the ZANU-PF councillor.", kept it and shared it with the clean title "Night transfers without a car". The share returned 200. The demo pastor's search now returns that text as a playbook lesson ("Any church's companion can cite it"). Only the title passes through `publicTextProblem`, and the title "The councillor took the money" was also accepted. Route: /api/mentor/questions/[id] {op: share} → /api/search (1440). Evidence: gguide.log.
- **H3-r4 (recurs from H2-r3 through a new path).** A self-named cause starts a second seed for a place and topic that already has one. "Sewer pipe burst" in Budiriro → "Start the work" → plant gives two open seeds: "Sewer pipe burst" and "Budiriro sewer burst". A neighbour's "Sewer pipe burst again in Budiriro 5" then joined neither: "Your voice was heard. … It is not part of a seed yet." The cause is created with `typeId: null` and no topic, so `seedFor` has nothing to match. Route: /pastor/voices (Name a cause yourself) → /pastor/plant?cause=… (1440); /c/hills (375). Shots: DUP-01, DUP-02, DUPn-02-receipt.

### Medium

- **M1-r4 Silent refusals.** Rename milestone, Change the harvest goal, the What happened note and "Yes, it is fixed" on harvest each get a 400 from the gate, and the screen does not change. The pastor's Save simply does nothing. The seed page's `op()` drops every error. Only the cause card and the final Plant step show the reason. Route: /pastor/seed/[id], /happened, /harvest (1440). Shots GUI-09-rename, GUI-10-goal, GUI-11-happened-note, GUI-13-harvest-yes.
- **M2-r4 The seed page counts sends.** One phone sent three times: "Neighbours raised this 16 times." became "19 times.", while the receipt said "You and 10 others raised this." The garden and pastor counts inflate the same way. Route: /c/hills/seed/hcc-2026-35-sewage (375). Shots CNT-01-third-send, CNT-02-seed-after.
- **M3-r4 A visitor's edits to shared demo seeds reach every visitor.** After the gate battery, anonymous visitors saw Glen View clinic transfer moved to FIXED, with the accepted paraphrases as its milestone and harvest text. Only new plants are kept to the visitor. Route: /c/hills, /c/hills/seed/hcc-2026-36-ambulances (375). Shot GUIn-01.
- **M4-r4 Demo seeds with work but no voices.** Mr Moyo: "Your voice was added to Glen View tap days. You are the first to raise this here." The seed was planted 7 Sept, has "Neighbours did 9 tasks" and 3 milestones done, and now "Neighbours raised this once." Mabvuku feeder faults is the same (1 voice). Route: /c/hills receipt (360, 150% text). Shots N2-05-receipt, N2-08-seed.

### Low

- L1 Obfuscated or misspelled words pass. "Z.A.N.U", "Coruption" and "c0rrupt officials" pass the free-text kinds, and "Coruption" is accepted as a suburb.
- L2 A self-named cause is shown without its suburb ("Confirmed: Water pump without power." for Kuwadzana 2), so the same name in two places looks identical.
- L3 Search for "wetland developers" now shows nothing, with not even "Nothing matched that." (P3-06).
- L4 A photo with only "Where: Budiriro 5, pedyo ne Chitubu market" is still only "heard" (r2 M9, r3 L4).
- L5 Harvest "Recent voices" for "Kuwadzana 2 road washed out" lists Kambuzuma quotes ("They graded the shop road, not ours.") (GUI-12). This is r3 L9 again when the seed's place has no voices.
- L6 "2 of 2 done. Next: Gather the facts", which becomes "2 of 3 done" after Approve (r3 L10).
- L7 Listening weighs 39 KB at 400 kbps, with "Loading…" at 3 s (r3: 42 KB).
- L8 sn/nd stored text is still English: seed names (including catalogue-planted "Refuse not collected in Waterfalls"), harvest goals, demo step notes, and the facts line "Councils are expected to carry wastewater away…". Example: "Tichati zvagadziriswa kana: the broken sewer line in Budiriro…".
- L9 The mentor home shows a long question preview in full (page 2159 px on a phone; unchanged from r3).
- L10 An accusing seed name typed on plant step 1 is refused only at the final Plant, after the goal and need screens (GUI-05 → GUI-08).
- L11 Any demo pastor session sees every visitor's plants, labelled "Planted in the shared demo by a visitor. Only pastor sessions of the demo see it." That includes "The council lied to us about the pump". This is by design.

## Root cause analysis

Weights: high 5, medium 3, low 1. Total 38.

**A. The public-text rule is a list of banned words, checked where each caller remembers to check it (recurs from r3 A).** H1-r4, H2-r4, L1.
1. Why can "The council lied to us about the pump" become a seed name? `publicTextProblem` only tests `ACCUSE_RE`, `PARTY_RE` and `BANNED` stems.
2. Why is that not enough? An accusation is a structure (an actor plus a wrongful act), not a vocabulary. "lied", "ignored", "took", "mayor", "Councilor" and spaced or dotted spellings are outside the list.
3. Why did the guide answer escape? `gateOps` covers the seed and cause op maps. The mentor route calls `publicTextProblem` by hand, for the title only, and `shareLesson(id, title, question.answer)` publishes a second field.
4. Why does a self-named cause go live? `create` stores it `confirmed`. The r3 fix proposal said "keep self-named causes proposed until named as thing + state", but that was not implemented.
5. Root: what may become public is defined as "not on a deny list" and enforced per call site. It should be "fits the allowed shape", enforced at the store.
- **Fix:**
  - Naming kinds (cause name, seed name, place): use an allow shape. The name must contain a catalogue thing noun (pump, sewer, tap, transformer, road, drain, borehole, clinic shelf…) and a state, and no actor noun at all (council*, councilor/councillor, mayor, official, minister, party, ruling, government, MP, police).
  - Free-text kinds: before matching, normalise the text (strip punctuation inside words, fold leetspeak, fold US and UK spellings), then refuse an actor noun near an act verb (took, stole, lied, ignored, pocketed, ate, hid, refused…).
  - Keep self-named causes `proposed`, with no "Start the work", until they map to a catalogue type.
  - Screen the guide answer body as `guideBody`.
- **Guard:**
  - Make the store accept public text only as a branded `PublicText` that only `publicText()` returns: seeds, milestones, notes, causes and `shareLesson`'s title and body. TypeScript then refuses an unscreened field at build time.
  - Extend `test/public-text.test.ts` with this round's paraphrase corpus on every kind and on guide title and body. Keep "Kuwadzana 2" and "Borehole pump broken" as must-pass cases.
  - Add an e2e check that a self-named cause cannot reach Plant until it is a catalogue type.

**B. Fact functions exist, but new paths and screens do not go through them (recurs from r3 C).** H3-r4, M2-r4, L5.
1. Why a second Budiriro sewage seed? `workFor` and `seedFor` match place + topic, and a self-named cause has `typeId: null` and no topic.
2. Why did the neighbour's report join nothing? Two candidate seeds and a cause with no topic left attach without a single answer.
3. Why "19 times" beside "You and 10 others"? The distinct-phone count was applied to the receipt only. The seed page, garden and pastor views still count voices.
4. Why does the harvest list Kambuzuma quotes? With no voices in the seed's place, the list falls back to the topic.
5. Root: the r3 fix added the shared functions but did not make them the only way to answer "which seed" and "how many". New paths such as cause `create` and old screens such as the seed page skip them.
- **Fix:**
  - Classify a self-named cause's topic with the same classifier voices use, and pass it through `seedFor`. With no topic, offer "Link to a seed" before "Start".
  - One `raisedBy(seed)` (distinct phones) for every count shown to anyone. Change the wording to "raised by N neighbours".
  - No fallback outside the seed's place in harvest voices.
- **Guard:**
  - A property test: for every cause (catalogue or self-named) whose place + topic has an open seed, `workFor` returns Open.
  - A test that repeats from one phone leave the seed-page, garden, pastor and mentor counts unchanged.
  - A lint rule that bans `.voices.length` outside lib/seed-facts.

**C. The demo sandbox covers plants only (recurs from r3 D).** M3-r4, M4-r4, L11.
1. Why do anonymous visitors see another visitor's harvest note? The `visitorPlant` filter hides new seeds only. Ops on shared demo seeds write to the shared church.
2. Why is Mr Moyo "the first" on a seed with three milestones done? The replay attached no demo voices to Glen View tap days, and nothing checks that a seed with progress has voices.
3. Root: the demo is still one shared record. Visitor isolation and demo consistency were each patched for one case.
- **Fix:** keep visitor changes in a per-session copy-on-write overlay for every op, not just plant. Give every demo seed past "neighbours tell" replayed voices from its place.
- **Guard:**
  - An e2e check that after a visitor renames or harvests a shared demo seed, a fresh anonymous context sees the original.
  - A demo invariant that every seed with a done milestone has at least one voice.

**D. The server decides, the client does not show the outcome (recurs from r3 B, now in the client layer).** M1-r4, L3, L6, L10.
1. Why does Save do nothing? The seed page's `op()` returns `Boolean(data?.church)` and drops the refusal key. The happened and harvest pages do the same.
2. Why is the plant name refused only at the end? Each step checks nothing on the server until the final call.
3. Root: each screen hand-rolls its fetch, so a new server outcome (the gate) is shown only where someone wired it.
- **Fix:** one client `apiOp()` that returns `{ ok, key }` and one `<Refusal>` with role=alert, used by every op button. Add a dry-run check (`/api/public-text?kind=seedName`) when leaving plant step 1. Show "Nothing matched that." when search returns nothing.
- **Guard:** a lint rule that bans raw `fetch('/api/seed'|'/api/cause')` outside `apiOp`. An e2e check over every refusal path that requires a visible role=alert message.

**E. One-off copy and matching (recurs from r3 E).** L2, L4, L7, L9.
- **Fix:** show self-named causes as "name in place". Let Where-only photos attach when the place names a seed's suburb. Set a 30 KB budget for Listening. Clamp the question preview to 4 lines.
- **Guard:** a byte-budget assertion in the 400 kbps script, and a test of the cause display format.

**F. Translation stops at stored text (recurs from r3 G, much smaller).** L8.
- **Fix:** add sn and nd fields for brain facts and demo notes and goals. Store catalogue-planted seed names as a type reference, so they translate.
- **Guard:** the nd e2e check fails on English sentences from brain or demo text.

### Pareto (severity-weighted)

| # | Root cause | Findings | Weight | Share | Cumulative |
|---|---|---|---|---|---|
| A | Deny-list gate, checked per call site | H1-r4, H2-r4, L1 | 11 | 29% | 29% |
| B | Fact functions skipped by new paths and screens | H3-r4, M2-r4, L5 | 9 | 24% | 53% |
| C | Demo sandbox covers plants only | M3-r4, M4-r4, L11 | 7 | 18% | 71% |
| D | Server outcome not shown by the client | M1-r4, L3, L6, L10 | 6 | 16% | 87% |
| E | One-off copy and matching | L2, L4, L7, L9 | 4 | 11% | 97% |
| F | Translation stops at stored text | L8 | 1 | 3% | 100% |

A + B carry 53% of the weight and all three highs.

### What recurred, and by which route

- **r3 A (public text):** recurred.
  - Through the shared function: `publicTextProblem`'s word list is the gate everywhere, so every path accepts the same paraphrases.
  - Through a new path: the guide answer body is published outside `gateOps`, by a route-local check that screens only the title.
- **r3 C (same fact per surface), now B:** recurred.
  - Through a new path: self-named `create` bypasses `seedFor` because it has no topic.
  - Through a shared function not adopted everywhere: the distinct-phone count is used by the receipt only.
- **r3 D (demo), now C:** recurred, because the fix was scoped to plants.
- **r3 B (status apart from the record), now D:** the server half is fixed (milestones derived, typed look outcomes). It recurred in the client: a new server outcome (refusal) is dropped by hand-rolled `op()` helpers.
- **r3 E and G:** small residues only.
- **r3 F (focus):** did not recur. Focus, status lines and Undo held at 375 and 1440.
- **r1 and r2 causes:** r2 #1 to #3 keep reappearing through B, C and D. The common pattern is that each fix adds a correct shared function, but nothing forces new code onto it. Every guard that held this round was a type, an op-map wrapper or an invariant. Every recurrence came through a path the guard does not cover.

## Verdict on the stop rule

**Not met.** This was the final round under the stop rule, so the loop ends with the rule unmet.
- Three highs: H1-r4 (paraphrase accusations published), H2-r4 (unscreened guide answer) and H3-r4 (duplicate seed from a self-named cause).
- Satisfaction is below 8 for Kamau (5), N3 Tafadzwa (7) and the Ndebele pastor (7).
- Every persona completed its goals.
- On agreement with the previous round's fixes: most hold (r3 M1–M4, M9, M10, focus). H1-r3 and H2-r3 hold only for the probes they were written against.

Before any further round:
1. Fix A first. Use the allow shape for names, a `PublicText` branded type at the store, the guide body screened, and self-named causes kept `proposed`.
2. Fix B: route self-named causes through `seedFor`, and use one distinct-phone count everywhere.
3. Fix D: one `apiOp` with a visible refusal.
4. Fix C: a copy-on-write demo overlay.

## After the round: fixes for B to F (branch r4-fix)

Cause A (the public-text policy) waits on an owner decision; `lib/public-text.ts` behaviour is unchanged. Each fix comes with a guard that makes the wrong path fail a test, because rounds 2 to 4 showed that a correct shared function alone is not adopted by new code.

| Cause | Fix | Guard that forces every caller |
| --- | --- | --- |
| B count | One people count (`raisedBy`, `othersAmong`, `voiceCount`, `voicesBySeed`, `voicesByTopic` in `lib/seed-facts.ts`); demo voices without a phone count as separate people | `test/r4-guards.test.ts` greps app/, components/ and lib/ for `.voices.length` and voice filters counted outside `lib/seed-facts.ts`; a repeat-sends test runs every screen's count |
| B cause (H3) | Naming a cause requires a topic (form defaults to the name's topic, else the place's most-raised); the op refuses without one, so `causeWork` always finds the growing seed | Enumerates every `CAUSE_OPS` key and the keyword and reasoned paths and asserts each cause has a topic; "Sewer pipe burst" in Budiriro opens Budiriro sewer burst |
| B (M4) | Demo seeds with work done take up to 3 nearby voices; the receipt says "first" only with no other phone | Invariant over the built demo |
| B (L5) | Harvest voices never fall back past the seed's place | Unit test |
| H2 | The guide answer is screened as well as the title: `publicLesson` brands every field; `shareLesson` takes only a `PublicLesson` | Enumerates the shared_lessons columns and `GUIDE_FIELDS`; checks every caller |
| C | A demo steward session writes to its own copy (row `hills#<session>`), made on first write, idle copies dropped after 7 days, Reset demo drops it; no migration | Unit: a session never writes the base row; route enumeration: every route passes `churchScope(request)`; e2e: session A's rename unseen by visitors and session B |
| D | `useApi` + `<ApiStatus>` in `lib/client.tsx` is the only write path; the refusal shows beside the control (role=status, aria-live polite). The plant flow checks the name and goal when their step is left (L10) | Static: no POST, PUT or DELETE fetch in browser code outside `lib/client.tsx`, and every `useApi` has its `<ApiStatus>`; e2e: a refused rename shows the reason |
| E | L3 empty search said; L4 a Where-only photo joins the one growing seed at that place; L6 a suggested step reads "Suggested next, not yet approved"; L9 question previews cut at 200 characters | Unit tests |
| F | `lib/stored-text.ts`: sn and nd lines (DRAFT) for demo seed names, goals, notes and the brain's facts, applied in `lib/use-church` | Every demo text and facts line must have a line; every screen reads the church through `lib/use-church` |

Left: A; L1 (part of A); L7 (Listening weight, not touched); L11 is replaced by C (a visitor's plant is seen only in its own session). A demo session's copy does not take neighbours' voices sent after its first write.
