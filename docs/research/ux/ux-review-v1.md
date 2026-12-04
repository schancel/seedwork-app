# Seedwork UX review v1, from screenshots only

Reviewed: 80 screenshots in `ux-screens/` (all 375 shots read in full, including tall pages split into sections; key 1440 shots checked for layout). Reviewed Thu Dec 3, 2026, evening PT. No app changes made.

## 1. Verdict

**First-time congregant:** The core loop works. Write, Send, then "Your voice was added to Budiriro sewer burst · You and 85 others raised this" is the strongest moment in the product. But the landing screen never says what Seedwork is or what a seed is, and "3380 hands" means nothing to a newcomer. After "I want to help" the congregant is asked the same question again with different labels, then hits a dead end ("You're one of 124 hands.") with nothing to do next.

**First-time pastor:** The "Your next step" home is clear and calm, and the Listening → Plant → Planted path is easy to follow. It then falls apart deeper in. Every outcome ("worked", "partly", "didn't") says "It grew." and leaks raw codes ("worked. worked"). The Planted screen shows a `127.0.0.1` URL. The seed page still says "Next step: Log it with Harare Water" after the timeline shows it was logged on 7 Oct, which is exactly the "loops in circles" feeling Tyler described. The timeline also shows events dated after today.

**Overall:** The look is right (calm, sage and leaf, one action per screen), and the simulated history makes it feel lived-in. About ten copy and state bugs, most of them one-line fixes, decide whether a judge sees a polished product or a prototype. Fix the Must list before rehearsal and the 375 demo path is pitch-ready.

## 2. Ranked recommendations

### Must-fix before tomorrow's rehearsal

1. **Every step outcome says "It grew." and shows a raw enum.**
   - Screens: `d-pastor-deep-375/02-worked.png`, `03-partly.png`, `04-didnt.png`; timeline `06-awake` ("This step worked. worked", "…did not move it. didnt").
   - Why it fails: a pastor who says the step didn't work is told "It grew.", and the doubled word looks broken on the projector.
   - Fix: use three headlines, "It grew." / "A little growth." / "Not this time.", with one line each and no enum text. The timeline line becomes just "Worked", "Partly worked" or "Didn't move it".

2. **The primary button after logging a step is "Rest this seed".**
   - Screens: `02-worked`, `03-partly`, `04-didnt`.
   - Why it fails: the natural next move is the next step, so resting reads as giving up, and the screen pushes the pastor out of the flow.
   - Fix: make the primary "Choose the next step", which returns to the seed's Next Step section, and make "Rest this seed" a quiet text link.

3. **"Next step" repeats a step already done, which creates the loop.**
   - Screens: `d-pastor-deep-375/01-timeline` (logged 7 Oct, and the Next step is still "Log it with Harare Water"), `10-replant`, `a-congregant-375/05-seed`.
   - Why it fails: this is the exact "buttons loop you in circles" complaint, because progress happened and the UI ignores it.
   - Fix: exclude steps already in the timeline from Next step, and show the next playbook step instead (e.g. "One office, one question" → "Follow up in 14 days").

4. **The localhost URL and raw seed ID are on the Planted screen.**
   - Screens: `c-pastor-first-375/06-planted.png`, `1440/06-planted.png` (`http://127.0.0.1:4173/c/hills/seed/seed-mx8e9evf`).
   - Why it fails: it looks broken in a screenshot and means nothing to a pastor.
   - Fix: remove the URL line and show the seedling plus "School fees is planted. Tell your people." with "Share to WhatsApp" as the primary button.

5. **Share after planting shares the church link, not the seed.**
   - Screens: `c-pastor-first-375/06-planted.png` → `07-share.png` ("Share your church link" + QR, with no Back).
   - Why it fails: the pastor just planted "School fees" and expects to send that seed, and the screen has no way back.
   - Fix: title it "Share School fees", prefill the WhatsApp text with the seed name and link, and add Back.

6. **The timeline shows future dates.**
   - Screens: `f-edges-375/10-fallow-passed` (9, 14, 16 and 28 Dec 2026 entries, with today being 3 Dec).
   - Why it fails: a judge who reads dates will see a fake.
   - Fix: clamp the simulated history at today's date (drop or shift any event after Dec 3, 2026).

7. **The congregant landing never explains itself.**
   - Screens: `a-congregant-375/01-land.png`, `f-edges/01-empty`, `06-back`, `07-refresh`.
   - Why it fails: someone arriving from a WhatsApp link sees "What needs fixing?" and a counter, with no "who is listening, is it anonymous, what happens next". There's also a big empty lower half, and "Seeds growing (7)" looks like a heading rather than something you can tap.
   - Fix: add one line under the church name, "Tell Pastor what needs fixing. No name needed. When enough neighbours say it, it becomes a seed we act on together." Then show "Seeds growing" expanded as 2–3 mini cards with a "See all" chevron.

