# Seedwork

> **Handing off or picking this up cold? Read [HANDOFF.md](./HANDOFF.md) first.** It has the problem statement, the team, the pitch logistics (Fri 4 Dec 2026, 1:00 PM PT, 7-minute hard cutoff), the app state, what's left, and links to the deck, the pitch doc and the brain repo. Decisions and changes of mind: `docs/decisions.md`. What landed: `docs/what-clicked.md`.

A pastor stewards one church. The congregation cultivates it. They pass a seed of care back and forth. The companion offers facts and options. The pastor decides.

## Setup

```bash
npm install
npm run dev
```

The app runs on Cloudflare Workers with D1 (OpenNext adapter). For the first run:

```bash
cp .dev.vars.example .dev.vars        # set SESSION_SECRET, KEY_ENC_SECRET, DEMO_STEWARD_PASSPHRASE
npx wrangler d1 migrations apply seedwork --local
npm run preview                       # build and serve the Worker locally
```

Open http://localhost:8787/pastor and sign in with church code **hills** and the `DEMO_STEWARD_PASSPHRASE` you set. No API key is required.

`TFF_API_KEY`, `LLM_MODEL` and `LLM_BASE_URL` in `.dev.vars` are optional. `TFF_API_KEY` stays on the server. `LLM_MODEL` defaults to `glm-5.3`. If the key is missing or the call fails, the app uses the saved guide. In production each is a Worker secret (`npx wrangler secret put NAME`).

`npm run build` bundles the committed `/brain` markdown into `lib/generated/brain.json` without fetching anything. `npm run brain:pull` refreshes `/brain` from `github.com/tylerkstevens/seedwork-brain` (or `/brain-seed` if that repo is empty); commit the result deliberately. The three-year Hills history is not fetched. It is the vendored file `demo/history/export.json`.

## Simulated history

`demo/history/export.json` is a copy of the seedwork-brain bundle (`cursor/seedwork-brain-initial-a327`, schema_version 2, see `demo/history/SCHEMA.md`). The app shows one year of that history, December 2025 to 3 December 2026: 16 seeds, 231 voices, 74 milestones the steward marked done, and 140 neighbour tasks. The full file still runs from January 2024. Every voice is marked simulated. The app reads that file only. Real playbook cases are only the markdown under `brain/playbook`. This bundle is not a source of facts.

## Screenshot list

Open these after signing in as the hills steward. The strip reads since 2024.

| Screen | Route |
| --- | --- |
| Pastor home | `/pastor` |
| Listening, with sparklines | `/pastor/voices` |
| Garden, wins, and fallow | `/pastor/seeds` |
| Seed timeline | `/pastor/seed/hcc-2026-35-sewage` |
| Search | `/pastor/search?q=water` |
| Year in review | `/pastor/story` |
| Congregant voice | `/c/hills` |
| Congregant garden | `/c/hills/garden` |
| Living garden home | `/c/hills` |
| Weekly rhythm | `/pastor` |
| Seed story | `/pastor/seed/hcc-2026-35-sewage` |
| Since you spoke | `/c/hills?returning=1` |
| Plant ceremony | `/pastor/plant` after Plant |
| Harvest ceremony | `/pastor/seed/hcc-2026-35-sewage/harvest` |

## Two-minute demo

1. **Home.** One card: plant Monavale wetlands, which is ready. **Take this step.**
2. **Plant.** Name it, write the win in one line, choose **Gather helpers**, then **Plant**. **Open the seed.**
3. **Path.** Heard, Planted, First step, Growing, Harvest. The timeline is the months already on the seed. **From the brain** cites the law line and similar seeds.
4. **What happened?** Worked, a note, one question, **Save.** The seedling grows. **Rest this seed.**
5. **Fallow.** Pick 2 weeks. The garden says Resting until that date. **Wake it** brings the seed back.
6. **Harvest.** On Budiriro sewer burst, **Harvest**, confirm they delivered, and it moves to Wins.
7. **Replant.** On that win, **They backed out? Replant.** History stays.
8. **Phone, 375px.** Open `/c/hills`. Write a line about sewage, put **Budiriro** in Where, and Send. The receipt names the seed and how many others raised it. (A voice joins a seed only when the problem is clear and the seed's suburb is named; anything else is "heard": the pastor has it, no seed is claimed.) Open the seed: **Lend a hand** (a nickname the pastor sees) or **Follow on this phone** (nothing is sent).

## UX journeys

`npm run test:ux` runs these against the built app with no `TFF_API_KEY`. Each step is a full-page screenshot at 375 and at 1440 under `ux-screens/`.

A. First-time congregant. Land on `/c/hills`, write, add a photo with Where (Budiriro) and When, send, read the receipt, open the seed, choose Lend a hand, then the garden and the wins.
B. Unmatched voice. A Monavale line is heard and not planted, then the same photo and line are sent again.
C. First-time pastor. Sign in, read the home card, open the next step, Listening, plant the ready topic with a win line, then the share screen.
D. Pastor deep in a seed. Open the Budiriro sewer timeline, record Worked, Partly, and Didn't, rest it, wake it, harvest, see Wins, and replant.
E. Search and the year in review. Search `water`, then the story of the handover.
F. Edges. Empty send stays disabled, a 2000-character voice, Shona with an emoji, a double-tapped Send, back, refresh, a fallow date that has already passed, and a missing seed.

## Events

Publishing to Nostr is off by default. The steward turns it on in Settings. When on, the steward's own seed actions are Nostr kind-1 events from the church key, tagged `t=seedwork`, `t=<church id>`, and `t=` one of `plant`, `step`, `fallow`, `wake`, `harvest`, `replant`. Neighbours' voices are never published, not even their text. The screen reads D1. Relays (`relay.damus.io`, `nos.lol`, `relay.primal.net`) are best-effort and never block the demo.

## Notes

Cultivators never create an account. The steward signs in with a church code and passphrase. Each church has its own Nostr key, stored in D1 encrypted with `KEY_ENC_SECRET`. The steward can show it as 24 words or restore it (both ask for the current passphrase again), and hand over by changing the passphrase, which signs out every other device. Sign out (steward or mentor) also ends every session of that steward or mentor, on every device. D1 is the record; relays are best-effort and never block a request.
