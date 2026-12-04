Tyler says: implement ALL upgrades from the UX review, not just the must-fixes. Finish the 10 must-fixes you are on, then implement every Should-fix (11-25) and every Nice-to-have (26-33) below, on the same branch and PR. Where an item overlaps a must-fix, treat it as one fix. For #21, rescale hands to roughly 0.3-0.5x voices in the demo data and keep the stats consistent everywhere. Keep the locked look, one main action per screen, the mock fallback without TFF_API_KEY, and never commit or log the key. When done, re-run npm run test:ux, commit the updated ux-screens/, confirm the build passes, and report what changed, anything skipped and why, and which screenshot folders were retaken.

### Should-fix

11. **The plant form placeholder is off-topic and clipped.**
    - Screens: `c-pastor-first-375/03-next-step`, `05-win-line` ("Council fixes the Mukuvisi sewag…" for Monavale wetlands / School fees).
    - Fix: generate the placeholder from the topic (e.g. "The school takes the levy in instalments") and add a "Help me write it" link. Keep Continue disabled with the hint "Write what harvest looks like."

12. **Listening has no counts, and the sparklines are unlabeled.**
    - Screens: `c-pastor-first-375/04-listening` (all sections).
    - Why it fails: the spec says "grouped by topic with counts". The pastor can't tell 66 voices from 6.
    - Fix: put "66 voices · 9 weeks" under each title, sort Ready-to-plant first, and add a collapsed "Still listening" group for topics under the threshold.

13. **"Already planted" is a dead grey label.**
    - Screens: `04-listening` (Potholes, Clinic medicine, Clean water…).
    - Fix: make it a link, "Open seed →".

14. **Raw data is leaking in Listening and Search.**
    - Screens: `04-listening` ("Chitungwiza (neighbouring, mentioned only)", ISO dates `2026-12-03`), `e-search-story-375/01-search` (playbook "id: sewage", "id: water").
    - Fix: show "Chitungwiza · 3 Dec" and give playbook entries their one-line summary instead of the id.

15. **Identical quotes appear back to back.**
    - Screens: `04-listening` ("Insulin was not there this week." ×2, "I pay the levy…" ×2), `01-timeline` / `10-fallow-passed` ("The burst we reported is still there." ×2, "The lights went at dusk…" ×2), Search ("The bucket water was brown again." ×2).
    - Why it fails: this looks like generated data.
    - Fix: dedupe quotes by text per view, and show "+3 said the same" instead.

16. **The same photo posted twice counts as a new neighbour, and an unmatched receipt doesn't say what it joined.**
    - Screens: `b-unmatched-375/01-heard` → `02-same-photo-again` (66 → 67 "neighbours raised this too").
    - Fix: dedupe the same image from the same device ("You already raised this. Thank you."), and name the topic: "66 neighbours raised wetlands too. Pastor sees it in Listening."

17. **The Garden shows no stage variety, and winners repeat the active names.**
    - Screens: `a-congregant-375/08-garden`, `d-pastor-deep-375/09-wins`.
    - Why it fails: all 7 active seeds are "PLANT · Needs hands", with the same drawing, so seed, sprout and harvest are never seen. "Budiriro sewer burst", "Glen View tap days" and "Hatfield refuse day" are both active and past wins, which reads as "it never got fixed".
    - Fix: spread the demo seeds across Seed/Sprout/Plant, mark at least one as "Needs your voice", and suffix repeat seeds ("Budiriro sewer burst · 2nd round").

18. **The two stage vocabularies conflict.**
    - Screens: `01-timeline` (the path says "Growing" while the label above the title says "PLANT").
    - Fix: use one set, Seed → Sprout → Plant → Harvest, on both the path and the label (or map "Growing" = Sprout/Plant and drop the separate label).

19. **Rest / Fallow / Wake has poor clarity.**
    - Screens: `05-fallow` ("Resting. Until 18 December." with no Wake or Back), `06-awake` (no visible change at the top after waking), `01-timeline` ("Rest this seed" is grey and looks disabled), `09-wins` ("FALLOW · None resting.").
    - Fix: use one word ("Resting" in the UI, "Fallow" only as the section title), show a "Resting until 18 Dec · Wake now" banner on the seed, and make "See the garden" → "Back to seed".

