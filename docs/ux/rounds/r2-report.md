# Round 2: simulated users, all groups (4 Dec 2026)

All readers simulated. Local preview of `cloudflare-d1-auth` 85eaccb, fresh local D1 per group. Screenshots and scripts were kept in the session scratchpad (not durable).

## Satisfaction (r1 → r1 after → r2)

| Persona | r1 | r1 after | r2 |
|---|---|---|---|
| N1 Chipo | 6 | 8 | 7 |
| N2 Mr Moyo (360, 150% text) | 4 | 8 | 6 |
| N3 Tafadzwa | 3 | 7 | 6 |
| N4 Mai Rudo (screen reader) | 3 | 7 | 7 |
| Shona neighbour | – | – | 7 |
| Tendai | 6 | 7 | 8 |
| Ruth (400 kbps) | 4 | 7 | 8 |
| Kamau | 4 | 8 | 7 |
| Ndebele pastor | – | – | 6 |
| M1 phone mentor | 6 | 8 | 8 |
| M2 Bishop Ndlovu | 5 | 8 | 7 |
| M3 unlinked (demo by design) | 2 | 2 | 2 |

The r1 after-scores were inflated: that re-walk ran on a database still holding test voices, which hid H1.

## Findings: 0 critical, 2 high, 10 medium, 17 low

- **H1** Pastor and neighbour counts disagree ("You and 0 others raised this"; pastor 25 vs neighbour 2). Planting attaches no voices; pastor count is topic-wide.
- **H2** Shared-guide Short title is pre-filled with the question text, beside a line promising the question stays out.
- M1 demo history: DONE next to "This step didn't work". M2 two names for the same milestones (pastor vs neighbour). M3 "Lend a hand" / "Following" forgotten after reload; follows missing from "Since you spoke". M4 rough-area box re-ticks itself after unticking. M5 receipt opens scrolled past its headline at 360/150%. M6 sn/nd: stored system text (milestones, notes, facts, tasks, verses) stays English. M7 a pastor's test seed shows on the shared public demo page. M8 focus stays on body when the report form opens. M9 a photo with Where "Budiriro 5" and no words is only heard. M10 demo voice "report it the way the province said" still shown.
- 17 lows (copy, edited-answer mark, name matching, layout residue).

## Root causes (severity-weighted, high 5 / medium 3 / low 1)

| # | Root cause | Share |
|---|---|---|
| 1 | Confirmations and promises written apart from what is stored | 28% |
| 2 | Demo built as data under different rules from live code | 21% |
| 3 | Each audience computes the same fact separately | 18% |
| 4 | No layout/focus budget on state change | 16% |
| 5 | One-off copy | 11% |
| 6 | Translation covers UI strings, not stored text | 7% |

Top three = 67% and both highs. Round-1 causes (a) and (c) recurred; (b), (d), (e) mostly fixed.

## Verdict

Stop rule not met. Round 3: fix root causes 1–3 (+ M5, M8) at the root with guard tests; re-run every group on a freshly reset database.
