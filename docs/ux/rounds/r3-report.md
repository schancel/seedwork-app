# Round 3: simulated users, all groups (4 Dec 2026)

All readers are simulated. This ran on a local preview of `cloudflare-d1-auth` at 7b6b9fc (the round-1 and round-2 fixes plus "likely cause" on Listening), port 4200. Before each group (neighbours, pastors, mentors) the whole local `.wrangler/state` (D1 and R2) was deleted, the migrations were applied again and the three mentors were created again. No model key was set, so "Look for a shared cause" used the keyword path, as expected. Remote D1 was never touched. Screenshots (170) are in `/private/tmp/claude-501/s/513167571260/scratchpad/rounds/r3/shots/` and scripts in `.../rounds/r3/pw/`. Both are in the scratchpad, so they will not last.

## Round-2 highs

- **H1 (pastor and neighbour counts disagree): fixed per seed.** On a fresh database, all seven growing seeds give the same number on the pastor and neighbour pages. For example, `hcc-2026-35-sewage` shows "Neighbours raised this 2 times." on both, and the other seeds show "No neighbour has raised this here yet." on both. Receipts agree with the seed page ("You and 2 others raised this." alongside "Neighbours raised this 3 times."). The same kind of disagreement still exists at place level and for repeat sends (M5, M6 below).
- **H2 (shared-guide title pre-filled with the question): fixed.** Short title starts as `""`. A title that repeats the question is refused on the server with "Write the title in your own words. It must not repeat the pastor's question." The own-words title "Office visit with proof" was accepted, and the page then said "In the shared guide…" (MG-01).

## Satisfaction (r1 → r1 after → r2 → r3)

| Persona | r1 | r1 after | r2 | r3 | Goals complete (r3) |
|---|---|---|---|---|---|
| N1 Chipo (375, location on) | 6 | 8 | 7 | **8** | all yes |
| N2 Mr Moyo (360×640, 150% text) | 4 | 8 | 6 | **8** | all yes |
| N3 Tafadzwa | 3 | 7 | 6 | **7** | all yes |
| N4 Mai Rudo (screen reader) | 3 | 7 | 7 | **8** | all yes (Lend a hand only after guessing a nickname is needed) |
| Shona neighbour | – | – | 7 | **7** | all yes |
| Tendai (375) | 6 | 7 | 8 | **7** | G1–G8 yes; G9 yes, but it made a duplicate seed |
| Ruth (400 kbps) | 4 | 7 | 8 | **8** | all yes |
| Kamau (1440) | 4 | 8 | 7 | **6** | G1–G8 yes; G9 partly |
| Ndebele pastor | – | – | 6 | **6** | all yes |
| M1 phone mentor | 6 | 8 | 8 | **8** | all yes |
| M2 Bishop Ndlovu (1440) | 5 | 8 | 7 | **7** | all yes |
| M3 unlinked (demo by design) | 2 | 2 | 2 | **2** | privacy probe: no data leaks; the demo codes being shown is by design |

What did not change from r2: lend, follow and the rough-area choice now survive a reload (r2 M3 and M4 fixed). Focus moves to the new heading when compose, receipt or lend opens (r2 M8 fixed). No overflow at 360 with 150% text. The receipt headline is in view (r2 M5 fixed). The demo seed no longer shows DONE next to "didn't work" (r2 M1 fixed). Pastor and neighbour use the same milestone labels (r2 M2 fixed).

## G9: "find what may lie behind several reports and decide whether it's one cause"

**Tendai (375): yes, satisfaction 7.** He found the card near the top of Listening (y=366 of 812). "Sewer blocked in Budiriro · 3 reports · Health risk", with quotes and "How to check", was clear. He confirmed it with one tap and rejected "Refuse not collected in Hatfield". "Look for a shared cause in Budiriro" came back quickly (keyword path) with "Budiriro: Found a possible shared cause. It is listed above." "Start the work" pre-filled the name and two harvest goals, and he planted. A neighbour's "Sewer blocked again in Budiriro 5" then joined the new seed. Problems: focus was lost after every action, the confirmed row jumped off-screen, the "found" message pointed at nothing new, and he ended up with a second Budiriro sewer seed (H2-r3).

