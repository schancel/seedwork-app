# IMPRD: neighbour copy, round 1

Run on 4 Dec 2026 on the new and changed English copy for `/c/*` (the concept was settled first by `r1-neighbours-impcd.md`). **Every reader is simulated by one model (Claude Opus).** No neighbour, pastor or native Shona/Ndebele speaker was asked. The sn/nd strings added are drafts in the glossary's register (`docs/i18n/README.md`) and carry the files' DRAFT header.

## 0. Manipulation audit

Pass. The copy informs (who reads, what is sent, what happened) and asks nothing of the reader beyond what the screen does. One accuracy fault was in the old copy ("anonymous" next to a number field; "We'll keep you posted" with no channel) and is removed.

## 1. Content analysis

- **Message:** say what is broken; your pastor reads it; you can see what happens and help if you want.
- **Readers:** Harare and Bulawayo neighbours, mostly on small Android phones, many reading English as a second language, some listening rather than reading; wary of lists and of anything that sounds political.
- **Action:** send one line (and a place), read an honest receipt, come back and see what happened.
- **Stakes:** HIGH (privacy and political safety of neighbours in Zimbabwe). Persona simulation is not enough here: before real congregations use it, a native speaker and a few real neighbours must read it (sn/nd review files first).
- **Voice to keep:** plain, warm, short, British English, garden words only where they already live (seed, garden, fixed).

## 2. Persona pool (16)

| id | persona | weight |
| --- | --- | --- |
| T1 | Chipo, 34, Budiriro, Shona-first, mixes English | 1.5 (target) |
| T2 | Mr Moyo, 67, 360px phone, 150% text, fears lists | 1.5 (target, accessibility) |
| T3 | Tafadzwa, 22, student, sceptic, wants evidence | 1.5 (target) |
| T4 | Mai Rudo, 58, listens with read-aloud | 1.5 (target, accessibility) |
| A1 | Screen-reader user | 1.5 (accessibility) |
| A2 | Attention-limited reader | 1.5 (accessibility) |
| A3 | Non-native English reader | 1.5 (accessibility) |
| P1 | Pentecostal congregant who hears "seed" as offering | 1.0 |
| P2 | A pastor reading what his neighbours see | 1.0 |
| E1 | Digital-security trainer | 1.2 |
| E2 | Mobile UX expert | 1.0 |
| E3 | Shona translator | 1.0 |
| MT | Machine-tell critic | 1.2 |
| H1 | State-aligned commentator looking for "opposition organising" | survival |
| H2 | WhatsApp sceptic: "a church harvesting data" | survival |
| H3 | Cynic: "the church is co-opting complaints" | survival |

Dimensions: understandability (U), style (St), human voice (HV), trust (Tr, in place of persuasiveness), voice fidelity (VF ×1.4). Forward-ability skipped (not a sharing screen). Composite = (U + St + HV + Tr + 1.4·VF) / 5.4.

## 3. Iterations

### Iteration 1 (draft copy). Panel: T2, T4, A1, A3, P1, E1, MT, H1, H2

| Line (draft) | Finding | Support | Change |
| --- | --- | --- | --- |
| "Together we turn our concerns into change." (existing) | H1: "change" is the old opposition slogan word (*chinja*); screenshot line. | 8/9 | → "Together we fix what troubles us." (matches the sn/nd drafts, which already said this) |
| "WE ARE DOING IT" (garden, seed) | H1: shouted chant reads as a rally. T4: read aloud as letters. | 7/9 | removed from neighbour pages |
| "Your voice is anonymous, and the Steward listens." | E1, H2: untrue next to a number field; "Steward" unknown. | 9/9 | → "No name or number needed. Only your pastor reads what you send." |
| (none) | P1: "seed" + church = offering. | 7/9 | add "Nothing to pay. Here a seed is a problem we fix together." under the privacy line on the landing |
| "Only your pastor reads this. A mentor sees your words only if your pastor shares them…" | A3, T2: "mentor" means nothing to a neighbour. | 8/9 | → "Your pastor may show a few lines to a senior pastor for advice, never your name or place." |
| "Where?" with placeholder "Where?" | T4, A1: label read twice; nothing says why it matters. | 7/9 | placeholder "Suburb, street or landmark"; help "Name the suburb, so it can join the right seed." |
| "Keep me posted" | E1, H2: implies messages; none exist. | 9/9 | → "Follow on this phone" + "This phone shows you what happens here, for 30 days. Nothing is sent." |
| "Nickname" | T2: why do they want my name? | 8/9 | label "Nickname (any name you like)" + "Your pastor sees your nickname on the helpers list. Neighbours see only how many." |
| "Your voice was heard." alone | T3 (from findings): heard by whom, then what? | 9/9 | + "Your pastor will read it. It is not part of a seed yet." |

Scores (weighted means): U 6.1 · St 6.4 · HV 6.6 · Tr 5.2 · VF 6.9 → **6.3**. Accessibility U: T2 5, T4 6, A1 6, A3 5 (blocking).

MT count on the draft: 3 tells (a tricolon privacy sentence; "Here's how it works"-style signpost in an early privacy draft; two adjacent lines opening "Only your pastor…"). The signpost was never shipped; the repeat is accepted as deliberate (it is the one fact people need twice: on the form and on the receipt).

### Iteration 2 (revised copy, built). Panel resampled: T1, T3, A2, A3, P2, E2, E3, MT, H3

