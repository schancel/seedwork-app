# Seedwork: handoff

Written Fri 4 Dec 2026, morning (America/Los_Angeles), so Tyler can keep working in any tool (Cursor, Claude, a human teammate) without the original chat. Everything needed to continue is in this repo. Start here, then follow the links.

> **Pitch is TODAY, Fri 4 Dec 2026, 1:00 PM Pacific. 7 minutes, HARD cutoff.** Judges convene 2:30 PM, winners announced 3:00 PM (public Luma schedule). Organizer emails also said the hackathon concludes at 4:00 PM and "times subject to be adjusted", so confirm the slot in the participant Signal group. Execution plan said "feature freeze Friday 8:00 AM". The app is declared good enough; work from here is rehearsal and the deck.

## 1. What Seedwork is (30 seconds)

A pastor stewards one church. The congregation cultivates it. They pass a seed of care back and forth.

- **Neighbours speak.** Anyone opens the church link (no download, no account), writes one line ("Sewage is in the lane again."), taps Send, and sees "You and 25 others raised this."
- **The community brain** groups every voice into problem nodes (Water, Sewage, Power, Roads, Refuse, Health, Schools, Wetlands). It also offers facts (law, office, budget) and options. **The pastor decides.** AI never makes moral or corruption judgments.
- **Plant a seed.** The pastor (the *Steward*) plants a seed from what neighbours raised and sets one **harvest goal**: the problem actually fixed (the sewer repaired, the road mended). A letter, a meeting or a promise is not a harvest.
- **Grow it.** The seed grows through small **milestones**, each with Easy / Medium / Bigger tasks. A neighbour (a *Cultivator*) taps "I'm in". The Steward marks milestones done.
- **Both sides see progress.** Neighbours and the pastor look at the same garden, so a fake harvest is visible when the sewage still runs.
- **Record.** Events are signed Nostr notes from a church sub-key, so the record belongs to the church and can be handed to the next Steward (it does not live on one man's phone).

**Tagline (Evan Mawarire's line, credit him):** *Converting moral authority into people power.*

### The approved problem statement
> In Zimbabwe, pastors already hold the moral authority people trust more than the state, but they have no practical way to turn a congregation's everyday problems into shared work that actually gets fixed. So the pastor carries it alone, and the people never see that they can.

On the slides: "Pastors already have the trust. They don't have a way to turn it into work the people can finish."

Longer private vision (not for a slide): Seedwork helps a pastor convert existing moral authority into people power. Neighbours raise what is broken, a community brain turns it into a plan, and the congregation grows the work in small steps until the problem is actually fixed, so both sides can see it happening and action becomes the natural next step.

## 2. The event and the team

- **Event:** AI Hack for Freedom IV (Human Rights Foundation, AI Freedom Lab at Bitcoin Park, Presidio Bitcoin), Building 38, 38 Keyes Ave, San Francisco. Thu 3 Dec kickoff; pitches Fri 4 Dec 1:00 PM PT. $25k prize pool paid in BTC. Activist-captain teams. Friendly competition among activists and judges: **no funding ask, no investor genre**. Judging rubric and judge names for IV are NOT public (see `docs/pitch/audience-research.md`; past editions judged problem significance, execution quality, impact). Tyler believes presentation is about half the score (unconfirmed).
- **Team:**
  - **Tyler Stevens**: team lead, product and build direction, presents the product slides.
  - **Evan Mawarire**: Zimbabwean pastor, founder of #ThisFlag (2016), the activist captain. Opens and closes the pitch. He should rework his own lines in his own words. His input form (`docs/research/evan-input-form-BLANK.md`) is still blank. No pilot pastors are named; do not invent any.
  - **Two teammates**, each with a short part (Teammate A: slide 5 neighbours speak; Teammate B: slide 10 why this holds). **Their names are not recorded anywhere I could read.** The transcripts mention first names like "Rob" and "Jay" and "Alex" (speech-to-text, unconfirmed; the architecture doc guesses "Rob" is the non-developer). Ask Tyler. If a teammate isn't ready, Tyler takes the slide.
- Some captains at the event cannot appear in photos or video (organizer email). Ask before posting anyone.

## 3. Key themes (use these words)

1. Pastors are Zimbabwe's trusted moral authority under captured institutions. Afrobarometer R10 Zimbabwe, June 2024: 74% trust religious leaders vs 48% police (NGOs tie religious leaders at 74%, so never say "most trusted").
2. **Pastors don't realize their influence**, and they can't be expected to fix everything alone.
3. **People need to hear they CAN.** Seeing progress makes problems feel solvable and that inspires action.
4. **The community falls naturally into action** through community dynamics plus the pastor's moral authority. (Spoken, not on a slide yet. See section 8.)
5. **A harvest is the problem actually fixed.** Growth is small milestones and easy tasks.
6. **Both sides see progress.**
7. "How do we make more Evans?" is a SPOKEN question only. Never print it: it invites "you want more people arrested." Reframe: more pastors who can finish local work with their people; the tool Evan wished he had.

See `docs/what-clicked.md` for the framings that landed, and `docs/decisions.md` for every change of mind and why.

## 4. Links

| What | Where |
| --- | --- |
| **Deck (Google Slides, 11 slides)** | https://docs.google.com/presentation/d/1zUv8kxitcFGZu5XWu_8qHBSW8ImjQ70exmzaBmdHHGM/edit (Google Drive, "hardbody" account) |
| Pitch Google Doc (script; still the v1 text, needs the v2 update) | Doc id `14brnLjKBLMNzIvaeE6fPoVFFoVAHnIZY3_dlPLzc2_w` -> https://docs.google.com/document/d/14brnLjKBLMNzIvaeE6fPoVFFoVAHnIZY3_dlPLzc2_w/edit |
| Execution plan Google Doc | `1M3gamNHFUq_FgcH4JFdY7Yqw446xvsjzv8eNkAgrZuw` (copy in `docs/research/seedwork-execution-plan.md`) |
| Evan's input form Google Doc (blank) | `17PoGa-PPEXbFioQp15lG2kKL5OKWBymhir8rJEGiyGQ` |
| App repo | https://github.com/tylerkstevens/seedwork-app (PR #1, branch `cursor/seedwork-mvp-e1e6`) |
| Brain repo | https://github.com/tylerkstevens/seedwork-brain (PR #1, branch `cursor/seedwork-brain-initial-a327`) |
| Afrobarometer PDF used on slide 10 | https://www.afrobarometer.org/wp-content/uploads/2024/10/ZIM.R10-Summary-of-results-Afrobarometer-31Oct24-rev-1nov25.pdf |
| Event | https://www.aihackforfreedom.org/ and Friday ceremony https://luma.com/neclm6ta |

## 5. Current state of the app

Next.js 15 (App Router) + Tailwind + Nostr (`nostr-tools`) + `react-force-graph-2d` for the Brain. Mobile-first web app, Android-sized screenshots for the deck. Latest commit on the branch: `be3bf46` "Show one year of Hills and a living brain graph." `npm run test:ux`: **36 passed** at that commit.

### Routes
Pastor ("Steward") side: `/pastor` (home, one next step), `/pastor/voices` (Listening), `/pastor/seeds` (Garden, wins, fallow), `/pastor/seed/[id]` (seed story and timeline), `/pastor/seed/[id]/happened` (Worked / Partly / Didn't + optional note), `/pastor/seed/[id]/rest`, `/pastor/seed/[id]/harvest`, `/pastor/plant`, `/pastor/brain`, `/pastor/search?q=water`, `/pastor/story` (year in review), `/pastor/share`, `/pastor/settings`.
Congregant ("Cultivator") side: `/` (enter a church link), `/c/hills` (voice + identity line), `/c/hills/garden`, `/c/hills/brain`, `/c/hills/seed/[id]`, `/c/hills?returning=1` (since you spoke).
API routes: `/api/chat|choose|church/[id]|classify|draft|gap|goals|reflect|search|seed|tactics|voice`.
Demo church id is **`hills`** (Hills Community Church, a made-up church in a Harare high-density suburb). On `/pastor` sign in with church code `hills` and the `DEMO_STEWARD_PASSPHRASE` secret.

### Demo data (all SIMULATED)
- `demo/history/export.json` is a vendored copy of the seedwork-brain bundle (schema v2, 40 seeds, 660 voices from 8 Jan 2024 to 3 Dec 2026). The app **filters it to one year: 1 Dec 2025 to 3 Dec 2026** (`WINDOW_START` in `lib/import-history.ts`).
- **One-year numbers (what the deck uses):** 16 seeds (7 active, 3 harvested, 3 partial, 2 failed, 1 abandoned); 231 voices; 105 hands; 74 milestones the steward marked done; 3 wins; strip "Neighbours did 140 tasks . Steward did 74".
- Every voice text starts with "SAMPLE SIMULATED". Say "simulated" out loud when showing the year slide. Laws, offices and cases in `brain/` are real and sourced; the user history is fiction.
- The Brain graph has 8 hubs: Water, Sewage, Power, Roads, Refuse, Health, Schools, Wetlands.

### The AI layer
`lib/llm.ts` calls an OpenAI-compatible endpoint (Tokens for Friends gateway, default model `glm-5.3`) only if `TFF_API_KEY` is set (server side only). **With no key the app uses its saved guide** (`lib/fallback.ts`, `lib/guidance.ts`), so the demo never depends on a live model. **Never commit or log the key.** `.dev.vars.example` documents the variables; the real key lives only in Tyler's environment.

### How to run
```bash
npm install
npm run dev          # predev pulls brain markdown (see below)
# open http://localhost:3000/pastor  -> sign in (hills + DEMO_STEWARD_PASSPHRASE)
npx opennextjs-cloudflare build && npx opennextjs-cloudflare preview --port 4173 --ip 127.0.0.1   # Worker preview, used by tests and recordings (export SEEDWORK_DEMO_PASSPHRASE)
npm run test:ux      # Playwright, 36 tests; needs the build; unset TFF_API_KEY is enforced
```
`scripts/pull-brain.mjs --bundle-only` runs before dev/build and only bundles the committed `/brain`. `npm run brain:pull` (no flag) clones `github.com/tylerkstevens/seedwork-brain`, copies `playbook/ tactics/ issues/ civics/ prompts/ lessons/` into `/brain`, and falls back to the shipped `/brain-seed` if the repo is empty or unreachable. (Note: until the brain PR merges, `main` of the brain repo is just a README, so the build uses `brain-seed`.) It does not run on a request. If the refresh itself throws, the build continues with whatever `/brain` is already there.

### Deploy on Cloudflare Workers

The app runs on Cloudflare Workers through `@opennextjs/cloudflare`. `wrangler.jsonc` names the bindings: `DB` (D1 `seedwork`), `PHOTOS` (R2 `seedwork-media`) and `IMAGES`, in the Chancellor.dev Cloudflare account. D1 and R2 are located in Western Europe, the closest region to Harare.

```bash
npx wrangler d1 create seedwork            # paste the id into wrangler.jsonc
npx wrangler d1 migrations apply seedwork --remote
npx wrangler secret put SESSION_SECRET     # also KEY_ENC_SECRET, DEMO_STEWARD_PASSPHRASE
npm run deploy
```

| Variable | Required | What it does |
| --- | --- | --- |
| `SESSION_SECRET` | yes | Signs the steward session cookie. |
| `KEY_ENC_SECRET` | yes | Encrypts each church's Nostr key in D1. Changing it makes stored keys unreadable. |
| `DEMO_STEWARD_PASSPHRASE` | yes | Passphrase for the `hills` steward, set when the demo row is seeded. |
| `TFF_API_KEY` | no | Tokens for Friends key. Server only. |
| `LLM_MODEL` | no | Model id. Default `glm-5.3`. Used only when the key is set. |
| `LLM_BASE_URL` | no | OpenAI-compatible base URL. Default `https://gateway.trytokenfactory.dev/v1`. |

State: each church is one D1 row (`migrations/0001_init.sql`), the Church JSON in `doc`, written with compare-and-swap on `version` (`lib/store.ts`). Brain markdown is bundled at build time into `lib/generated/brain.json` by `scripts/pull-brain.mjs`; `demo/history/export.json` is imported statically. Nothing reads the filesystem at runtime. Nostr publishing is off by default and runs after the response via `waitUntil`.

Steward-only: every `/api/seed` op except `join` and `task`, the church reset, and the model routes. `GET /api/church/[id]` returns the full church only to that church's steward; everyone else (and the `/c` pages, via `?view=neighbour`) gets the allow-listed neighbour view in `lib/neighbour.ts`: counts per topic, seeds, milestones and signup counts, day-level dates. No voice text, photos, places or times, no nicknames or numbers, no steward notes, lessons, handover or pastor name. `/api/search` returns voices and seeds only to the steward; anyone else gets the bundled brain markdown, without the lessons mentors shared.

### Screenshots and deck assets (regeneration)
- `ux-screens/` has 375 and 1440 full-page screenshots for every journey (A-Q); `ux-screens/android/` has the 412x915 @2.625 Pixel-style shots used in the deck (`congregant-home.png`, `listening.png`, `seed-story.png`, `plant-goal.png`, `what-happened.png`, `harvest-check.png`, `im-in.png`, `neighbours-strip.png`, `brain.png`, etc.). Regenerate against the Worker preview (see `playwright.config.ts`; needs `SEEDWORK_DEMO_PASSPHRASE`) with `npx playwright test ux/deck.spec.ts` (writes `ux-screens/android/`).
- `deck-assets/clips/*.gif|mp4` and `deck-assets/stills/*.png` are REAL screen recordings of the app (voice, brain-desktop, brain-phone, plant, jump-in, grow, harvest, garden). Regenerate with `node scripts/record-deck.mjs` against the running production server (`DECK_BASE=http://127.0.0.1:4173`). Requires Playwright's Chromium and ffmpeg.
- Deck build notes (how each slide's media was prepared, photo credits, known defects) are in `docs/deck/`.

### Known issues and risks
- Nostr relays (`relay.damus.io`, `nos.lol`, `relay.primal.net`) are best-effort; the screen reads the server cache first, so slow relays never block the demo.
- Cultivator voices are never published to relays. Steward seed actions are signed on the server with a church key (`lib/nostr.ts`, encrypted in D1, publishing off by default). A later version should use a steward-approved delegation instead of a server-held secret. Public relays plus "anonymous" does not equal safe; do not claim unbreakable anonymity (see red-team Q&A).
- App headers read "Since 2025" next to the one-year figures. On the slide 8 jump-in screen the small "Neighbours did 4 tasks . Steward did 2" is one seed's count, not the 140/74 total.
- Slide 5 photo has a small seated child in the crowd (not in focus); consider swapping. Slide 11 photo is a rural community gathering in Buhera, not a church service. Slide 1 notes still carry a stale "TODO swap in trust stat" (the stat is on slide 10).

## 6. The deck (11 slides, Harvest Light, Google Slides)

1 Trust ("In Zimbabwe, people trust their pastor.") . 2 #ThisFlag (Harare 2016) . 3 The problem (4 of 32 ambulances, 219M litres of sewage, up to 18 hrs power cuts) . 4 Meet Seedwork (tagline, Android phone) . 5 Neighbours speak ("Anyone can speak. The pastor listens.") . 6 The community brain (Obsidian-style mesh in Seedwork's colours) . 7 Plant a seed ("The harvest is the problem actually fixed.") . 8 Everyone grows it ("The pastor guides. The neighbours do the work." 140 vs 74) . 9 One year at Hills (SIMULATED) . 10 Why this holds (74% vs 48%, no ask) . 11 Evan's close (photo, quiet Seedwork mark, no slogan).

Full per-slide text, speaker notes, sources and photo credits: `docs/pitch/deck-outline-and-speaker-notes.md`. Strategy, audience research, red-team Q&A and the spoken script: `docs/pitch/`. Rules for the deck (from Tyler): amazing and visual, not wordy; real Zimbabwe photos conveying trust; Android frames only; **real screenshots and screen-recording GIFs only, nothing AI-generated**; no funding ask; closer is not cheesy or cliche; GIFs loop in present mode.

## 7. What's left, in priority order

1. **Rehearse** with Evan and both teammates. Hard stop 7:00. Cut order if long: fold slide 6 into 7, drop year-in-review numbers on slide 9 (keep "simulated" and the Nostr sentence), shrink slide 3, shorten Evan's open. Never cut: the problem sentence, "this is simulated", the harvest definition, Evan's close, the 74/48 source.
2. **Get teammate names**, decide who speaks slides 5 and 10, and update the speaker lines.
3. **Evan reworks his own open and close** in his own mouth (the drafts are recommendations, not his words). Confirm cleaned quotes attributed to him.
4. **Update the pitch Google Doc** (`14brnLjKBLMNzIvaeE6fPoVFFoVAHnIZY3_dlPLzc2_w`) from v1 to the v2 script in `docs/pitch/script.md` (the doc is still the 12-slide v1).
5. **Optional: add the "falling into action" line** to slide 8 (see section 8).
6. **Real deploy plus an audience QR (last, optional, small footer only).** See **Deploy on Cloudflare Workers**. `TFF_API_KEY` is optional. No live audience demo and the QR is not the close.
7. Confirm the pitch slot time and who holds the clock (Signal group).

## 8. "Falling into action": the one theme with no on-screen line

Slide 8's numbers show it but nothing says it. Suggested on-screen line under 140/74: *"Nobody is told to act. People join because their neighbours did, and their pastor asked."* Or say it out loud over slide 5 or 6.

## 9. Ground rules Tyler set (keep following them)

- Short answers. Make the technical decisions. Crunch mode.
- "Stop trying to access my local computer. You have everything you need for context in the .md files I shared." Work from the shared files only.
- "No, don't assume internet can go down and stuff like that. Distraction." Do not design around outages in the pitch or the build.
- Never commit or print the Tokens for Friends key.
- No funding ask. No live audience demo. Deploy and QR come last.
- Push back on yourself on the presentation; check progress against the recurring themes and the problem statement.

## 10. Repo map

```
HANDOFF.md              this file
README.md               setup, simulated history, screenshot list, demo script, UX journeys
app/ components/ lib/   the Next.js app (see lib/domain.ts for the model, lib/import-history.ts for the demo window)
brain/                  playbook, tactics, issues, civics, prompts, lessons (vendored; see brain-seed/ fallback)
demo/history/           vendored simulated history (schema v2) + SCHEMA.md
ux/                     Playwright specs (journeys.spec.ts, deck.spec.ts)
ux-screens/             screenshots at 375 / 1440 and android/ (deck)
deck-assets/            real screen-recording GIFs/MP4s and stills used in the deck
scripts/                pull-brain.mjs, record-deck.mjs
docs/decisions.md       dated decision log incl. changes of mind
docs/what-clicked.md    what landed with Tyler and Evan
docs/pitch/             strategy, audience research, red-team Q&A, deck outline + speaker notes, scripts
docs/research/          interview/team-meeting transcripts, specs, research notes, UX review
docs/deck/              deck build notes
```

## 11. If you only have 10 minutes

Open the deck, read slide notes in `docs/pitch/deck-outline-and-speaker-notes.md`, rehearse the 7:00 run, and fix the three remaining slide-level nits in section 5. Do not touch the app unless something is visibly broken on the demo path.

## 12. Gaps in the record (be honest about these)

- Tyler attached **seven** team recordings. Only **3** were readable and are copied in `docs/research/transcripts/` (Pastors Mobilizing Congregations for Freedom; Empowering Pastors for Civic Action; Organizer Dashboard and Community Feedback Flow). **Four were never readable** on the box (`docs/research/brainstorm-synthesis.md` lists the missing hash prefixes; it was written when six were missing, two turned up later). If those four decided something different, reconcile.
- The HRF kickoff briefing (rules and judging criteria) was not found.
- The earlier chat with Tyler is not stored as a transcript in this repo. `docs/decisions.md` and `docs/what-clicked.md` were rebuilt from the saved pitch docs, deck notes and the chat summary. Where a date is approximate it says so.
- Lines Tyler listed that I could not find in the transcripts: "what's next?", "distill the issue", the flywheel, the "taste of power". They come from a separate Evan monologue that was briefed into the brain repo: `playbook/principles-momentum.md` in seedwork-brain (his pain at constantly asking "what is next" and freezing; the remedy is one short offer, not a plan). The only sentence quoted from it is: "The story of your people will be told one day, whether you agree or not, whether you're there or not." Do not attribute any other line to him.