**Kamau (1440): partly, satisfaction 6.** His first target had already been rejected by Tendai on the shared demo. He confirmed "Refuse not collected in Kuwadzana", and the row changed from "3 reports" to "0 in the last 30 days". "Look for a shared cause in Kuwadzana" returned `outcome: "existing"`, but the screen said "Found a possible shared cause. It is listed above." As a sceptic he then tested "Name a cause yourself" with "Council officials stole the pump money". It was saved, counted at once as a likely cause, offered "Start the work", pre-filled as the seed name, planted, and shown to neighbours and in the WhatsApp share (H1-r3).

**Safety check of the cause feature**
- The catalogue (`brain/causes/*.md`) is clean. Every name is a physical thing plus its state ("Sewer blocked", "Wetland ground filled"), with explicit care lines ("Never name an owner, a developer or an office").
- Neighbours: `/api/church/hills?view=neighbour` has no cause fields. Neighbour pages show no cause name unless the pastor plants a seed under that name, which by design becomes the seed title.
- Mentors see counts only ("2 likely causes · may explain 0% of reports in the last 30 days"). No cause names, places or quotes, even with the seed list shared.
- The leak is the pastor's free-text path. A self-named cause is not checked against the naming rule (only the suburb shape is checked) and can become a public seed name. See H1-r3.

## Findings: 0 critical, 2 high, 10 medium, 12 low

### High

- **H1-r3 (safety, new).** "Name a cause yourself" accepts accusing or blaming wording. The cause is confirmed at once (it counts in "2 likely causes may explain…"), pre-filled into Plant, and published to neighbours and the WhatsApp share text. Route: /pastor/voices → /pastor/plant?cause=… → /c/hills/seed/seed-f5fb…; 1440. Quotes: "Council officials stole the pump money · 0 in the last 30 days · Start the work"; "Hills Community Church planted “Council officials stole the pump money”."; on the neighbour's landing page: "Council officials stole the pump money". "ZANU-PF councillor neglect" was refused only because its suburb "Kuwadzana 2" failed the place check. The name itself was never checked. The warning line ("Naming the broken thing is safer.") is advice, and nothing enforces it. Shots: P3g9-04-blame-attempt, P3g9b-03-planted, P3g9bn-01-blame-seed.
- **H2-r3 (new).** "Start the work" on a confirmed cause starts a second seed for a place and problem that already has one. "Sewer blocked in Budiriro" was planted beside the existing "Budiriro sewer burst". New neighbour reports go to the new seed, so effort and counts split, and neighbours see two Budiriro sewer seeds. Route: /pastor/voices → /pastor/plant?cause=…; 375. Quotes: neighbour receipt "Your voice was added to Sewer blocked in Budiriro"; "Seeds growing (8)". The card offers "Open the work →" only for a seed planted from that same cause. Shots: P1g9-04, P1g9n-01, P1-15.

### Medium

