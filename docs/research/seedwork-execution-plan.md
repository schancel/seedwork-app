# Seedwork Execution Plan

*HRF Hackathon · Thursday 3 Dec – Friday 4 Dec 2026 · all times Denver local · deadline noon Friday*

**Seedwork: converting moral authority into people power.**

One pastor. One congregation. One problem (hospital medicine shortages). Steps 1–6, working end to end. Community care, never anti-government. No Step 7. No cross-church linking.

---

## 1. Goal and definition of done

**Goal.** A live proof of concept a judge can use on a phone: a pastor leads one congregation from anonymous posts to a campaign and a recorded lesson.

**Done means all of this is on the deployed Vercel site, with seed data already loaded:**

- Pastor taps **Start my church**, enters church name + display name, gets a quiet Nostr key and a simple recovery backup (no jargon on screen).
- Congregants open a **link or QR**. No download. No account. They can post a photo or complaint anonymously (throwaway browser key → 2–3 public relays). Personal testimony can be encrypted to the pastor.
- The **brain** sorts posts into problem nodes. Pastor sees a **ranked list**. The **node map** is the demo wow: a messy photo snaps onto the hospital-medicine node.
- **Speak the Gap** puts the strongest testimonies beside what the law and budget actually say. AI gives facts only. Pastor owns the moral voice and can edit the wording. Tone stays calm.
- **Build the Campaign** shows a menu of respectful options, each with trade-offs and an Evan example. Pastor picks one, then chats to refine it. The app never prescribes “do x, then y, then z.”
- **Act Together:** a public progress page (link, no login) with milestones, evidence count, and pastor updates; anonymous or nickname action signups; a **Share to WhatsApp** button (not a WhatsApp Business integration).
- **Record the Change:** worked / partly / didn’t + a short note, then 1–2 brain follow-ups. The lesson shows up on that tactic in Step 4 (“worked 3 of 4 times”).
- Seed data: **20–30 believable posts** for one congregation, mostly hospital medicines, plus a couple of other issues so the ranking is real.
- Evan has reviewed on-screen wording. Pitch is rehearsed. If he landed pilot pastors, their first names and a quote are in the close.

---

## 2. Two-minute demo script

*Build only what appears here. Speak in this order.*

| Time | Beat | On screen |
| --- | --- | --- |
| 0:00–0:20 | **Open with Evan.** Pastors text him all day. He cannot scale himself. Seedwork lets a trusted pastor convert moral authority into people power — for one church, starting today. | Title + tagline. Maybe Evan’s photo / one line. |
| 0:20–0:35 | Pastor starts the church. Show the congregation link and QR. | “Start my church” → church name. Recovery backup offered once, simply. |
| 0:35–0:50 | A congregant (or a judge) opens the link. No account. Posts a **photo of an empty pharmacy shelf** and a short complaint. | Mobile post form. Anonymous by default. |
| 0:50–1:10 | **Wow moment.** The brain files the post under hospital medicines. The ranked list updates. The **node map** shows the new post snap onto that node, already linked to the seeded testimonies. | Ranked list + node map. Hospital medicines clearly #1. |
| 1:10–1:25 | **Speak the Gap.** Strongest testimonies (“this is exactly how I’ve felt but couldn’t say it”) beside the facts: Constitution s.76 (basic health care, chronic illness, emergency treatment); 2026 health budget **10.5%** of the national budget (UNICEF), not the **15%** Abuja pledge; drugs line cut **33%**; NatPharm needed **US$47m**, had **US$6m** in donor commitments; Sept 2026 Bulawayo warehouse out of paracetamol, metronidazole IV gone **more than six months**; ministry said essential-medicine availability around **50%** in Oct 2026. Pastor reviews and owns the message. | Split view: testimony \| facts. Pastor edit box. Calm wording. |
| 1:25–1:40 | **Build the Campaign.** Menu: invite an official to church; public debate / Q&A; working group to the mayor; present an evidence brief. Each has trade-offs and an Evan example. Pastor picks “invite official to church,” then chats: “Our councillor is new and cautious. How do we invite him?” | Menu, then short chat refine. Pastor stays in charge. |
| 1:40–1:50 | **Act Together.** Progress page: milestones, evidence count, a pastor update. Someone signs up (nickname or blank) to attend. Pastor taps **Share to WhatsApp**. | Public progress page. Signup. Share button. |
| 1:50–2:00 | **Record the Change.** Pastor taps “worked,” adds a note. Brain asks one follow-up. The tactic now reads **“worked 3 of 4 times.”** Close: one church, one problem, finished. Then how it scales — and any pilot pastors who will try it. | Check-in → lesson on the menu. Tagline on the last frame. |

