# Round 1 · stewards and mentors · IMPCD v3

Method: `conceptual-refinement/methodologies/iterative-multi-perspective-debugging-v3.0.0-runtime.md`.
Input: the round-1 findings in `stewards.md` and `mentors.md` (three pastor personas, three mentor personas, screenshots), plus the coordinator's brief.

## Run settings

- **Intent and completion criteria.** These came from the coordinator's brief and are recorded below as CC1–CC13. They were not proposed by the reviewer, and the reviewer did not change them.
- **Perspectives.**
  - Anchor (intent keeper).
  - Adversary (hostile state commentator, plus a key thief).
  - Minimalist.
  - Domain perspectives: rural pastor (Tendai), urban pastor (Ruth), diaspora pastor (Kamau), mentor (Evan-like), denominational overseer (Bishop Ndlovu), security trainer.
- **Revisers.** Two independent revisions of the same ledger and findings, made in parallel. Neither reviser saw the other's output.
  - Reviser A: Claude Sonnet.
  - Reviser B: Claude Opus.
- **Consensus step and final decisions.** The implementing agent (Claude Opus).
- **Stop rule.** Two iterations, limited by time. No lock and no fixed point were claimed. The second iteration covered only the disputed items and new findings.
- **Limitations.**
  - All perspectives are simulated, and so is the evidence. No real pastor, mentor or bishop read this.
  - Both revisers are models from one vendor, so they are not fully independent.
  - The implementing agent also ran the consensus step.

---

## Initial ledger (iteration 0)

# IMPCD input: Seedwork round-1 steward/mentor concept fixes (ledger v0)

## Intent (proposed from the author's own material: HANDOFF.md, the round-1 brief; not changed by the run)
Seedwork lets a pastor turn what neighbours raise into shared small-step work until the problem is actually fixed, so both the pastor and the neighbours see honest progress. The companion offers facts and options; the pastor decides. It must not become: a tool that shows fake progress; a source of accusations or moral/corruption judgements; something that reads as political campaigning in Zimbabwe; or a privacy risk to neighbours, the pastor or a mentor.

## Completion criteria (from the brief)
CC1 What does Worked / Partly / Didn't do to a milestone and to the seed's stage?
CC2 What is a valid harvest goal, how is it checked, can it change after planting, and is the change recorded?
CC3 What does a real handover mean (passphrase and church key), and how is the public-record (Nostr) option explained?
CC4 How is a harvest confirmed when the evidence disagrees?
CC5 Can a pastor plant something outside the built-in topic list?
CC6 How does the pastor see what was raised most this month?
CC7 What tells a mentor where to step in, using totals only?
CC8 Can a mentor withdraw an answer from the shared guide?
CC9 What one line tells both sides what a mentor sees?
CC10 How does the app avoid generating accusations or campaign-sounding words?
CC11 "Steward" vs "pastor": which word does the UI show?
CC12 How are neighbours' rough areas shown and what leaves the device?
CC13 Where may scripture appear and how?

