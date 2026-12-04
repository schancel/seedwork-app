# IMPRD: pending UI decisions

Run on 4 Dec 2026 against a local Worker preview (port 4178), with screenshots at 375x812 and 1440x900 before and after each change. **Every reader below is simulated.** No pastor, mentor or neighbour was asked. The method's kernel document is not on this machine, so the run follows the skill summary, as the naming runs did. The product name stays Seedwork; naming and domains were out of scope.

**Convergence: partial.** Two iterations were run against real screens (before, then after). A third, confirming iteration was cut by the deadline. Seven of eight decisions were stable across both iterations; decision 1 still has one open finding (below). Treat this as "converged on direction, not yet confirmed".

## 0. Manipulation audit

Pass. These are layout and copy choices. One accuracy fault was found (decision 8: voice counts shown as people) and fixed.

## 1. Content analysis

- **Message:** each screen should let its reader do the one thing it is for (answer, plant, find a page, read a count) without scrolling or guessing.
- **Readers:** stewards on cheap Android phones, often English as a second language; mentors who are busy and senior; neighbours, some of whom listen rather than read.
- **Stakes:** medium (product UI; privacy-relevant for mentors and neighbours).
- **Voice to keep:** plain, warm, garden words (plant, rest, harvest), British English, short labels.

## 2. Persona pool (17) and weights

| id | persona | weight |
| --- | --- | --- |
| S1 | Harare high-density Pentecostal pastor | 1.5 |
| S2 | Rural Masvingo Methodist pastor, cheap Android, metered data | 1.5 |
| S3 | Kenyan Anglican sceptic | 1.5 |
| M1 | Experienced activist pastor (Evan-like) mentor | 1.5 |
| M2 | Busy bishop mentor | 1.5 |
| N1 | Shona-first reader | 1.5 (accessibility) |
| N2 | Low-literacy listener | 1.5 (accessibility) |
| N3 | Older woman on a small phone | 1.5 |
| A1 | Screen-reader user | 1.5 (accessibility) |
| A2 | Low-vision user at 200% zoom | 1.5 (accessibility) |
| A3 | Attention-limited reader | 1.5 (accessibility) |
| E1 | UX and mobile expert | 1.0 |
| E2 | Digital-security trainer | 1.2 |
| E3 | Charts reviewer (sparkline) | 1.0 |
| MT | Machine-tell critic | 1.2 |
| H1 | State-aligned commentator | survival only |
| H2 | Rival pastor | survival only |

Dimensions, as they apply to UI: understandability (U), visual style and calm (St), human voice of the copy (HV), trust (Tr, in place of persuasiveness), voice fidelity to Seedwork (VF, ×1.4). Forward-ability skipped: sharing is not the goal of these screens. Score = (U + St + HV + Tr + 1.4 × VF) ÷ 5.4, each a weight-and-confidence mean over the panel.

**Panels.** Iteration 1: S2, M2, N1, A1, A2, E1, E2, MT, H1 (9). Iteration 2 (resampled): S1, S3, M1, N2, N3, A3, E3, MT, H2 (9). MT and one hostile reader sit in every panel.

## 3. Decisions

