# Seedwork

A pastor stewards one church. The congregation cultivates it. They pass a seed of care back and forth. The companion offers facts and options. The pastor decides.

## Setup

```bash
npm install
npm run dev
```

Open http://localhost:3000/pastor and choose **Try the demo**. No API key is required.

Copy `.env.example` to `.env.local` only if you want live model calls. `TFF_API_KEY` stays on the server. `LLM_MODEL` defaults to `glm-5.3`. If the key is missing or the call fails, the app uses the saved guide.

`npm run build` copies the brain. If `github.com/tylerkstevens/seedwork-brain` is empty, `/brain-seed` is used.

## Two-minute demo

Open `/pastor` full screen and choose **Try the demo**.

1. **Home.** One card: plant medicine, which is ready. **Take this step.**
2. **Plant.** The topic is already chosen. Name it, write the win in one line, choose **Gather helpers**, then **Plant**. **Open the seed.**
3. **Path.** Heard, Planted, First step, Growing, Harvest. Open **Toolbox** if you want the sourced numbers. Pick the suggested step and **Use this step.**
4. **What happened?** Worked, a note, one question, **Save.** The seedling grows. **Rest this seed** if you want to show fallow, or go to **Seeds** and open **The Mukuvisi line**.
5. **Fallow.** On a growing seed, **Rest this seed**, pick 2 weeks. The garden greys it: Resting until that date.
6. **Harvest.** On the sewage seed, **Harvest**, confirm they delivered, and it moves to Wins.
7. **Replant.** Open **The corner borehole** and tap **They backed out? Replant.** History stays.
8. **Phone, 375px.** Open `/c/hills`. Write a line about sewage and Send. The receipt names the seed and how many others raised it. Open the seed and tap **I’m in**.

A thin strip on both sides counts voices, hands, steps, and wins. Listening topics show a meter such as “7 of 10 voices”. Only a ready topic gets a prominent Plant button. Reset demo is in Settings.

## Events

Cultivator voices and pastor actions are Nostr kind-1 events from the church sub-key, tagged `t=seedwork`, `t=<church id>`, and `t=` one of `voice`, `plant`, `step`, `fallow`, `wake`, `harvest`, `replant`. The screen reads the server cache first. Relays (`relay.damus.io`, `nos.lol`, `relay.primal.net`) are best-effort and never block the demo.

## Notes

Cultivators never create an account. Their posts are counter-signed on the server with a church sub-key. A later version should use a steward-approved delegation instead of a server-held secret. Relays (`relay.damus.io`, `nos.lol`, `relay.primal.net`) are the record; the server cache is what the demo reads so a slow relay never blocks the room.