**Facts rule for the brief:** quote the law, the offices (MoHCC, NatPharm, Treasury), and the numbers with sources. If two figures disagree (UNICEF’s ZiG30.4bn vs the health secretary’s ZWG28.94bn for the 2026 allocation), show both. The pastor, not the model, says what it means.

---

## 3. Timeline (now → noon Friday)

*About 21 hours. Sleep is in the plan on purpose.*

| When | What | Checkpoint |
| --- | --- | --- |
| **Thu 3:00–3:30 PM** | Kickoff. Tyler shares this doc + Evan’s form, creates the two GitHub repos, puts the private-compute API key in Vercel (server-side only). Evan starts the form. Team agrees the script is the scope. | Repos exist. Key is in Vercel, not in the browser. Evan has the form. |
| **Thu 3:30–6:30 PM** | Sprint 1. Dev A: app scaffold, Start my church, recovery backup, anonymous post + photo, publish to 2–3 relays. Dev B: brain repo starter markdown + Vercel function that classifies a post into a node. Non-dev: seed-post draft + pitch outline + first pass of on-screen copy. Evan: form, safety words, reach out to pilot pastors. |  |
| **Thu 6:30 PM** | **Checkpoint 1.** | A post can go in and show up. If relays flake, flip on the local fallback now. |
| **Thu 6:30–7:15 PM** | Food. No feature debate. Parking lot only. |  |
| **Thu 7:15–11:00 PM** | Sprint 2. Ranked list, node map, Speak the Gap, campaign menu + refine chat, progress page, signups, Share to WhatsApp, outcome check-in + lesson. Non-dev loads seed data and sends copy to Evan. |  |
| **Thu 11:00 PM** | **Checkpoint 2.** | Walk the script once on a phone. Cut anything that isn’t in the script. Confirm LLM fallback (cached responses) is wired. |
| **Thu 11:00 PM–1:00 AM** | Only holes in the script, seed data into the app, Evan wording fixes, pitch slides. Then **stop coding.** |  |
| **Thu 1:00–7:00 AM** | **Sleep.** One person may keep a light watch on the deploy, not new features. |  |
| **Fri 7:00–8:00 AM** | Bug bash. Wire any last seed data. Frozen copy from Evan. |  |
| **Fri 8:00 AM** | **Feature freeze.** After this, only crash/demo-blocking fixes. | If a beat still fails, use the fallback (cached nodes, cached brief, local posts). Do not start a new feature. |
| **Fri 8:00–9:30 AM** | Polish, mobile layout, typo pass, deploy check. |  |
| **Fri 9:30–10:30 AM** | **Rehearse** the 2-minute demo + pitch, twice, on a phone, with a teammate clicking. | Someone not presenting times it. |
| **Fri 10:30–11:30 AM** | Final crash fixes only. Confirm the deploy URL. |  |
| **Fri 11:30 AM–12:00 PM** | Buffer. Breathe. Present. |  |

---

## 4. Repos and who owns what

Two repos on **tylerkstevens** (Tyler creates them at kickoff):

- **seedwork-brain** — markdown knowledge wiki the LLM reads and updates: Evan’s playbook, engagement options and trade-offs, Zimbabwe law/budget facts, campaign lessons. No app UI here.
- **seedwork-app** — Next.js mobile web app, Vercel free tier. Pulls from the brain. Pastor identity, posts, ranked list, node map, campaign, progress page, check-in. Server-side function calls the private-compute LLM (API key never in the browser).

Public relays for the demo: `relay.damus.io`, `nos.lol` (add a third if easy). Photos: nostr.build or Blossom.

---

## 5. Task list

### Tyler — team lead, integration, repos