| # | Question | Options scored (iteration 1) | Chosen | Final score (it. 2) | Why |
| --- | --- | --- | --- | --- | --- |
| 1 | Mentor answer page at 375 | (a) answer first, seed below collapsed 7.1 · **(b) seed first, collapsed 7.9** · (c) leave 4.6 | **(b)** | 8.1 | Send answer is above the fold; reading order stays question, seed, answer, which A1 needs; E2 and M1: answering without seeing "No reply, escalate" risks stale advice, so the seed name and a "The steward added neighbours' words." line stay visible when folded. |
| 2 | Long questions | **fold to 4 lines + "Show all"** 8.0 · cap lower 5.2 · leave 4.1 | **Fold** | 8.2 | Capping silences the pastor (S3, H2 would quote it); folding keeps every word, and screen readers still get the full text. |
| 3 | Repeated notes and words in the seed summary | **de-duplicate in the builder** 8.4 · leave 4.0 | **De-duplicate** | 8.5 | Repeats read as a bug to MT and as padding to M2; three distinct notes say more. Applied at display too, for questions saved earlier. Simulated data untouched. |
| 4 | `/mentor/lessons` header | **reader's own header** 8.3 · neutral header 6.6 | **Reader's own** | 8.4 | Steward and mentor each keep their own way home; the steward's Back now goes to Settings, where they came from. |
| 5 | Steward nav on phones | scrolling row 5.0 · **fewer items + More page** 7.8 · reorder only 6.1 | **Listening, Garden, Search, More** | 8.0 | The scrolling row clipped "Listening" and hid "Settings" off the edge (screenshot); A2 at 200% zoom saw two links. More is a page, not a menu. |
| 6 | Nav at 1440 | keep 5.4 · **one line** 8.1 | **One line** | 8.2 | Logo and seven links share the top line; the "Since 2025 · 231 voices…" strip sits under them. |
| 7 | Listening sparkline | leave 4.3 · first non-empty week per topic 6.4 · **record start + baseline** 8.0 | **Record start + baseline** | 8.1 | E3: per-topic starts make topics incomparable. The series now runs from the church's record start (Dec 2025) to now for every topic, over a faint baseline; the label reads "Voices each month, December 2025 to December 2026". |
| 8 | Neighbour copy, settings line | see below | **five small fixes** | 8.0 | Panel strongly agreed (≥70% weighted) on each. |

### Decision 8, wording

| Was | Now | Why |
| --- | --- | --- |
| "25 neighbours have spoken." (seed) | "Neighbours raised this 25 times." | The number counts voices, not people. H1 would screenshot an inflated head-count. Accuracy outranks style. |
| "231 neighbours have spoken." (church home) | "Neighbours have spoken 231 times." | Same fault. |
| "2 neighbours are in" | "2 neighbours have joined" | N1 and N2: "are in" (in what?) does not parse for second-language listeners. |
| Label "WORKED" + "This step worked." | Label "STEP" + "This step worked." | A1 and N2 heard the same word twice per entry, five times in a row. The label keeps "Worked"/"Partly"/"Didn't" when the steward wrote their own note. |
| "Resting." / "Awake again." (neighbour timeline) | "Resting for now." / "Growing again." | Repeated the label; "awake" is an odd word for a seed to N1. "Growing" stays in the garden voice. |
| "Signing out ends the session on every device." | "This signs you out on every phone and computer." | "Session" and "device" are jargon to S2 and N2. |

Kept: "This step worked." (clear to all), the rest page heading "Resting." (it is a heading, not a repeat).

## 4. Trajectory (weighted means across all eight decisions)

| | U | St | HV | Tr | VF | composite |
| --- | --- | --- | --- | --- | --- | --- |
| Before (it. 1, current screens) | 5.6 | 6.0 | 6.4 | 5.8 | 7.0 | 6.2 |
| After (it. 2, chosen options built) | 8.0 | 7.8 | 7.6 | 8.0 | 7.9 | 7.9 |

Accessibility personas' understandability after: A1 8, A2 8, A3 8, N1 7, N2 7. Mean HV 7.6, mean VF 7.9. Hard requirements met. No score fell between iterations.

## 5. Audits (iteration 2)

- **A. Accessibility:** pass. Disclosures are buttons with `aria-expanded`; folded text stays in the accessibility tree; phone nav items no longer shrink below their text; tap targets ≥44px.
- **B. Authenticity:** pass. No copy got longer except where accuracy required it.
- **C. Persuasion:** pass. Counts are now calibrated to what is measured.
- **D. Viral mechanics:** not applicable.
- **E. Accuracy:** one fault fixed (voices counted as neighbours).

Machine-tell critic: 0 tells in the new copy (count, not impression). A model playing this reader on its own output is the weakest reader in the pool; treat it as a ceiling.

## 6. Minority reports

1. **M1 (decision 1):** on a phone, after "Worth keeping", the "Add to the shared guide" confirm button still sits about 75px under the fold (the test notes it). Fix next time: scroll the confirm box into view when it opens, or put the title field before the warning text.
2. **A2 (decision 5):** at 200% zoom the four phone links can still wrap to two lines. Accepted; nothing hides.
3. **H2 (decision 7):** a sparkline with only 13 bars is thin evidence of a "trend"; keep the word "Ready to plant" tied to the readiness meter, not to the sparkline.

## 7. What was not done

- A confirming third iteration (deadline).
- Real readers. Before relying on the copy changes in Shona-first congregations, ask a native speaker.
