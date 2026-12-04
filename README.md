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

Use a laptop, full screen, on `/pastor`.

1. **Try the demo.** The home card is one next step: invite helpers to Thursday’s meeting. Point at **See voices**.
2. **Voices.** Topics are grouped, with counts. Clean water is the loudest. Tap **Plant a seed**.
3. **Plant.** Tap **Help me choose**, name the seed, choose **Gather helpers**, then **Plant**. Share the drafted WhatsApp line or open the seed.
4. **Seed.** The seedling shows the stage. Open **Toolbox** for the law, who is responsible, and the sourced numbers. Pick the suggested step or one of the two alternatives, edit the sentence if you want, and use it.
5. **What happened?** Choose Worked, Partly, or Didn’t, add a note, answer the one question, and save. The plant grows a stage. Only this check-in grows it.
6. **Your next step** returns you to the home card.

Congregation, on a phone: open `/c/hills`. **What needs fixing?** Write or add a photo, then Send. A matching voice joins the seed. **Garden** shows seedlings, including one past win.

**Settings** holds the church key, the handover line, and **Reset demo**.

## Notes

Cultivators never create an account. Their posts are counter-signed on the server with a church sub-key. A later version should use a steward-approved delegation instead of a server-held secret. Relays (`relay.damus.io`, `nos.lol`, `relay.primal.net`) are the record; the server cache is what the demo reads so a slow relay never blocks the room.