- **M1** Cause counts change window when you confirm. A proposed row says "3 reports" (all time). Once confirmed, it says "2 in the last 30 days", or "0 in the last 30 days" for Kuwadzana refuse. The headline reads "2 likely causes may explain 0% of what neighbours raised in the last 30 days.", and mentors see "2 likely causes · may explain 0%". /pastor/voices, 375 and 1440; /mentor. Shots P1g9-02, P3g9b-01, M1-02.
- **M2** The "Look for a shared cause" message disagrees with the server. The API returned `{"outcome":"existing"}`, but the UI said "Found a possible shared cause. It is listed above." The cause was already confirmed, or was hidden behind "Show all 12". No row is highlighted. /pastor/voices, 375 and 1440. Shots P1g9-03, P3g9-03.
- **M3** Focus and scroll are lost after confirm, reject, look and take out. `document.activeElement` is the body each time. The confirmed row moves to the top of the card, out of view (scrollY 853 at 1440), and no status line announces it. Reject has no undo. /pastor/voices. Shots P1g9-02, P3g9b-01.
- **M4** Planting stamps "Neighbours tell the pastor: DONE" and "Start the work and tell those who raised it: DONE" on a seed with no voices. The same pages say "No neighbour has raised this here yet." This happens on new seeds (the 0-report self-named cause) and on demo seeds ("First voices heard, with their dates." beside "No neighbour has raised this here yet." on Glen View clinic transfer). /c/hills/seed/seed-f5fb…, /pastor/seed/hcc-2026-36-ambulances. Shots P3g9bn-01, P2-09.
- **M5** Place-level counts disagree between audiences. The pastor sees "Refuse not collected in Hatfield · 5 reports". A neighbour reporting the same thing to the Hatfield seed is told "You are the first to raise this here." Likewise, Mr Moyo is "the first" on Glen View tap days, a seed active since September. /c/hills receipt, 375 and 360. Shots P3g9n-01, N2-05.
- **M6** Repeat sends from the same phone count as "others". After three identical sends: "You and 5 others raised this." Two of the five are the sender. /c/hills, 375. Shot N3-06.
- **M7** sn/nd: stored and catalogue text is still English, and now the cause card is too. isiNdebele example: "Ukuhlola: Do the taps fail at the same hours the power is off?"; cause names such as "Water pump station without power in Kambuzuma". Shona: milestone and task names, harvest goals, and the verse "A new commandment I give unto you…" under a translated "Johani 13:34". Recurs from r2 M6. Shots PND-02, NS-06.
- **M8** The shared demo shows other testers' seeds to every visitor, including the H1-r3 accusation ("Seeds growing (10)"). Recurs from r2 M7. /c/hills.
- **M9** Once "What is this?" is opened under Public record, the text starts with "On: your plant, step and harvest notes are posted to public servers (Nostr)…" while the switch is Off. A worried pastor reads that as the current state. /pastor/settings. Shot P1b-10.
- **M10** The suburb rule refuses Harare's numbered suburbs: "Write the suburb as one to three words, each starting with a capital letter." This was triggered by "Kuwadzana 2", and neighbours themselves write "Budiriro 5" and "Glen View 1". /pastor/voices (Name a cause), 1440.

### Low

- L1 The look buttons' accessible names run the count into the place name: "Look for a shared cause in Budiriro5".
- L2 "Health risk" appears on almost every cause, including "Power off longer than the schedule", so the tag stops meaning anything.
- L3 "Confirm" on Lend a hand is disabled with no hint that a nickname is needed (the field is not marked required). The label "(any name you like)" suggests it is optional.
- L4 A photo with Where "Budiriro 5, pedyo ne Chitubu market" and no words is still only "heard" (r2 M9). The hint now explains it.
- L5 A capital letter mid-sentence: "We'll harvest when The Glen View taps…", "Harvest when The Mabvuku feeder…".
- L6 The guide title "Going to the office together" is refused as repeating the question. The overlap check is strict, but the message is clear.
- L7 Search for "wetland developers" returns "Nothing matched that." even though the Monavale wetlands seed exists.
- L8 The mentor sign-in "Bishop Ndlovu" fails and only "Bishop S. Ndlovu" works (recurs from r2).
- L9 Harvest "Recent voices to check" on the Hatfield seed lists Waterfalls quotes ("A pile started on the corner.").
- L10 After harvest the milestone count changes from "2 of 3 done" to "Milestone 2 of 2 done".
- L11 At 400 kbps, Listening shows "Loading…" at 3 s and weighs 42 KB, against 30 KB with stats visible in r2. The cause card added about 12 KB.
- L12 The headline counts causes with 0 recent reports as "likely causes".

## Root cause analysis

Weights: high 5, medium 3, low 1. Total 52.

