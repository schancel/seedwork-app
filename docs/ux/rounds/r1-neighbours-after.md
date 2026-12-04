# R1 neighbours: after the fixes

Same method as the round-1 findings: Playwright scripts driving the four simulated neighbours through the same goals, on an OpenNext Worker preview (port 4195, branch `r1-fix-neighbours`, no `TFF_API_KEY`, so the saved-guide classifier). Same viewports, geolocation settings and photo: N1 375x812 geolocation granted; N2 360x640 with root font-size 150%, geolocation denied; N3 375 denied; N4 375 read through the accessibility tree. The local database carried voices from the earlier test runs, so counts are a little higher than the bundle's. **The readers are simulated**; the scores are the persona's judgement as played by the model, from what the screen said (logs `a1.log`–`a4.log`, screenshots N1–N4 in the round's scratch folder `neighbours-after/`).

## Persona x goal (completion · satisfaction 1–10)

| Goal | N1 Chipo | N2 Mr Moyo | N3 Tafadzwa | N4 Mai Rudo |
| --- | --- | --- | --- | --- |
| G1 understand / safe | partly · 6 → **yes · 8** | partly · 3 → **yes · 8** | partly · 4 → **yes · 7** | partly · 4 → **yes · 7** |
| G2 report | photo misfiled · 5 → **yes · 7** (Shona line with "kuBudiriro 5" joins Budiriro sewer burst; photo with no words is "heard", not misfiled) | yes · 7 → **yes · 8** (Glen View 1 water joins Glen View tap days) | misfiled · 3 → **yes · 8** (streetlights heard, not filed; photo + "Hatfield" rubbish joins Hatfield refuse day · 2nd round, Where kept when the caption was added) | misfiled · 4 → **yes · 7** (Mabvuku water heard; no growing Mabvuku water seed, so none is claimed) |
| G3 receipt: next / who sees | partly · 5 → **yes · 8** | partly · 4 → **yes · 8** | no · 3 → **yes · 7** | partly · 4 → **yes · 8** |
| G4 others / anything done | yes · 7 → **yes · 7** | partly · 5 → **yes · 7** (garden fits at 150%, no sideways scroll) | partly · 4 → **yes · 7** (win shows "Fixed · May 2026" first, no join buttons, each step named) | partly · 3 → **partly · 6** |
| G5 join a seed | yes · 6 → **yes · 8** (Lend a hand: nickname only, says who sees it) | hollow · 4 → **yes · 8** (Follow on this phone, "Nothing is sent") | partly · 3 → **yes · 7** (Follow makes 0 API calls and says so; "Add your voice" gone) | partly · 3 → **yes · 7** (nickname field named, purpose read out) |
| G6 come back | partly · 4 → **yes · 7** (both seeds listed; "Nothing new since 30 Nov 2026.") | partly · 5 → **yes · 7** | partly · 2 → **yes · 6** ("You spoke on 1 Dec 2026. Your pastor has it. It is not part of a seed yet.") | not run → not run |
| G7 location area | yes · 5 → **yes · 8** (0 location requests on photo pick, 1 on Send) | n/a · 3 → **partly · 6** (denied; "Your rough area wasn't added.") | yes · 6 → **yes · 7** | n/a |

Overall (persona voice):
- N1 Chipo: 6 → **8**. "It put my sewage line in the Budiriro one. The photo alone just said my pastor has it, that's fair. And it told me who reads it."
- N2 Mr Moyo: 4 → **8**. "No number, no name. The green button is where I can see it. Follow on this phone, nothing is sent: good."
- N3 Tafadzwa: 3 → **7**. "It didn't pretend my streetlights were a clinic road. The finished one says Fixed, May 2026, and the steps have names now. I'd still like to know what 'Ask again' was."
- N4 Mai Rudo: 3 → **7**. "The box says 'What is wrong?' now. It said my water was heard, not that it went to Glen View."

## Checks recorded in the run

- No JS errors and no HTTP ≥400 in any run.
- N2 at 360x640 / 150% text: main button bottom 330px, bottom bar top 543px; no text under 18px computed size on the landing; no horizontal overflow on landing, compose, receipt, garden or seed.
- N3: 0 join/task buttons on a fixed seed; 0 API calls on "Follow on this phone".
- N4 accessibility tree: textbox "What is wrong?"; one "Add a photo" button; seed tiles "Glen View tap days, Plant"; "Where? (optional)" with its help as a separate described paragraph; status only while sending. One empty `alert` remains at the end of `body`: Next.js's route announcer, outside `main`, not ours.

## Still open

- Counts are voices on the topic church-wide (IMPCD minority 1).
- Milestone ladder still shows the steward's status word "Proposed" on neighbour pages (shared `MilestoneLadder`).
- "Neighbours did N tasks · Steward did M" (shared `work.strip`) still says "Steward" on neighbour seed pages.
- The Contribution line on the garden uses a fixed 15px size (shared `Progress.tsx`).