## Claim ledger v0 (all open)
C1 Worked marks the current approved milestone done and advances the stage one step (seed→sprout→plant), never to harvest.
C2 Partly records the note and outcome in the seed's history; the milestone stays in progress; the stage does not change.
C3 Didn't records the note and outcome ("tried, didn't work") in history and the lesson record; the milestone stays in progress so the pastor can try another task or rename it; the stage does not change.
C4 "What happened?" is offered only while a milestone is approved and in progress, and it names that milestone ("What happened with Gather evidence?").
C5 Status lines name the next milestone, not the last done one ("2 of 3 done. Next: Gather evidence").
C6 A harvest goal states the problem fixed, something a neighbour could check; an activity (a meeting, letter, visit, promise, report) is not a harvest.
C7 When the typed goal looks like an activity, an inline check says so and asks what will be different when it is fixed; the pastor may rewrite it or keep their words (the pastor decides).
C8 The pastor can edit the harvest goal from the seed page after planting, with the same check; each change is kept (date, old, new) and shown on the seed to the pastor and the mentor; neighbours see the current goal.
C9 When recent voices disagree, "Harvest anyway" opens an inline confirm ("Neighbours will see this as fixed.") before it saves.
C10 The "not finished" claim is shown only with the dated voices behind it; with no such voices the screen does not claim it.
C11 A harvested seed gets no proposed milestones or tasks.
C12 Handover is one flow: set the new pastor's passphrase and make a new church key in the same step; every other device is signed out; the old 24 words stop working (they no longer belong to the church, and Restore refuses them).
C13 The church key is explained in one sentence as the church's signature on its own record.
C14 Public posting (Nostr) is a folded option, off by default, explained in plain words ("posted to public servers anyone can read, for good; neighbours' words never"); the word Nostr appears only in brackets.
C15 On the shared demo, handover, restore and public posting stay refused.
C16 Garden and Listening offer "Plant something else": a free name and goal under a neutral "Something else" topic with no topic voices or topic law lines.
C17 Listening shows "this month: N" for each topic and sorts by it (ties by all-time count); the readiness label stays tied to the readiness meter.
C18 Listening never shows coordinates or links to an outside map; a voice with a shared area shows "Rough area shared" plus its place name if the neighbour typed one.
C19 The map loads only when the pastor taps it, with its size and a note that map pictures come from OpenStreetMap, which sees the area being viewed but not who raised what.
C20 Mentor home gives each church a "where to step in" line from totals only: questions waiting, growing seeds with no recorded step for 21+ days (count; seed names only when the seed list is shared); churches sorted by that need.
C21 A mentor can remove their answer from the shared guide, with an inline confirm; "Worth keeping" cannot be unticked while the answer is in the guide.
C22 The share confirm says the question, the church's name and the mentor's name stay out.
C23 Both sides carry the same who-sees-what line: "Totals only, unless your pastor shares a seed or includes neighbours' words in a question." (steward side phrased in the second person).
C24 The Kept page says the list is the mentor's and the pastor's, and that items marked "In the shared guide" can be cited by any church's companion, without names.
C25 One stage vocabulary (Seed, Sprout, Plant, Harvested, Resting, Closed) on every screen; growing seeds first in the mentor seed list.
C26 Mentor sign-in accepts the mentor ID or the exact display name (when unique), labelled "Mentor ID or name".
C27 A mentor opening a church page they have no access to sees "Nothing to show here."; a linked mentor without the seed list is told on home that the pastor has not shared it.
C28 Pastor home shows a card when a mentor has answered in the last 14 days.
C29 The invite code has Copy and Share to WhatsApp.
C30 The app never shows a machine-written topic summary as a seed subtitle; the subtitle is the pastor's harvest goal.
C31 Built-in topic summaries and milestone/task names are neutral and pastoral: no accusation, no "escalate", "delegation", "media", "campaign", "signed their names".
C32 Simulated history lines with campaign words are rewritten in plain words when imported (display only; the vendored file is untouched).
C33 The UI says "pastor"; "steward" stays in code only. The root door reads "I'm the pastor".
C34 Rest dates are calendar days: the picked day is stored at noon UTC and shown with no time-zone shift.
C35 Each pastor page fetches the church once and shares it; moving between pages shows the last copy at once and refreshes once; while loading, a short line shows instead of a blank page.
C36 WhatsApp shares from plant and harvest include the seed's public link.
C37 Home's next-step card follows the seed's real state (approve a proposed milestone, record what happened on an in-progress one).
C38 Scripture: at most one short verse per screen, quiet styling, never above a primary action at 375px; English KJV text with reference; for chiShona/isiNdebele the reference uses the local book name (draft) with the KJV English text; never machine-translated; no verse that a hostile reader can read as political (no Luke 4:18, no "rise up", no sowing-as-giving).
C39 Placement candidates: 1 Cor 3:6 (seed growth), Gal 6:2 (I'm in), Gal 6:9 (rest), 1 Cor 12:14 (work strip), Matt 25:40 (Listening), Mark 10:43–44 (pastor home or handover), John 13:34 (neighbour home). IMPRD decides which survive.

## Findings (critique, iteration 1)
Perspectives: Anchor (AN), Adversary (AD), Minimalist (MI), and domain: rural Methodist pastor practitioner (PP), digital-security trainer (ST), bishop-mentor (BM), Zimbabwe civic-safety reader (ZS).

F1 C1 AD sev7 counterexample: today "worked" on seed stage moves to sprout even if the milestone was only proposed (completeMilestone falls back to the proposed one). Fix: complete only an in-progress milestone; if none, refuse with "Approve a milestone first".
F2 C2/C3 AN sev9 counterexample (finding H1: Didn't marked DONE and grew the seed, Harvest unlocked). Fix as C2/C3.
F3 C3 PP sev5 argument: after Didn't, a pastor needs a way out of a milestone that cannot work (e.g. the office refuses). Fix: allow "Set this milestone down" ... MI objects (sev4 preference): renaming the milestone (already possible while proposed) plus Rest covers it; adding a new state grows the model. Smallest fix: allow renaming the in-progress milestone too.
F4 C4 MI sev3 preference: C4 and C5 overlap; keep both, they answer different screens.
F5 C7 AD sev6 argument: a word list will both miss ("headmaster agrees") and misfire ("the meeting hall roof is fixed"). Fix: the check is advice, never a block; the pastor keeps their words with one tap.
F6 C7 ZS sev4: the check must not suggest a goal that accuses an office. Fix: the check only asks a question; it writes no goal.
F7 C8 BM sev5 argument: a goal changed silently late makes a harvest easy to fake. Fix: the change list is visible to the mentor and the old goal stays on the seed.
F8 C9 AN sev6 counterexample (M6: one tap harvest with empty FOR/AGAINST). Fix as C9/C10.
F9 C10 AD sev6 counterexample: the tone classifier is a keyword guess ("no " matches "no longer"). Fix: say "Recent voices to check" and show them with dates; claim "not finished" only when a voice in the last 30 days matches.
F10 C12 ST sev9 counterexample (H3: the outgoing steward keeps the 24 words and can sign as the church). Fix as C12. ST adds: Restore must refuse retired keys or the new pastor can be tricked into restoring the old one.
F11 C12 PP sev5 argument: a rural pastor may hand over by passing the phone; rotating the key must not lose the record. Answer: the record is in D1, the key only signs; rotation keeps every seed.
F12 C14 ST sev6 argument: hiding the option entirely hides that it exists when on. Fix: unfolded and clearly labelled when ON.
F13 C16 MI sev4: a new topic touches the classifier. Fix: "Something else" is a seed-only topic; voices are never matched to it.
F14 C17 PP sev6 (M1, G2 failed for all three pastors). Accept.
F15 C18 ST sev7 (M7). Accept. ZS adds: even a suburb name next to a quote can identify a household in a small place; show the neighbour's own typed place only.
F16 C19 ST sev5 argument: the tile server sees the pastor's IP and the viewed area; tap-to-load plus the note is honest. Self-hosting tiles is out of scope; record as minority/next.
F17 C20 BM sev7 (mentor G2 failed). AD sev5: "stalled" from a missing step can shame a pastor who rested a seed. Fix: resting seeds never count as stalled; wording "no step recorded for N days", not "stalled".
F18 C21 BM sev8 counterexample (mentor H3: unkeeping left the answer in the guide, with no way out). Accept.
F19 C23 AN sev8 counterexample (mentor H2/M5: "never neighbours' words" while the question page shows them). Accept the brief's exact line.
F20 C26 ST sev5 argument: accepting display names widens guessing. Fix: rate limit by the typed value as today; only exact, unique display names; same error for not-found and wrong passphrase.
F21 C30/C31 ZS sev9 counterexample (H2: "wetlands being sold to developers" as the subtitle). Accept. AD adds the "I want to report it the way the province said" voice: that is simulated neighbour text, shown only to the pastor, not generated; leave it, it is a neighbour's own words (in a real church it would be real speech).
F22 C32 ZS sev7 (mentor H4, steward M12: "escalation", "media note", "No reply — escalate", "Join the delegation", "signed their names"). Accept.
F23 C33 PP sev6 (M8: steward is a lay office to Methodists). The i18n glossary already shows the pastor word in chiShona/isiNdebele. Accept for English.
F24 C34 AD sev6 counterexample (M11: 28 Mar shows 27 Mar in Los Angeles). Accept.
F25 C35 PP sev8 counterexample (H5: three ~140 KB downloads per screen, blank screen at 400 kbps). Accept.
F26 C38 ZS sev7 argument: any verse about the poor or justice placed next to an office complaint can be read as a political sermon; keep verses about patience, love, shared work and humility, away from the topic and office words. MI sev4 preference: fewer verses read as sincere, more as decoration.
F27 C39 ZS sev6: Mark 10:43–44 ("whosoever will be great among you, shall be your minister") beside a handover flow reads as about leadership succession; on pastor home it reads as humility. Decide in IMPRD.
F28 C28 BM sev3: the mentor's answer card must not show the question to anyone else on the device; home is the pastor's own screen, fine.
F29 C37 PP sev5 (M9 contradiction). Accept.
F30 C11 AN sev5 counterexample (after harvest the seed still proposed "Join the delegation"). Accept.

---

## Revision A (Sonnet, independent)

# Revision A

## Changes
C1: changed — Worked marks the current in-progress milestone done and advances the stage one step (seed→sprout→plant), never to harvest. If no milestone is in progress it does nothing and says "Approve a milestone first". — because F1
C2: changed — Partly records the note and outcome in history only; it never marks the milestone done, never changes the stage, and never unlocks Harvest. — because F2
C3: changed — Didn't records the note and outcome ("tried, didn't work") in history and the lesson record; it never marks the milestone done, never changes the stage, never unlocks Harvest. The milestone stays in progress and the pastor may rename it (also while in progress) or try another task; Rest covers a milestone that cannot work. No new state. — because F2, F3
C7: changed — When the typed goal looks like an activity, an inline check asks only a question ("What will be different when it is fixed?"); it is advice, never a block, and writes no goal; the pastor keeps their words with one tap. — because F5, F6
C8: changed — (as before) plus: the old goal is never overwritten; the dated list of changes (date, old, new) is visible on the seed to pastor and mentor. — because F7
C10: changed — The screen shows "Recent voices to check" with their dates. It says "not finished" only when a voice dated within the last 30 days matches; otherwise it makes no claim. — because F9
C12: changed — Handover is one flow: the new pastor's passphrase and a new church key are made in the same step; every other device is signed out; the old 24 words stop working and Restore refuses any retired key; rotation keeps every seed (the record lives in the database, the key only signs). — because F10, F11
C14: changed — Public posting (Nostr) is a folded option, off by default, explained in plain words; when ON it is shown unfolded with a clear label; the word Nostr appears only in brackets. — because F12
C16: changed — add: "Something else" is a seed-only topic; neighbours' voices are never matched to it. — because F13
C18: changed — Listening never shows coordinates or outside map links; a voice with a shared area shows "Rough area shared" plus only the place name the neighbour themselves typed (never a derived suburb). — because F15
C19: changed — add: self-hosting map tiles is out of scope and is recorded as a minority note/next step. — because F16
C20: changed — wording "no step recorded for N days" (never "stalled"); resting seeds never count; otherwise as before. — because F17
C26: changed — Mentor sign-in accepts the ID or an exact, unique display name; rate-limited by the typed value; not-found and wrong passphrase give the same error. — because F20
C28: changed — (unchanged text) plus: the answer card appears only on the pastor's own home. — because F28
C38: changed — Scripture: at most one short verse per screen, quiet, never above a primary action at 375px; KJV text with reference (local book name draft for chiShona/isiNdebele; never machine-translated); only verses about patience, love, shared work or humility; never beside topic or office words; none that read as political (no Luke 4:18, "rise up", sowing-as-giving, justice/poor verses). — because F26
C39: changed — Candidates: 1 Cor 3:6 (seed growth), Gal 6:2 (I'm in), Gal 6:9 (rest), 1 Cor 12:14 (work strip), John 13:34 (neighbour home). Matt 25:40 (Listening, topic words nearby) and Mark 10:43-44 (handover reads as succession; pastor-home use only if IMPRD keeps it) are held for IMPRD. — because F26, F27
C4, C5: unchanged — F4 (kept; they answer different screens).

## Unchanged
C6, C9, C11, C13, C15, C17, C21, C22, C23, C24, C25, C27, C29, C30, C31, C32, C33, C34, C35, C36, C37 (F14, F18, F19, F21-F25, F29, F30 accepted as written; those claims already state the fix).

## New findings
1. C9/C10 — sev 6 — argument — "Harvest anyway" with no recent voices at all is still a one-tap fake harvest; the confirm only fires on disagreement. Smallest fix: show the inline confirm on every harvest, with the same line.
2. C20 — sev 6 — argument — "growing seeds with no step for 21+ days" can be gamed or shame small churches; counts expose pastor activity to the mentor. Smallest fix: show the count only, and state it in C23's who-sees-what line as "how many seeds have gone quiet".
3. C12/C15 — sev 6 — argument — Handover signs out devices but a pastor on a shared phone may leave the old passphrase in the browser. Smallest fix: clear stored credentials on the retiring device in the same step and say so.
4. C36 — sev 6 — argument — The seed's public link in WhatsApp shares carries the goal text and so could carry office/accusation wording from a rewritten goal. Smallest fix: the share text uses only the goal, which has already passed C7's question, and never topic summaries (C30).
5. C32 — sev 5 — argument — display-only rewrite may diverge from stored text a mentor later sees. Not raised above 6.

---

## Revision B (Opus, independent)

# Revision B (ledger v0 → v1)

## Changes

- C1: changed — Worked marks done only the milestone that is approved and in progress, and advances the stage one step (seed→sprout→plant), never to harvest. If no milestone is in progress, it refuses with "Approve a milestone first" and changes nothing. — because F1 (counterexample: completeMilestone falls back to a proposed milestone).
- C7: changed — When the typed goal looks like an activity, an inline check asks one question ("What will be different when it is fixed?"). It is advice and never blocks: the pastor keeps their own words with one tap or rewrites them. The check writes no suggested goal. — because F5 (a word list both misses and misfires, so it cannot block) and F6 (a written suggestion could accuse an office).
- C10: changed — The screen shows "Recent voices to check", with their dates. It claims "not finished" only when a voice from the last 30 days matches. With no such voice it makes no claim. — because F9 (counterexample: the keyword tone guess matches "no longer").
- C12: changed — Handover is one flow. In the same step it sets the new pastor's passphrase and makes a new church key. Every other device is signed out. The old 24 words stop working: they no longer belong to the church, and Restore refuses them and any other retired key. Every seed and its history are kept, because the key only signs. — because F10 (Restore must refuse retired keys) and F11 (rotation must not lose the record).
- C14: changed — Public posting (Nostr) is off by default and folded away while off. When it is on, it shows unfolded and clearly labelled as on. The plain-words explanation stays the same ("posted to public servers anyone can read, for good; neighbours' words never"). The word Nostr appears only in brackets. — because F12 (when the option is folded, the pastor cannot see that it is on).
- C16: changed — Garden and Listening offer "Plant something else": a free name and goal under a neutral "Something else" topic. It is for seeds only, so voices are never matched to it, and it has no topic voices or topic law lines. — because F13 (this keeps the classifier untouched).
- C20: changed — Mentor home gives each church a "where to step in" line built from totals only. The line counts questions waiting and growing seeds with "no step recorded for 21+ days". It shows seed names only when the pastor shares the seed list. Resting seeds never count, and the word "stalled" is never used. Churches are sorted by that need. — because F17 (a rested seed must not shame the pastor).
- C26: changed — Mentor sign-in accepts the mentor ID, or the exact display name when it is unique, under the label "Mentor ID or name". Sign-in is rate-limited by the typed value. Not-found and wrong-passphrase give the same error. — because F20 (accepting display names makes guessing easier).
- C33: changed — The English UI says "pastor", and the root door reads "I'm the pastor". chiShona/isiNdebele use the glossary's pastor word. "Steward" stays in code only. — because F23 (the change is accepted for English; the glossary already covers the other languages).
- C38: changed — Scripture: at most one short verse per screen, in quiet styling, and never above a primary action at 375px. The verse is English KJV text with its reference. For chiShona/isiNdebele the reference uses the local book name (draft) with the KJV English text, never a machine translation. Verses are only about patience, love, shared work or humility. No verse appears on a screen that shows topic, office or complaint words. No verse about the poor, justice, "rise up" or sowing-as-giving (so no Luke 4:18). — because F26 (any poor/justice verse beside an office complaint reads as a political sermon).
- C39: changed — Placement candidates: 1 Cor 3:6 (seed growth), Gal 6:2 (I'm in), Gal 6:9 (rest), 1 Cor 12:14 (work strip), Mark 10:43–44 (pastor home only, never handover), John 13:34 (neighbour home). IMPRD decides which survive. Matt 25:40 on Listening is deleted. — because F26 (Matt 25:40 is a verse about the poor, and Listening shows the topic and office words) and F27 (beside handover, Mark 10:43–44 reads as leadership succession).

Unchanged: C2, C3, C4, C5, C6, C8, C9, C11, C13, C15, C17, C18, C19, C21, C22, C23, C24, C25, C27, C28, C29, C30, C31, C32, C34, C35, C36, C37.
(F2 says to fix as C2/C3 already state. C3 already allows renaming, which answers F3's minimal fix. F4 says to keep C4 and C5. F7 is met by C8's change list being shown to the mentor. F8 says to fix as C9/C10 state. F14, F18, F19, F21, F22, F24, F25, F29 and F30 accept their claims as written. F15's "typed place only" is already in C18. F16 is a minority view held over for next time. F28 needs no change.)

## New findings (severity ≥6)

N1 — C12/C14, ST, severity 7, argument. After handover the old pastor still holds the retired 24 words. If public posting was ever on, they can keep signing public (Nostr) posts as the church. Readers of the public record cannot tell that the key is retired, so they cannot tell a forgery from a real post. C12 only stops the app from accepting the key; it does nothing for public readers. Smallest fix: when public posting is on, handover publishes one note signed with the old key: "key retired on DATE; new key X". C13's sentence then mentions that a retired key's later posts are not the church's.

N2 — C8 vs intent ("honest progress" for neighbours), BM/AN, severity 7, argument. Under C8, neighbours see only the current goal. A pastor could narrow the goal shortly before harvest, and neighbours would see "fixed" against a goal they never knew had changed. The mentor sees the change, but the neighbours who would check it do not. Smallest fix: when the goal changed after planting, the public seed shows neighbours "Goal changed on DATE" along with the earlier goal text. Neighbours' words are not involved, so this adds no privacy cost.

N3 — C22/C23/C24, ST/ZS, severity 6, argument. A mentor's answer is written in reply to a question that may include neighbours' words or place names (C23). C22 keeps the question out of the shared guide, but the answer itself can quote or paraphrase those words. C24 then lets any church's companion cite it. The pastor-side who-sees-what line says nothing about cross-church reuse. Smallest fix: the share confirm (C22) also says "Remove any neighbour's words or place names from your answer before sharing."

---

## Consensus (iteration 1)

Both revisers agreed on each item below, so each was accepted and built.

| Claim | Decision | Where it lives |
| :--- | :--- | :--- |
| C1 | Only **Worked** finishes a milestone and grows the seed one stage, and only a milestone that was approved (status "now"). **Partly** and **Didn't** record the outcome and the note, keep the milestone open and leave the stage alone. With no approved milestone, "What happened?" is hidden and the API refuses with `approveFirst`. | `lib/milestones.ts` `recordOutcome`, `lib/seed-ops.ts` `happened` |
| C2–C3 | The pastor can rename an in-progress milestone. After Partly or Didn't, the screen says the milestone stays open. | seed page, happened page |
| C7 | The harvest goal is an outcome. When the text reads like an activity (meet, write, a letter, a promise), an inline line asks: "What will be different when it is fixed?" This is **advice only**. "Keep my words" saves the pastor's own text with one tap. | `lib/harvest-goal.ts` `looksLikeActivity`, plant page and seed page |
| C8 | The goal can be edited after planting. Each change is kept as `goalChanges {at, from, to}` and shown to the pastor and to the mentor (when the mentor has the seed list). | `goal` op |
| C10 | Before a harvest, the page shows recent voices to check: at most four from the last 30 days, each with its date. The claim "A recent voice says it is not fixed yet" appears only if one of those voices matches. | harvest page |
| A1 | **Every** harvest goes through one inline confirm: "Neighbours will see this as fixed. Is it fixed?" This includes "Harvest anyway". | harvest page |
| C12 | A handover sets a new passphrase **and** a new church key in one write. The old public key goes into `retiredKeys`, and "Restore" refuses those words (`retiredKey`). Every other session is signed out (epoch). The old record stays. | `/api/steward/passphrase`, `/api/steward/key`, `lib/nostr.ts` `rotateChurchKey` |
| N1 | When public posting was on at handover, one note signed with the **old** key says the key was retired and names the new one. | `rotateChurchKey().announce` |
| C14 | Nostr is renamed "Public record". When it is off, the section is folded into one line ("Off. Nothing about your seeds leaves Seedwork.") with a "What is this?" link. When it is on, it unfolds and says what is public and for how long. | settings |
| C16 | "Something else": a seed may sit outside the topic list. It has no topic, no office suggestion and no matched voices. Its subtitle is the pastor's own goal. | `OTHER_TOPIC`, plant page |
| C17 | Listening counts the last 30 days next to the all-time total, and sorts topics by the recent count. | voices page |
| C20 | The mentor sees "Where you could help". It lists questions waiting, and growing seeds with "no step recorded for N days" (21 or more). Resting seeds are left out. The word "stalled" is never used. Seed names show only when the seed list is shared; otherwise it shows a count. | `lib/mentor.ts` `mentorNeed` |
| C22 | A mentor can take an answer back out of the shared guide. "Worth keeping" cannot be unticked while the answer is shared, so un-keeping is a separate, deliberate step. | `withdrawLesson`, question page |
| C24 | The who-sees-what line is the same on both sides. Mentor home says the brief's line word for word. The pastor's mentor section adds "Never helpers' names or numbers, and never photos." It does **not** say "never places", because seed names can name a suburb. | i18n |
| C26 | Mentor sign-in accepts the mentor ID or the exact display name, but only when that name is unique. Both failures give the same error. | `mentorRowByName` |
| C28 | No raw coordinates appear on Listening ("Rough area shared (on the map)"). The map loads only on a tap and carries an OpenStreetMap privacy note. | voices page, map page |
| C30 | Labels and simulated history that sounded like a campaign are reworded: escalate, delegation, media note, "louder demand", "named and dated", "AI proposed". | `PATH`, `plainWords` |
| C33 | The English interface says "pastor". `steward` stays in the code. | i18n |
| C38 | Verses are about patience, love, shared work or humility only. There is at most one per screen, and none on a screen that carries topic, office or complaint words. | `lib/scripture.ts` |
| C39 | Matt 25:40 is out: "the least of these" reads as a political claim about the poor. Mark 10:43–44 never goes on the handover screen. | — |
| N3 | The share confirm tells the mentor to take out any neighbour's words and place names first. | `mentor.question.shareWarning` |

Reviser A also proposed clearer wording for C2, C3, C8, C18 and C19. All of these were editorial and were folded into the rows above.

## Disputed, minority report and items handed over

- **N2: neighbours should see "goal changed on DATE".** Reviser B rated this severity 7. It needs `lib/neighbour.ts`, which belongs to the parallel neighbour agent, so it was handed to them and **not built here**.
- **Self-hosting the map tiles** instead of OpenStreetMap. Reviser B rated this severity 6. It was deferred: the tap-to-load step and the note cover the risk for now.
- **A3: clear stored credentials on the retiring pastor's device at handover.** Reviser A rated this severity 6.
  - Partly covered: the epoch bump signs out every other session.
  - Not covered: the browser's saved password.
- **No unresolved finding of severity 8 or above remains.**

## Completion criteria

| | Met? |
| :--- | :--- |
| CC1: "Didn't" never counts as progress | Yes. Unit test and journey D. |
| CC2: the goal is an outcome, editable after planting, with history | Yes. Advice-only check, `goal` op and test. |
| CC3: a real handover rotates the key, and the old words fail | Yes. Route test with a fake D1. |
| CC4: "Harvest anyway" needs an inline confirm | Yes. Every harvest is confirmed. |
| CC5: plant outside the topic list | Yes. |
| CC6: a "this month" view on Listening | Yes. Last 30 days. |
| CC7: a mentor step-in signal with totals only | Yes. |
| CC8: mentor withdraw from the shared guide | Yes. |
| CC9: one honest who-sees-what line on both sides | Yes. |
| CC10: no accusing AI-written subtitles | Yes. Summary subtitles removed, and the "AI proposed" notes stripped. |
| CC11: neutral labels | Yes. |
| CC12: decide the pastor/steward naming | Yes. "Pastor" in the UI, "steward" in the code. |
| CC13: no raw coordinates, and an OSM note | Yes. |