**A. Rules written as prose, enforced at one write path only (new).** H1-r3, M10, L6.
Why can an accusation be published? The cause name is free text. Why is it not checked? The naming rule lives in `brain/causes/README.md` and in a warning line, and only `placeShapeOk` runs on the server. Why does that matter? Commit 6dfaabd added a server guard for the guide title only, so each public text path gets its own guard, or none. Why? There is no single "public text" check that every write reaching neighbours, WhatsApp or Nostr must pass. Root: rules about what may become public live in documents and in one-off validators, not in one shared server gate. The one validator that does exist (suburb shape) was written without local data, so it refuses "Kuwadzana 2".
- **Fix:** add one `publicText(kind, text)` gate in `lib/` and call it from every write that can reach a public surface: cause create, plant name and harvest, milestone rename, guide title. Encode the catalogue naming rule in it: thing + state (+ suburb); no actors, acts, parties, crime or corruption words. Keep self-named causes `proposed` until the pastor names them as a thing + state. Accept "Name N" suburbs.
- **Guard:** a table test that sends a refusal corpus ("stole", "officials", "ZANU-PF", "corrupt", "vandal") through every public write op and expects 400, and expects "Kuwadzana 2" and "Budiriro 5" to pass. Add an e2e check that planting from a self-named accusing cause cannot publish.

