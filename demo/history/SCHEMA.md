---
simulated: true
id: history-schema
title: Export schema
---

**SIMULATED DEMO DATA.** `export.json` is fiction for a pitch import. It is not a source.

# export.json

| Field | Meaning |
| --- | --- |
| `schema_version` | `"1"` |
| `simulated` | always `true` |
| `label` | `SIMULATED DEMO DATA` |
| `do_not_cite_as_fact` | `true`. The app must not treat rows as evidence. |
| `church` | Demo name only. |
| `period` | First seed through the snapshot date. |
| `seeds[]` | `id`, `title`, `topic` (an issue id), `area`, `status` (`harvested`, `partial`, `failed`, `abandoned`, `active`), `win_line`, `started`, `closed` (null if active), `cultivators`, `stages[]`, `steps[]`, `happened[]` (`result` is `worked`, `partly`, or `didn't`), `fallow`, `replant`. |
| `voices[]` | `date`, `topic`, `text` (always starts with `SAMPLE SIMULATED`), `area`, `has_photo`, `matched_seed` or null. |
| `stats` | Counted from those arrays. `win_rate_among_closed` excludes active seeds. `average_days_to_harvest` is harvested seeds only. Signups can double-count a person who joined two seeds. |

`voices.jsonl` is the same voice objects, one JSON object per line.

Real cases live only in `playbook/examples/`. This bundle does not include them.
