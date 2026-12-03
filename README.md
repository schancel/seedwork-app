# Seedwork

Converting moral authority into people power.

Seedwork helps one trusted pastor lead one congregation from a shared problem to a practical change. It is community care — a clinic cupboard, a dry tap, a school levy, a road — not a campaign against the government.

The companion gives facts and options. The pastor owns the moral judgment and every decision. It will not hand anyone a sequence of “do this, then that.”

Built for a small team that will keep iterating, including a noon demo on Friday 4 December 2026.

## Setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app is mobile-first and works in a phone browser. No download. Congregants do not make accounts.

`npm run build` runs `scripts/pull-brain.mjs` first. That script clones [seedwork-brain](https://github.com/tylerkstevens/seedwork-brain) and copies markdown from `playbook/`, `tactics/`, `issues/`, `civics/`, `prompts/`, and `lessons/` into `/brain`. If the repo is empty or unreachable, the script copies `/brain-seed` instead, so the demo still has a guide.

## Environment

Copy `.env.example` to `.env.local`. Never commit a real key.

| Variable | Purpose |
| --- | --- |
| `TFF_API_KEY` | Server-only key for the OpenAI-compatible API. Leave empty for the cached demo. |
| `LLM_MODEL` | Defaults to `glm-5.3`. |
| `LLM_BASE_URL` | Defaults to `https://gateway.trytokenfactory.dev/v1`. |

The model is called only from route handlers under `app/api/`. If the key is missing or the call fails, those routes return deterministic answers from the brain files. The demo does not depend on the key.

## Two-minute demo

Use **Try the demo**. It loads Hope Chapel, Glen View: Pastor Rutendo Moyo, about 30 voices, mostly about Glen View Clinic having no medicine, plus water, school fees, and the road. Nothing in the demo is published to the public network.

1. **Name the hurt (about 20 seconds).** On the church desk, show the ranked list. The clinic is at the top. Show the share link and QR. Optional: open the listening page and send one anonymous line.
2. **See the links (about 20 seconds).** Open the map. Large marks are problems. Small marks are voices. Tap the clinic.
3. **Speak the gap (about 20 seconds).** Testimonies sit beside what the clinic system is meant to provide. Point at the line that the message is the pastor’s own. The notepad is empty on purpose.
4. **Build the campaign (about 25 seconds).** A short written request is already chosen. Show the trade-offs and “worked 3 of 4 times.” Ask the companion one question. The answer is considerations, not steps.
5. **Act together (about 20 seconds).** Open the public page. Show milestones, the story count, a WhatsApp share, and an anonymous signup.
6. **Record the change (about 15 seconds).** Mark **Partly**, add a note, answer one question, save. Go back to the menu and the memory has updated.

Leave the demo from the banner when you want a real church key.

## Real church

**Start my church** asks for a church name and the pastor’s display name, then creates a key on the phone and a 12-word backup (or a downloaded file). **Bring a church back** restores from those words or the file. The interface never uses protocol jargon.

Congregant notes are signed in the browser and, outside the demo, sent to `wss://relay.damus.io`, `wss://nos.lol`, and `wss://relay.primal.net`, tagged for that church. Photos are uploaded to a Blossom host (`blossom.primal.net`, then `nostr.build`) and the link is attached. A private testimony is encrypted to the pastor. If the network is quiet, the note stays on the phone and the screen says so.

The demo church link can be opened on another phone: the seeded story is in the app. Notes added during a demo stay on the phone that wrote them.

## For the team

- Screens live in `app/`. Shared visuals are in `components/`.
- Phone state is in `lib/store.tsx` (`localStorage`, with an in-memory copy if storage is blocked).
- Brain files are read on the server in `lib/brain.ts` and passed into `lib/llm.ts`.
- Tactics use YAML frontmatter: `id`, `name`, `visibility`, `risk`, `people_needed`, `time_needed`, `good_outcome`, `stage`.
- Add issue or tactic markdown to the brain repo. The next build picks it up. Until that repo has content, edit `brain-seed/`.

Deploy on Vercel as a Next.js app. Set `TFF_API_KEY` in the project environment, not in the repo.