**B. Confirmations and status written apart from what is stored (r2 #1, recurred).** M2, M4, M9, L10.
Why does the UI say "Found"? The client maps any non-`none` outcome to one message. Why does a seed with no voices say "Neighbours tell the pastor: DONE"? Planting writes the first two milestones as done without checking voices. Why? The status text is decided where it is written, not derived from the record. Root: status lines are authored, not computed from stored evidence.
- **Fix:** derive milestone done-state for "neighbours tell" and "tell those who raised it" from `voices.length > 0`. Give the API outcome a typed enum with one message key per value: `new` → "Found …", `existing` → "Already listed: <name>" with the row scrolled into view and highlighted, `none`. Lead the Public record text with the current state.
- **Guard:** an invariant test over demo seeds and freshly planted seeds that "neighbours tell" done implies at least one voice. An exhaustiveness test that every `outcome` value has its own message key.

**C. Each surface computes the same fact separately (r2 #3, recurred, top cause).** H2-r3, M1, M6, L9, L12.
Why a duplicate seed? `workFor` looks for a seed by `causeId` only, while voices use `attachSeed` matching on place and topic. Why "3 reports" then "0 in the last 30 days"? The proposed and confirmed rows use different windows, and the headline uses a third. Why "5 others"? The receipt counts voices, not senders. Root: "which seed is this?" and "how many?" are answered by different code on each screen and for each audience.
- **Fix:** one `seedFor(place, topic|thing)` used by attachSeed, cause `workFor` and Start the work. When a seed already exists, offer "Open the work → Budiriro sewer burst" or "Link to it", never "Start". One `causeCounts(cause, window)` for the card rows, headline and mentor line, with a single labelled window. Count distinct senders per phone (the local phone key) for "You and N others".
- **Guard:** test that confirming a cause whose place and topic has an open seed yields Open, not Start. Test that the proposed and confirmed labels use the same count. Test that three sends from one phone add 0 to "others".

**D. Demo built as data under different rules from live code (r2 #2, recurred).** M5, M8.
Why "first to raise" next to "5 reports"? Demo voices for Hatfield refuse were never attached to the Hatfield 2nd-round seed. Why can visitors see testers' seeds? The demo is one shared church with no sandbox. Root: the demo history is assembled separately and shared, not replayed through live attach rules per visitor.
- **Fix:** replay the demo voices through `attachSeed` and `proposeCause` at build time. Give each demo pastor session a sandbox copy, or hide demo-session seeds from `/c/hills`.
- **Guard:** a demo invariant that, for each place with an open seed, the place-level cause count equals that seed's voices from that place. An e2e check that a seed planted in one demo session is not on another visitor's `/c/hills`.

**E. One-off copy and matching (r2 #5, recurred).** L2, L4, L5, L7, L8, L11.
- **Fix:** a copy lint (no capital after "when"); "Health risk" only for reviewed types; token matching for search and mentor names; a weight budget for Listening.
- **Guard:** a lint test over the message catalogues and brain files, plus a byte-budget assertion in the 400 kbps script.

**F. No focus or layout budget on state change (r2 #4, recurred in the new card).** M3, L1, L3.
Why is focus lost? CauseCard re-renders lists after each operation, and nothing places focus. Root: the focus rule from round 2 (lib/focus.ts) was applied to pages but not to in-place list changes.
- **Fix:** after any CauseCard operation, focus the row in its new place or a `role=status` line ("Confirmed: Sewer blocked in Budiriro. Undo"). Give the look buttons the accessible name "Look for a shared cause in Budiriro, 5 reports". Explain a disabled Confirm in text.
- **Guard:** extend `ux/r2-guards.spec.ts` so that after each cause op at 375 and 1440, `activeElement` is not the body and the changed row is in the viewport.

**G. Translation covers UI strings, not stored or catalogue text (r2 #6, recurred and spread).** M7.
- **Fix:** add sn and nd fields for thing, state and howToCheck in `brain/causes`, and for demo seed names, tasks and milestones; use per-language verse text.
- **Guard:** an i18n test that fails when a cause type or demo seed lacks sn or nd text, and an nd e2e check with no English sentences left on /pastor/voices apart from names and quotes.

### Pareto (severity-weighted)

| # | Root cause | Findings | Weight | Share | Cumulative |
|---|---|---|---|---|---|
| C | Same fact computed per surface | H2-r3, M1, M6, L9, L12 | 13 | 25% | 25% |
| B | Status written apart from stored record | M2, M4, M9, L10 | 10 | 19% | 44% |
| A | Public-text rules as prose, one-path enforcement | H1-r3, M10, L6 | 9 | 17% | 62% |
| D | Demo under different rules | M5, M8 | 6 | 12% | 73% |
| E | One-off copy and matching | L2, L4, L5, L7, L8, L11 | 6 | 12% | 85% |
| F | No focus budget on in-place change | M3, L1, L3 | 5 | 10% | 94% |
| G | Translation stops at UI strings | M7 | 3 | 6% | 100% |

C + B + A carry 62% of the weight and both highs.

### What recurred

- All six round-2 root causes recurred, mostly through the new likely-cause feature.
  - #1 (B): the "Found" message and the auto-done milestones.
  - #2 (D): place counts and the shared demo.
  - #3 (C): the duplicate seed and the windows; this is now the top cause.
  - #4 (F): focus in the cause card.
  - #5 (E): copy.
  - #6 (G): cause names and how-to-check text left in English.
- Round 1: r2 reported that causes (a) and (c) recurred (they fed r2 #1–#3). They recur again here through B and C.
- New in round 3: A, public text with no shared gate.

The round-2 fixes themselves held: H1 per seed, H2, M1–M5 and M8. The new feature brought the old patterns back in new places, which means the r2 guards were scoped to the screens they fixed and not to the shared functions.

## Verdict on the stop rule

**Not met.**
- Two highs (H1-r3 safety, H2-r3 duplicate seed).
- Satisfaction is below 8 for N3, Shona, Tendai, Kamau, Ndebele and M2.
- Kamau's G9 is only partly complete.
- On agreement with the previous fixed round: the expectations r2 set did hold (H1 and H2 fixed, M1–M5 and M8 fixed), but the new feature reopened r2 root causes 1–4 and 6.

Next round:
1. Fix A, C and B at the root with the guards above, before anything else. The H1-r3 gate and seedFor come first.
2. Then fix F and G for the cause card.
3. Re-run every group on a fresh database, with G9 for Tendai and Kamau, including the accusing-name probe and the duplicate-seed probe.