8. **"Stay involved?" is asked twice with different words, and "Lend a hand" is a dead end.**
   - Screens: `a-congregant-375/04-receipt` (No thanks / Keep me posted / I want to help) → `05-seed` ("I'm in") → `06-levels` (Voice only / Keep me posted / Lend a hand) → `07-hands` ("You're one of 124 hands." and nothing else).
   - Why it fails: it feels like the first answer was ignored. There is no nickname or WhatsApp field, which the spec requires, and no "what now".
   - Fix: use one label set everywhere (Just my voice / Keep me posted / Lend a hand). "Lend a hand" opens nickname + optional WhatsApp. The confirmation reads "You're in. Pastor will message helpers before the next step," and shows the next step with its date.

9. **The Harvest confirm makes Harvest the primary button even when voices say "Not yet".**
   - Screens: `d-pastor-deep-375/07-confirm.png` (two "Not yet" voices, big green Harvest).
   - Why it fails: it undermines the whole "don't take the council's word" story you'll tell in the pitch.
   - Fix: when there are Not-yet voices, show "2 neighbours say it's not fixed yet" above the buttons, and make "Wait" primary with "Harvest anyway" secondary.

10. **The win line is never visible as a goal.**
    - Screens: `01-timeline` ("Win line written." with no text), `05-seed`, the Garden cards ("Budiriro. The current burst list has dates and is handed to Harare Water.").
    - Why it fails: the sentence reads like a status update ("it is handed"), so congregants think it's already done. The "Budiriro." prefix reads as a typo.
    - Fix: label it everywhere as "Harvest when: Harare Water has the dated burst list," drop the suburb prefix, and show it in the "Win line written" timeline entry.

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

## 3. What already works (don't change)

- **The congregant receipt**, "Your voice was added to [seed] · You and 85 others raised this" (`a-congregant-375/04-receipt`). This is the emotional core and is perfectly worded.
- **The "What needs fixing?" card** with the big Write / Photo / Send and the green My Voice / Garden tab bar. It's obvious and has large tap targets.
- **The pastor home "YOUR NEXT STEP"** with one big action and two quiet links (`c-pastor-first-375/02-home`). It's calm and clear.
- **The plant flow's two questions**, "Name it in your words" / "What does harvest look like?" (`03-next-step`).
- **"Did they deliver?"** with Not yet / Recent voices beneath it (`07-confirm`). The concept is great; only the button priority needs changing.
- **The Wins list on the Garden**, with dated, concrete one-liners ("The burst by the pump station stays dry for seven days after the repair"). It is very credible.
- **"From the Brain"** (`01-timeline`: "4 similar seeds, 2 harvested") and "Worked 1 of 3 times" on alternate steps. This is the brain made visible in one line.
- **The Story page's key handover** ("In March 2025, Steward Tariro handed the church key to Steward Nyasha"). It's the Nostr pitch in one sentence.
- **The edge handling:** double-tap sends once (`f-edges/04-double-tap`, 682→683), and Shona text and long text are both accepted and matched.
- **The visual system:** sage/sand/leaf, generous spacing, and one primary button per screen.

## 4. Best screens for the pitch deck

These are 375 frames unless noted; put them in a phone mockup. Retake 3, 4 and 6 after the Must-fixes.

1. **`a-congregant-375/02-write.png`**: "What needs fixing?" with a real sentence typed in. It shows the ask, and how simple it is.
2. **`a-congregant-375/04-receipt.png`**: "Your voice was added to Budiriro sewer burst · You and 85 others raised this." This is the "I'm not alone" moment.
3. **`c-pastor-first-1440/02-home.png`** (or the 375 version): "Your next step: Plant Monavale wetlands · 66 voices." It's the pastor's single next action and works on the projector.
4. **`c-pastor-first-375/04-listening.png`** (top section): voices grouped by topic with "Ready to plant". This is Listening, not a complaints inbox. Retake it once the counts are added.
5. **`d-pastor-deep-375/01-timeline.png`** (top section, or 1440): the progress path Heard → Planted → First step → Growing → Harvest, plus the dated timeline. It shows momentum over months.
6. **`d-pastor-deep-375/07-confirm.png`**: "Did they deliver?" with "Not yet" neighbour voices. It's accountability, and shows the church isn't taking the council's word for it.
7. **`a-congregant-375/08-garden.png`** (Wins section crop): 15 dated wins since 2024. This is the proof it works.
8. **`e-search-story-1440/02-year.png`**: "The story so far," with wins by year and the church key handed between stewards. That's the community-owned identity slide. Retake it after removing "(demo)".

Avoid using `06-planted` (localhost URL), `02/03/04-worked/partly/didnt` ("It grew." bug), and `f-edges/05-garden` (faded cards) until they're fixed.