20. **The header counter doesn't update after Harvest or Replant.**
    - Screens: `08-harvested` still shows "15 wins", while `09-wins` shows 16. After `10-replant` it still shows 16.
    - Fix: refresh the counter on state change, and briefly highlight "+1 win" on the Harvested screen.

21. **The numbers aren't plausible: hands far exceed voices.**
    - Screens: all headers ("680 voices · 3380 hands"), Garden ("51 voices · 130 hands").
    - Why it fails: a judge will ask why five times more people volunteer than speak.
    - Fix: either rename it to "3380 'I'm in's" or rescale hands below voices (~0.3–0.5×).

22. **The missing-seed page is a dead end.**
    - Screens: `f-edges-375/08-missing-pastor`, `09-missing-congregant` (bare text, no nav at all on the congregant side).
    - Fix: "That seed isn't here. It may have been renamed." with a "Go to the Garden" button.

23. **Search relevance and grouping.**
    - Screens: `e-search-story-375/01-search` ("water" returns the ambulance quote with no hit highlighting).
    - Fix: highlight the matched term, show counts per section ("Voices · 112"), and hide results with no term match.

24. **Pastor nav hides Listening and Garden.**
    - Screens: every pastor header (Search · Story · Settings only).
    - Why it fails: the two places a pastor lives are reachable only through the small "See voices / See seeds" links on home.
    - Fix: change the nav to Home · Listening · Garden · Story, with Search as an icon.

25. **Year in review has demo labels on screen.**
    - Screens: `e-search-story-375/02-year`, `1440/02-year` ("Steward Tariro (demo)… Steward Nyasha (demo)", "The church key was handed on." is redundant).
    - Fix: drop "(demo)" from names (the footer already says simulated), and replace the redundant line with "Every seed and voice stayed with the church."

### Nice-to-have

26. **The Planted and Harvested screens have no celebration.**
    - Screens: `06-planted`, `08-harvested` (text only, while the seedling art appears on the less important screens).
    - Fix: show the seed art on Planted and a harvest basket or full-grown plant on Harvested.

27. **The Photo tab shows no photo.**
    - Screens: `a-congregant-375/03-photo` (no thumbnail or picker visible, and the Where/When fields have no labels once filled).
    - Fix: show the thumbnail with a small "×", and label the fields "Where?" and "When?" (optional).

28. **The receipt doesn't echo the user's words.**
    - Screens: `04-receipt`, `f-edges/02-long`, `03-shona`.
    - Fix: show their sentence in a quote block under "Your voice was added…" so it reads as received.

29. **Layout at 1440.**
    - Screens: `d-pastor-deep-1440/01-timeline`, `07-confirm` (action buttons left-aligned under a centred title), `c-pastor-first-1440/04-listening` (wider column than other pages), `c/02-home` (header counter is tiny grey text, unreadable on a projector), congregant 1440 (narrow column + full-width nav bar).
    - Fix: centre the action stack on seed pages, use one max-width (≈720px) across pastor pages, and bump the counter to 14–15px in a darker colour.

30. **Card alignment in the pastor Garden.**
    - Screens: `d-pastor-deep-375/09-wins` (title x-offset varies per card, and the plant art is smaller than the congregant Garden's).
    - Fix: use a fixed-width icon column.

31. **The alternate step card is cramped.**
    - Screens: `06-awake`, `10-replant` ("Worked 1 of 3 times." touches the card bottom).
    - Fix: add 8–12px of bottom padding.

32. **The Garden loads faded.**
    - Screens: `f-edges-375/05-garden`, `f-edges-1440/05-garden` (active cards caught near-transparent).
    - Fix: shorten or remove the fade-in so screenshots and the projector never catch it mid-animation.

33. **Listening has odd topic/quote matches.**
    - Screens: `04-listening` ("Dust came into the house." under Potholes, "I want to report it the way the province said." as the lead School fees quote).
    - Fix: lead each topic with its most on-topic quote.


DO NOT CHANGE (already works): the congregant receipt wording, the What needs fixing card and tab bar, the pastor home YOUR NEXT STEP, the plant flow two questions, the Did they deliver concept, the Wins list one-liners, From the Brain line, the Story handover sentence, double-tap and Shona handling, and the visual system.