- [ ] Create **seedwork-brain** and **seedwork-app** on tylerkstevens and add the team
- [ ] Put the private-compute API key in Vercel env (server-side function only)
- [ ] Share this plan and Evan’s form with the team (you share; these docs are unshared for now)
- [ ] Protect the script: if a new idea is not in Section 2, it goes to the parking lot
- [ ] Integrate app ↔ brain, deploy early and often, own the 6:30 PM / 11:00 PM / 8:00 AM checkpoints
- [ ] Confirm local-post and cached-LLM fallbacks are actually wired before freeze
- [ ] Run or sit in the Friday rehearsal; keep the team on the clock, including sleep

### Evan — activist, voice, safety, pilots

*You are not expected to write code. Fill in the input form first; we will use your words on screen and in the pitch.*

- [ ] Fill in **Seedwork – Evan’s Input Form** (aim for Thursday evening; earlier is better)
- [ ] List words and phrases to avoid, and safer wording, so nothing reads anti-government
- [ ] Review every line of on-screen copy before freeze (Non-dev will send a draft tonight)
- [ ] Write or approve the pastor story used in the demo (real or composite; no real medical details)
- [ ] Reach out to **2–3 pastors** who already text you and ask them to pilot Seedwork. Ideal: name, church, location, a short quote, and their consent to be mentioned
- [ ] Give us one quote for the pitch (we already have “converting moral authority into people power”)
- [ ] Flag anything the app must never do
- [ ] If you can, be at the Friday 9:30 AM rehearsal or leave notes for the closer

### Dev A — front end and Nostr (seedwork-app)

- [ ] Next.js app on Vercel: mobile-first web, no install
- [ ] Start my church: display name + church name; generate Nostr key in the browser; simple backup (12-word phrase or a file). Never say “Nostr” or “private key” in the UI
- [ ] Congregation link + QR, no login
- [ ] Anonymous post: photo + text, throwaway browser key, publish to 2–3 relays; optional encrypt-to-pastor for personal testimony
- [ ] **Local fallback** if relays are down (save and display posts in the app so the demo still runs)
- [ ] Ranked problem list and **node map** (wow moment)
- [ ] Speak the Gap screen (testimonies \| facts, pastor can edit)
- [ ] Campaign menu + refine chat UI
- [ ] Progress page, action signups (nickname or blank), Share to WhatsApp
- [ ] Outcome check-in UI, and show the saved lesson back on the tactic
- [ ] Load seed data so the demo is alive even before a live post

### Dev B — brain and LLM (seedwork-brain + app function)

- [ ] Scaffold **seedwork-brain** as markdown the model can read (and later update)
- [ ] Playbook notes from Evan’s form (until then, use the research brief; **Evan’s answers overwrite it** if they conflict)
- [ ] Engagement-option pages: the four menu items, trade-offs, Evan examples, space for lessons
- [ ] Zimbabwe facts brief for the demo: s.76 and s.29, Public Health Act (essential services, MoHCC), NatPharm’s role, Treasury/releases, Abuja 15%, 2026 figures (10.5%, drugs −33%, US$47m / US$6m, Bulawayo stockouts, ~50% availability), both budget figures if they differ, all with sources
- [ ] Vercel function: classify a post into a node, return ranked issues + links for the map
- [ ] Speak-the-Gap facts pack (facts only — no moral verdict, no “corruption” label)
- [ ] Campaign chat: help the pastor adapt the option they already picked; do not invent a forced sequence
- [ ] Decision-tree follow-ups when an action partly works or fails; pastor picks the branch
- [ ] Check-in follow-up questions; write the lesson back to the brain markdown
- [ ] **Cached responses** for the exact demo path (classify empty-pharmacy photo, gap brief, invite-official chat, check-in follow-ups) so a live LLM outage does not kill the demo

### Non-dev — pitch, seed data, content