| Finding | Support | Change |
| --- | --- | --- |
| A3, A2: "What's wrong?" contraction read as "what is" by read-aloud anyway; use the full form for the box label so screen readers and learners agree. | 6/9 | label "What is wrong?" |
| E2: "Change the photo" once a photo is picked, so the same button doesn't say "Add" twice. | 8/9 | done |
| E3: Shona "chinja" in "Change the photo" echoes the slogan word too. | 6/9 (accepted on H1's earlier finding) | sn → "Isa mumwe mufananidzo" ("put another photo") |
| T3: step lines "This step worked." need the step's name. | 9/9 | timeline shows the milestone label before each outcome |
| H3: "Ask again" is fine; "Join the delegation" would be quoted. | 9/9 | neutral labels in the neighbour view (IMPCD claim 14) |
| P2: a pastor reading "Your pastor will choose the next step" — accurate (a proposed milestone is not approved). | — | kept |

Scores: U 7.9 · St 7.6 · HV 7.7 · Tr 7.9 · VF 7.8 → **7.8**. Accessibility U: A2 8, A3 7, (T2, T4 not sampled; re-checked in it. 3).

### Iteration 3 (confirming). Panel resampled: T2, T4, A1, P1, E1, MT, H1, H2, H3

No new change reached 70%. T2 8 U (button visible above the bar at 150% text, no number asked), T4 7 U, A1 8 U (textbox named, one photo control, tiles say their stage, the empty `alert` that remains is Next.js's route announcer outside `main`). H1 found no line to screenshot on the neighbour pages; H2's "data" charge is answered on the form, the receipt and the follow button.

Scores: U 8.0 · St 7.7 · HV 7.8 · Tr 8.1 · VF 7.9 → **7.9**.

## 4. Trajectory

| | U | St | HV | Tr | VF | composite |
| --- | --- | --- | --- | --- | --- | --- |
| It. 1 (draft) | 6.1 | 6.4 | 6.6 | 5.2 | 6.9 | 6.3 |
| It. 2 | 7.9 | 7.6 | 7.7 | 7.9 | 7.8 | 7.8 |
| It. 3 | 8.0 | 7.7 | 7.8 | 8.1 | 7.9 | 7.9 |

**Converged:** iterations 2 and 3 are stable, hard requirements met (every accessibility persona U ≥ 7, mean HV 7.8, mean VF 7.9, no hostile finding left unanswered), nothing declined.

## 5. Audits (iteration 3)

- **A. Accessibility:** pass. Labelled textarea; one accessible name per control; help lines tied with `aria-describedby`, not inside the label; tiles announce "{name}, {stage}"; status messages only render when they have text; rem-based sizes (no fixed 11px on neighbour pages).
- **B. Authenticity:** pass. Copy got shorter or stayed the same except where accuracy needed a clause.
- **C. Persuasion:** pass. Nothing promises a message, a reply or a seed that isn't there.
- **D. Viral mechanics:** not applicable.
- **E. Accuracy:** pass with the minority reports below.

Machine-tell critic: 1 tell in the final copy (the repeated "Only your pastor reads…" on form and receipt, kept on purpose). A model playing this reader on its own output is the weakest reader in the pool; treat it as a ceiling.

## 6. Final copy (English)

| Where | Line |
| --- | --- |
| Landing heading | Together we fix what troubles us. |
| Landing | No name or number needed. Only your pastor reads what you send. |
| Landing | Nothing to pay. Here a seed is a problem we fix together. |
| Form | What is wrong? · Add a photo / Change the photo (optional) · Where? (optional), placeholder "Suburb, street or landmark", help "Name the suburb, so it can join the right seed." · When? (optional) |
| Area box | Add my rough area — Only your pastor sees this, rounded to about 1 km. |
| Under Send | Only your pastor reads this. Your pastor may show a few lines to a senior pastor for advice, never your name or place. Photos lose their location. |
| Receipt, attached | Your voice was added to {seed} · You and N others raised this. · Only your pastor reads your words. |
| Receipt, heard | Your voice was heard. · Your pastor will read it. It is not part of a seed yet. · Only your pastor reads your words. |
| Receipt, no area | Your rough area wasn't added. |
| Since you spoke | Latest: {milestone}, {date}. / Nothing new since {date}. / You spoke on {date}. Your pastor has it. It is not part of a seed yet. / Kept on this phone for 30 days, without your words. |
| Seed | Fixed · {month year} · This work has stopped. · How to help · Lend a hand · Follow on this phone — This phone shows you what happens here, for 30 days. Nothing is sent. · Nickname (any name you like) — Your pastor sees your nickname on the helpers list. Neighbours see only how many. · Your pastor will choose the next step. |
| Removed from neighbour pages | the tagline, "WE ARE DOING IT", "anonymous", "Add your voice", "Keep me posted", the WhatsApp field, "Choose the next step", "Pastor took it to Harare Water". |

## 7. Minority reports

1. **T3 (sceptic):** "You and 25 others raised this" still counts the whole topic, not this suburb (see IMPCD minority 1).
2. **E1 (security trainer):** "Only your pastor reads this" is not true on the shared demo, where anyone with the printed codes signs in as the pastor. Fine for a labelled demo; never on a real church with `SHOW_DEMO_CREDENTIALS=1` (now enforced for the codes card).
3. **E3 (translator):** every sn/nd line here is machine-drafted. "nharaunda" for suburb and "zvakaenzanisirwa kusvika 1 km" for "rounded to about 1 km" need a native speaker first (safety-critical, checklist item 2).
