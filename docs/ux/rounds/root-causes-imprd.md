# Root causes · pastor-facing copy · IMPRD v1.1.0 (quick run)

Method: IMPRD v1.1.0 (`conceptual-refinement/methodologies/`), run as a short pass on settled copy. The concept was settled first, in `docs/concepts/root-causes-impcd.md` and its addendum. IMPRD changed wording only.

**Scope**
- English (the source) for the Listening card, the confirm and reject buttons, the quote labels, the "name a cause" note, the harvest evidence line, the neighbour receipt line and the mentor line.
- sn and nd are DRAFTS that follow `docs/i18n/README.md`. They were updated to match the English meaning. The words for "cause" (chikonzero, imbangela) are flagged for a native speaker in `docs/i18n/review-sn.md` and `review-nd.md`, section 6.

**Run**
- A single agent (Claude Opus) simulated every persona. No real reader took part, so read the scores as structured self-critique, not as user evidence.
- Stakes: MEDIUM to HIGH (pastors in Zimbabwe; anything a neighbour sees must not blame anyone). Real readers are needed before a pilot: a Harare pastor and a Shona and an Ndebele first-language reader.
- The machine-tell critic is the weakest reader here, because the tells are the model's own defaults. Treat its count as a floor on what a human would find.

## Manipulation audit (before scoring)

Checked: urgency, false certainty, blame, fear, social proof.

- **Found:** "These N likely causes explain X%" stated an explanation as fact. Fix: "may explain".
- **Found:** "Health risk" sits next to sewer and refuse causes. It is a label for the pastor only, it never names a disease, and it never changes the count. Kept.
- **Nothing found** that pushes the pastor to confirm, to escalate or to publish. Confirm and reject are equal-weight inline choices, and "Check on the ground before you confirm" appears where the news and the reports agree.

## Personas (sampled from the round-1 pool, as the brief asked)

| # | Persona | Reads as |
| :--- | :--- | :--- |
| P1 | **Tendai**, pastor, phone, chiShona first (accessibility, 1.5×) | Plain, short, fits at 375 px? |
| P2 | **Ruth**, urban pastor, careful with words (target, 1.5×) | Does each sentence say exactly what happens? |
| P3 | **Kamau**, diaspora pastor, desk (target) | Does the number mean what it seems to? |
| P4 | **Hostile state commentator** (hostile) | A line to screenshot as blame or campaigning |
| P5 | **Security trainer** (expert) | Does any line promise more privacy than the code keeps? |
| P6 | **Machine-tell critic** (1.2×) | Count of generated-voice tells |
| P7 | **Shona reader** (accessibility, 1.5×) | Do the drafts carry blame, offering or campaign senses? |

## Scores (1–10 unless stated; hard minimums: understandability ≥7, human voice ≥7, voice fidelity ≥7)

| Persona | Iteration 1 (built copy) | Iteration 2 (shipped) |
| :--- | :--- | :--- |
| P1 Tendai, understandability | 6 | 8 |
| P2 Ruth, precision | 5 | 8 |
| P3 Kamau, understandability | 7 | 8 |
| P4 Hostile commentator (quotable lines; lower is better) | 2 | 0 |
| P5 Security trainer | 6 | 8 |
| P6 Machine-tell count (lower is better) | 3 | 1 |
| P7 Shona reader, understandability | 6 | 7 (pending a real reader) |
| Mean human voice | 7 | 8 |
| Mean voice fidelity (plain, pastoral, British) | 7 | 8 |

Iteration 2 changed nothing further on a re-read by the same seven, so the run stopped there (stable, no decline, hard requirements met on simulated readers).

## Findings and changes (iteration 1 → 2)

| Where | Before | After | Who asked, and why |
| :--- | :--- | :--- | :--- |
| Card title | What may lie behind it | What may lie behind the reports | P1, P6: "it" had nothing to point to on the page. |
| Headline | These N likely causes explain X% … / "This 1 likely cause explains …" | One likely cause may explain X% … / N likely causes may explain X% … | P2, P4: "explain" stated a guess as fact. P6: "This 1" read as a template. |
| Confirm | Yes, likely the same cause | Yes, likely one cause | P1, P2: "the same as what?" Shorter at 375 px. |
| Reject | No | No, not one cause | P2: a bare "No" did not say what was refused. It stays a quiet text button, so it is not pushed. |
| Quote label | May share: {name} | Possible cause: {name}, or Likely cause: {name} once confirmed | P2, P3: the label must follow the status (C11: possible vs likely). |
| Pastor's own name, note | Neighbours may see this name. Naming the broken thing is safer. | If you start the work from it, neighbours may see this name. Naming the broken thing is safer. | P5: neighbours see a cause only when the work is planted from it. The old line promised less privacy than the code keeps, and left the pastor unsure when it shows. |
| Harvest | … do not mean it is fixed: check the fix on the ground. | … do not mean it is fixed. Check the fix on the ground. | P1: two short sentences read more easily than a colon. |
| Neighbour receipt | Your report may share a cause with N others. | Your report may have the same cause as N other reports. | P1, P7: "share a cause" read as a campaign ("a cause to support"). "Others" left unclear whether people or reports. |
| Mentor line | … may explain X% of the last 30 days | … may explain X% of reports in the last 30 days | P3: a share of "days" is not a share of anything. |

Kept as they were: "Possible shared causes to check", "How to check: …", "From the news:", "Look for a shared cause in {place}", "No clear physical cause found.", "Found a possible shared cause. It is listed above.", "No likely causes yet. When you confirm one, it shows here.", "Simulated: built from the demo history, not real reports."

## Hostile-reader check (P4)

- Screenshot candidates in iteration 1: "explain X%" (overclaim) and "share a cause" on the neighbour receipt (campaign sense in English). Both changed.
- Cause names come from a fixed thing + state + place template and pass the banned list (no acts, actors, parties, officials, money or diseases). The pastor's own names get a note, not a block.
- No neighbour or mentor screen shows a cause name, type or place.

## Minority reports (kept)

1. **P3 Kamau:** "may explain 5%" will read as "the tool is not working" on a church with few placed reports. The ledger rejected a line about voices with no place (N4). Watch it in the pilot.
2. **P7 Shona reader:** chikonzero and imbangela may lean towards "who is to blame". Until a first-language reader checks them, the sn and nd cause strings stay DRAFT (review files, section 6).
3. **P2 Ruth:** "Health risk" next to a cause could still alarm a pastor reading quickly. It is a label for the pastor only; revisit with a real pastor.

## Accessibility audit

- Every new string is one or two short sentences, plain words, no abbreviations.
- Buttons are at least 44 px tall; the first possible cause's confirm button is above the fold at 375 × 812 (checked by the journey's fold test and by eye).
- Nothing overflows sideways at 375 or 1440 (journey U asserts it).
