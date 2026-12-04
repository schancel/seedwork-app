---
simulated: true
id: history-schema
title: Export schema
---

**SIMULATED DEMO DATA.** `export.json` is fiction for a pitch import. It is not a source. `schema_version` is **2**.

# export.json

| Field | Meaning |
| --- | --- |
| `schema_version` | `"2"` |
| `simulated` | always `true` |
| `label` | `SIMULATED DEMO DATA` |
| `do_not_cite_as_fact` | `true` |
| `model.harvest` | The harvest goal is met on the ground. A letter, a meeting, or a promise is not a harvest. |
| `model.growth` | Ordered milestones. One completed milestone is one notch. |
| `model.task_efforts` | `Easy`, `Medium`, `Bigger` |
| `model.loop` | The brain proposes the next milestone and its tasks. The steward approves or edits. Cultivators do the tasks. The steward marks the milestone done. |
| `seeds[]` | One seed. |
| `seeds[].harvest_goal` | The single concrete fix. Harvest only if this is true on the ground. |
| `seeds[].status` | `harvested` only when the goal is met. Else `partial`, `failed`, `abandoned`, or `active`. |
| `seeds[].milestones[]` | Ordered. `origin` is `ai_proposed` or `steward_edited`. `steward_approved` and `steward_marked_done` record the loop. `outcome` is `worked`, `partly`, `didn't`, or `open`. `what_happened` is the note. `completed` is null while open. |
| `seeds[].milestones[].tasks[]` | 1–4 tasks. `effort` is Easy, Medium, or Bigger. `signup_count` matches `signups.length`. `signups` are demo nicknames. `done` is false on tasks the steward has not closed. |
| `seeds[].fallow` | Or null. A rest, not a harvest. |
| `seeds[].replant` | Or null. A promised fix was walked back and the seed started again from evidence. |
| `voices[]` | `date`, `topic`, `text` (starts with `SAMPLE SIMULATED`), `area`, `has_photo`, `matched_seed` or null, `cultivator` (demo nickname). No date is after 2026-12-03. |
| `stats` | Counted from those arrays. `unique_cultivators_signed_up / unique_voice_people` is about 0.3–0.5. `task_signup_slots` counts a person once per task and stays below the voice-row count. `win_rate_among_closed` is harvested divided by every seed that is not still active. `average_days_to_harvest` and `average_milestones_per_harvest` use harvested seeds only. |

Version 1 stored a flat `steps[]` list and a seed-level `cultivators` total. Version 2 replaces that with `harvest_goal`, `milestones[]`, and `tasks[].signups`.

`voices.jsonl` is the same voice objects, one JSON object per line.

Real cases live only in `playbook/examples/`. This bundle does not include them.
