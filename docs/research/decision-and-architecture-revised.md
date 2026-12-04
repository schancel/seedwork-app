# Decision and MVP Architecture

**Working name:** Shepherd  
**Deadline assumed from the recording:** noon tomorrow, ~24 hours to a demo  
**Written:** Thursday, Dec 3, 2026, afternoon, America/Los_Angeles  
**Revised:** same afternoon, after Tyler’s direction to drop shutdown/seizure design and keep the build tightly scoped

This is a decision, not another option list. The team has been circling. The available brainstorm recording already has a convergence — lock it and build. If one of the six transcripts that were not on the box already locked a different product, reconcile before writing code.

---

## Scope rules

One teammate will keep spitballing. That is useful later and expensive now. Use this block as the table rule until the demo is done.

1. **New ideas go to the v2 parking lot, not into a debate.** Log the idea in one line (who suggested it, what it is). Do not reopen the product question. Do not design it. Park it.
2. **Nothing enters the build unless it improves the noon demo.** The test is: will a judge see this in the 3-minute walkthrough of “hospital has no drugs → brief → invited group → a next action”? If not, it waits.
3. **No new features after breakfast.** Morning is rehearsal, copy, and polish on the path that already works.

### In scope for the MVP

- Pastor signup / login and a campaign workspace
- Type a local issue, generate an editable campaign brief, assign a few next actions
- Invite a trusted group with a link
- Group members join, claim or tick actions, leave a short update
- A seeded “hospital has no drugs” demo campaign and a 3-minute spoken walkthrough
- Copy that keeps the pulpit spiritual and the group small (a nucleus, not the whole church)

### Out of scope (park in v2)

- Internet shutdowns, mesh, sneakernet, offline-first, print/export-to-survive a blackout, passphrase-sealed or “seizure-resistant” storage
- A new messenger, WebRTC / video calling, or “looks like a normal webpage so it cannot be blocked”
- Bitcoin, Lightning, donations, grants, or any money rail
- National scale, public social feed, or onboarding the whole congregation
- Freedom-education chatbot / Limitless Living Q&A as the product (a single optional prompts card is already more than enough)
- Translation, voice input, automatic “who is the official” lookup, native mobile apps, fancy auth, or anything else that does not appear in the noon walkthrough

### v2 parking lot

Log only. Do not discuss until after the demo.

| Idea | Parked because |
| --- | --- |
| Mesh / shutdown-surviving comms | Distraction from the issue-to-action demo; not the weekend product |
| WebRTC chat that looks like a normal site | A messenger is a different product |
| Bitcoin circular economy or campaign donations | Out of scope; not on the demo path |
| Limitless Living freedom Q&A | Education is not the win; action is |
| Inter-church grants / organizer salary | Real issue, not a 24-hour feature |
| Translation, voice, official-directory lookup, Nostr publish, export/PDF | Nice later; will not change the noon story |

Add rows as ideas come up. Then get back to the build.

---

## 1. Problem statement (the pick)

**Pastors who will not turn the pulpit into a political platform have no simple way to take a small trusted group from their congregation and turn a concrete local failure — the hospital has no drugs, though people pay tax — into an organized nonviolent campaign: a named issue, who to talk to, and a next action.**

### User and win

**Primary user:** the pastor, designed around Evan Mawarire’s organizing pattern, not a generic activist. He has moral authority in a largely Christian community and can convene people a secular app cannot. Action lives in a separate program, with a nucleus of deacons, volunteers, or members he or she chooses — not automatically the whole church, and not from the pulpit. Winning is ordinary people forming a campaign around a real local issue, not removing a president.

**Secondary users:** the nucleus members, who can refine the issue, claim a next step, and post a short update.

**Not the day-one user:** the entire nation, the general public, merchants, or “everyone who wants freedom education.”

---

## 2. Runner-up options, and why they are rejected

### Runner-up A — A new pastor–congregation comms app (WebRTC, mesh, or a private platform)

**Why it was attractive:** messaging mid-campaign is a real pain, and a teammate started pitching web calling at the end of the recording.