- [ ] Draft 20–30 seed posts and testimonies for one congregation (mostly hospital medicines: empty shelves, paracetamol, insulin, maternity, chronic illness; plus 2–3 other everyday issues so the list has competition). Label composites as sample stories, not real names
- [ ] A few photos or realistic placeholders (empty shelf, queue, prescription) that we have the right to use
- [ ] On-screen copy in plain, calm, church-safe language; send to Evan for review Thursday night
- [ ] Pitch outline → short slide flow (Evan first, demo, evidence/outcome, tagline, pilots if we have them)
- [ ] Help time the rehearsal; click through on a second phone if needed
- [ ] Keep a running parking-lot list so new ideas do not land in the build

---

## 6. Scope rules and v2 parking lot

**The rule.** If it is not in the two-minute script, it does not get built today. Write it here and move on. No debate during a sprint. Tyler may promote an item only if the demo is otherwise blocked.

**Hard no for this hackathon**

- Step 7 or any cross-church campaign linking
- Native app, app stores, or anything that requires a download
- Required accounts or phone numbers for congregants (WhatsApp number is opt-in only, and not shown on the progress page)
- WhatsApp Business API (Share to WhatsApp is enough)
- Our own relays or servers beyond Vercel
- Anti-government framing, protest choreography, or AI that names villains or preaches morality
- A prescribed escalation ladder the pastor must follow (“do x, then y, then z”). Escalation means more people, not confrontation
- Perfect encryption, perfect censorship-resistance, or a polished design system

**v2 parking lot** (capture, don’t build)

- Full Nostr storage for all posts (demo uses public relays + local fallback)
- Real WhatsApp update sending
- Multi-congregation / national brain
- Pol.is-style consensus voting
- SMS for feature phones
- Verification workflow for testimonies
- Official “Start my church” on a second device beyond the backup phrase/file
- Anything else someone spitballs after kickoff: add it below

_Add new parking-lot items here:_

- 

---

## 7. Risks and fallbacks

| Risk | Fallback |
| --- | --- |
| Public relay is down or drops posts | Publish to 2–3 relays at once. If all fail, **local in-app store** so the live post and seed data still appear. Say in Q&A that relays are the intended path. |
| Live LLM / private-compute key fails | **Cached responses** for every demo beat (classify, gap brief, refine chat, follow-ups). Preload the hospital node and the facts pack from markdown. The walkthrough must finish without a live model call. |
| Photo upload (nostr.build / Blossom) fails | Use a pre-uploaded image URL in seed data, or a photo already in the repo. |
| Nostr key loss during demo | Use a prepared demo pastor account with the backup already saved. |
| Wording feels political or sharp | Evan’s avoid-list is law. If he has not replied, use the safest draft: community care, empty shelves, what the law promises. Never “regime,” “corrupt,” “uprising,” or a call to shut the country down. |
| Seed data looks thin | Non-dev’s 20–30 posts land before 11:00 PM Thursday. If the live post fails, walk the script on seed data and say so. |
| Scope creep / new features mid-build | Parking lot. Feature freeze **Friday 8:00 AM**. |
| Team is exhausted Friday morning | Sleep **1:00–7:00 AM**. A tired demo is worse than a missing flourish. |
| Pilot pastors do not reply in time | Pitch still works with Evan’s story and “we are reaching the pastors who already text him.” Do not invent names or quotes. |

---

## 8. Pitch outline

1. **Evan.** A Zimbabwean pastor. Pastors text him all day with real hurts in their congregations. He cannot be in all those rooms. That is the problem.
2. **The bet.** Trusted pastors already have moral authority. Seedwork turns that into people power — patiently, locally, as community care.
3. **The demo.** One church, hospital medicines, steps 1–6. Let the node map and the testimony-beside-the-law screen do the work. Do not narrate features; walk the story.
4. **The evidence and the outcome.** The congregation’s posts plus the public facts. A respectful first action. A lesson the next pastor can see (“worked 3 of 4 times”).
5. **Why this can work.** Churches already have standing in Zimbabwe. WhatsApp is how people already share. No download, no account for the flock. The pastor keeps the voice; the machine keeps the facts.
6. **Close.** Tagline: *converting moral authority into people power.* If Evan has 2–3 pastors willing to pilot, name them (with consent) and read one quote. Then one line on how a finished local loop can later grow — without claiming we built that today.

**Judge reminder (Alex):** go narrow and finish it; lean into Evan’s story; real pilot users beat a longer feature list.
