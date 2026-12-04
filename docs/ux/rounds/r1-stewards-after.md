# Round 1 · stewards and mentors · after the fixes

**What was re-walked**
- Build: `r1-fix-stewards`, the local OpenNext preview on :4196.
- The same goals as round 1, for the three pastor personas and three mentor personas.
- Pastors:
  - Tendai: 375 px, Android, `Africa/Harare`; plus a `America/Los_Angeles` run to check the rest date.
  - Ruth: 375 px.
  - Kamau: 1440 px, `Africa/Nairobi`.

**Evidence**
- The scripted re-walk at `/private/tmp/claude-501/s/513167571260/scratchpad/stew/after.mjs`, which is not committed.
- The journeys that now cover these goals (`ux/journeys.spec.ts`: C, D, K, L, N, O, R, S, T).
- `test/stewards-r1.test.ts`.

**Caveat:** satisfaction scores are simulated persona judgements, as in round 1. They are not user research.

## Pastors

| Goal | Tendai before → after | Ruth before → after | Kamau before → after | What changed |
| :--- | :--- | :--- | :--- | :--- |
| G1 first sign-in | 6 → 7 | 6 → 7 | 7 → 8 | "Pastor sign in." A loading line replaces the blank page. The header no longer waits for `/api/auth/me` when moving between pages. |
| G2 most raised this month | 5 → 7 | 4 → 7 | 4 → 7 | Each topic shows "N in the last 30 days" and is sorted by that count, with ready-to-plant topics first so the Plant button stays above the fold. Raw coordinates are gone ("Rough area shared (on the map)"). |
| G3 plant with a real goal | 5 → 8 | 6 → 8 | 2 → 7 | "Meet the council about the roof" gets the outcome question, and "Keep my words" still lets it through. "Plant something else" sits on Listening and Garden. The goal can be changed later, with the history kept. |
| G4 worked / partly / didn't | 8 → 8 | 4 → 8 | 3 → 8 | Re-walk: Didn't on Glen View left the seed at **Plant**, "4 of 5 done" unchanged, and showed "The milestone stays open." Only Worked grows the seed. "What happened?" names the milestone and appears only once one is approved. |
| G5 mentor, ask, see answer | 6 → 7 | – → 6 | 5 → 8 | The invite has Copy and WhatsApp (code + link). The mentor's answer shows on pastor home ("Your mentor answered") and links to the seed's mentor section. |
| G6 map | 7 → 7 | 2 → 6 | 7 → 7 | The map loads only on a tap ("Load the map (about 700 KB)"), with the OpenStreetMap note. Ruth can now see the size before she spends it. |
| G7 handover | 4 → 7 | 3 → 6 | 3 → 8 | "Hand over to a new pastor" in three numbered steps. The passphrase and church key change together, the old 24 words are refused, and other devices are signed out. Nostr is folded into "Public record: Off." |
| G8 rest, wake, harvest only when fixed | 8 → 8 | 6 → 8 | 5 → 8 | Each harvest asks "Neighbours will see this as fixed. Is it fixed?" Recent voices with dates sit under the check. The rest date in Los Angeles shows the picked day. |
| **Overall** | **6 → 7** | **4 → 7** | **4 → 8** | |

**Church data per screen (H5)**
- Before: `/api/church/hills` was downloaded three times per screen (about 140 KB compressed each).
- After: once per page load. Re-walk: `/pastor`, `/pastor/voices`, a seed page and `/pastor/map` each made **1** church fetch (126 KB uncompressed).
- Not done: a per-screen payload. Every pastor screen still receives the whole church document (see "Left").

## Mentors

| Persona · goal | Before → after | What changed |
| :--- | :--- | :--- |
| M1 Evan-like · G1 sign in + link | 8 → 8 | Unchanged. |
| M1 · G2 who needs help | 4 → 7 | "Where you could help" shows questions waiting, plus growing seeds with "no step recorded for N days". Resting seeds are left out. The list is sorted by need, and the seed list puts growing first. |
| M1 · G3 answer, keep, guide | 6 → 8 | The `line-clamp` fix keeps the question to a small heading (church · seed · date) and a folded body. A shared answer can be taken out of the guide, and "Worth keeping" stays locked while it is shared. The confirm scrolls into view. |
| M1 · G4 what I see | 5 → 8 | The same sentence on both sides: "Totals only, unless your pastor shares a seed or includes neighbours' words in a question." |
| M2 Bishop Ndlovu · G1 | 6 → 8 | The field is "Mentor ID or name", and a unique display name works. The demo card says "Mentor ID". |
| M2 · G2 | 5 → 7 | Home says "Your pastor has not shared the seed list." instead of a missing link. |
| M2 · G3 | 6 → 8 | The share confirm says "The question, the church's name and your name stay out", and asks him to take out neighbours' words and place names first. |
| M2 · G4 | 4 → 8 | No "escalation" or "media note" anywhere: the milestone path and the simulated history were reworded. |
| M3 second mentor · privacy | 2 → 2 | **Unchanged on purpose.** The "Use the demo" box is the brief's `SHOW_DEMO_CREDENTIALS=1` demo, and the box itself says anyone with these codes can sign in. Production must leave `SHOW_DEMO_CREDENTIALS` unset. |

## Left

- **N2:** neighbours should see "goal changed on DATE". The data is stored (`seed.goalChanges`). It needs `lib/neighbour.ts`, which belongs to the neighbour agent.
- **Smaller pages:** each pastor page should get only what it needs (for example a voices-only endpoint for Listening). The church is fetched once now, but every screen still gets the whole document.
- **Map tiles** still come from OpenStreetMap, now only on a tap. Self-hosting them was deferred.
- **Saved passwords:** a handover does not clear the passphrase the retiring pastor's browser saved. It does sign out every session.
- **Translations:** the new sn/nd copy, and the sn/nd Bible book names, are DRAFTS for a first-language reviewer.