**Why we are not building it this weekend:** Evan’s stated win is campaigns on a named local issue, not a new place to talk. A half-finished messenger is a different product, easy to demo badly, and will eat the day. Park it.

### Runner-up B — National Bitcoin circular economy, with pastors as the on-ramp

**Why it was attractive:** a teammate offered a sweeping nonviolent-leverage theory; Bitcoin came up around church funding.

**Why we are not building it this weekend:** the proposer already said it would not work because of scaling; rollout and “this feels underground” were the pushback in the room; it is not a 24-hour MVP. A live issue-to-action walkthrough in Evan’s own example will beat a toy payments demo. Park it.

### Not even a runner-up

A **Limitless Living / “what is freedom?” Q&A** as the product. Evan liked the education point and wanted to come back to it, but he defined the win as action. At most, one static “conversation prompts” card. Do not reopen this.

---

## 3. MVP architecture

### What Shepherd is, in one demo sentence

A pastor signs into a simple web app, names a local issue in plain language (“our hospital has no drugs, and we pay tax”), and in under a minute has an editable **campaign brief** to use with a small invited group: a one-sentence issue, who is affected, who has authority, three nonviolent next actions, and a shared checklist the group can run.

### User flow

1. **Pastor signs up or logs in** (email and password, or magic link — whatever the stack makes trivial).
2. **Creates a campaign** and types the issue in ordinary language, plus an optional place (“our district hospital”).
3. **Gets a campaign brief** from an LLM, constrained to a simple schema. The pastor **edits** every field. If the model is slow or down during the pitch, open the **preloaded hospital campaign** — that is a demo seed, not an offline-activist mode.
4. The brief includes: issue in one sentence; who is hurt; who we talk to; what a win looks like (drugs in the hospital); three concrete nonviolent actions (request a meeting, document the shortage, convene a community/church-hall gathering, petition, public question at a local forum); a short reminder to keep this out of the Sunday sermon and not to recruit the whole church by default.
5. **Invites the nucleus** with a link (and an optional campaign code). A handful of seats is enough.
6. **Nucleus view:** accept the invite (a lightweight account, or join-by-link, is fine), read the brief, claim or tick a next step, add a short update.
7. **Demo script:** Evan (or the non-dev, with Evan beside him) walks the hospital example, says what the win is and is not, and shows the group moving a next action to done.

### Components

| Component | Job |
| --- | --- |
| Web app (mobile-friendly) | Pastor and nucleus UI, one site, two roles |
| Auth and invites | Normal accounts for pastors; invite links for the group |
| Issue intake | Text field + optional place |
| Brief generator | Issue → structured campaign brief (LLM + a hand-written hospital seed) |
| Brief editor | Pastor edits every field |
| Action board | 3–5 steps, owners, check-off, short updates |
| Demo seed | Preloaded “hospital has no drugs” campaign so the pitch cannot start from a blank page |

### Tech stack

Pick one mainstream stack and finish it. Recommended:

- **Next.js (App Router) + TypeScript + Tailwind** for the UI and API routes
- **Supabase** for email auth, Postgres, and a simple `campaigns`, `members`, and `actions` schema. Invite links are a row plus a token in the URL.
- **One LLM API** (whichever key the team already has) to generate the brief as JSON
- **Vercel** (or the equivalent one-click host) for deploy

If someone on the team is already faster in **Vite + React + Firebase**, that is an acceptable substitute. Do not invent a third option at the table.

No custom crypto, no special storage model, no native apps.

### Data flow

```text
Pastor logs in and types an issue
        ↓
API route → LLM → JSON brief → pastor edits and saves
        ↓
Postgres (campaign, actions, invite token)
        ↓
Nucleus opens invite link, joins, ticks actions, posts updates
        ↓
Same campaign page, refreshed, for the demo
```

Send the model the issue text and place, not the church membership list.

### What to build vs what to skip

**Build:** signup/login, create campaign, editable brief, hospital seed, invite link, action check-off and updates, mobile-friendly UI, the live walkthrough.

**Skip:** everything in the out-of-scope list. Do not stub a wallet, a chat, or a shutdown mode “just in case.”

---

## 4. Architecture diagram

```mermaid
flowchart TB
  Pastor[Pastor] -->|signs in, types a local issue| App[Shepherd web app]
  Nucleus[Nucleus members] -->|join via invite link, tick actions| App
  App --> Auth[Supabase Auth]
  App --> DB[(Postgres: campaigns, members, actions)]
  App -->|issue text| LLM[LLM brief generator]
  LLM -->|JSON brief, pastor edits| App
  Seed[Preloaded hospital demo campaign] --> DB
```

```mermaid
sequenceDiagram
  actor Pastor
  participant App as Shepherd app
  participant DB as Supabase
  participant LLM as LLM
  actor Nucleus
  Pastor->>App: Sign up / log in
  App->>DB: Create session and campaign
  Pastor->>App: "Hospital has no drugs; we pay tax"
  App->>LLM: Issue text and place
  LLM-->>App: Structured brief
  Pastor->>App: Edit, add actions, copy invite link
  App->>DB: Save brief and invite
  Nucleus->>App: Open invite, join, claim a next step
  App->>DB: Update actions
  Pastor->>App: Show the board in the demo
```

---

## 5. Rough build plan, split by role

Assume now through noon tomorrow. Re-plan at mid-evening and again at breakfast. New ideas go to the parking lot.

### Evan Mawarire — domain lead, copy, demo voice

Evan should not spend the night on scaffolding. He is the reason the project is true.

- Confirm the problem statement and the “win / not a win” language in the first hour. Veto pulpit-politics or regime-change branding.
- Write or heavily edit: the hospital seed brief, realistic local actions, and the “not from the pulpit / nucleus not the whole church” copy.
- Walk the two developers through a real issue-to-action sequence so the template is not generic NGO sludge.
- Mid-evening, try the flow on a phone and say what a pastor would not trust or would not understand.
- Own the live demo: the hospital walkthrough, what winning means, why the group is small.

### Developer A — product shell (recommended for Tyler if he wants the integration role)

- Repo, Next.js + Tailwind, Supabase project, auth, routing for Pastor / Invite / Campaign, campaign CRUD, invite links, hookup to the brief schema, demo seed.
- Keep the hospital campaign openable even if the LLM call fails during the pitch.
- **Do not start** a second backend, a chat, or a wallet.

### Developer B — brief engine and action board

- JSON schema for the brief.
- LLM prompt with hard rules (nonviolent, local, no regime-change language, pastor-editable output).
- Hand-written hospital seed that looks good on its own.
- Action board: three to five steps, claim, check-off, one-line update.
- “Who has authority” is an editable field, not a lookup project.
- Help Developer A wire the generator into the campaign page.

### Non-developer (Rob, if that is the correct name — unconfirmed)

- 3-minute script and, if needed, a very short slide path. Lead with the hospital story, not the stack.
- Sit with Evan on all user-facing copy.
- Judge logistics, timekeeping, and playing a nucleus member in rehearsal.
- If a new idea comes up, write it in the parking lot and move on. Do not let the table relitigate the product.

### Suggested time boxes

| Window | Focus |
| --- | --- |
| First 90 minutes | Agree this doc; schema; hospital seed written by Evan; repo and Supabase standing |
| Afternoon / evening | Auth, campaign page, generator, editor working on one laptop |
| Mid-evening review | Evan tries it; cut anything that is not in the demo path |
| Night | Invite link, action board, visual polish, two-browser invite test |
| Morning | Rehearsal and copy; **no new features after breakfast** |
| To noon | Demo; a backup screen recording only if the room Wi-Fi is unreliable |

### Definition of done (noon)

A judge can watch a pastor log in, type (or open the seeded) “our hospital has no drugs,” see a brief that looks considered rather than generated-and-forgotten, invite a nucleus member, and tick an action to done — while Evan explains that the win is ordinary people organizing on a named local issue, not overthrowing a government.

If that path works, you shipped. Everything else is v2.
