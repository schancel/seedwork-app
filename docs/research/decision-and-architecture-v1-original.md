# Decision and MVP Architecture

**Working name:** Shepherd  
**Deadline assumed from the recording:** noon tomorrow, ~24 hours to a demo  
**Written:** Thursday, Dec 3, 2026, afternoon, America/Los_Angeles

This is a decision, not another option list. The team has been circling. The available brainstorm recording already has a convergence — lock it and build. If one of the six transcripts that were not on the box already locked a different product, reconcile before writing code.

---

## 1. Problem statement (the pick)

**Pastors working under authoritarian or recently re-authoritarian conditions — typified by a Zimbabwean pastor who must keep the pulpit spiritual, who has watched the state shut off the internet mid-campaign, seize a phone, and treat organized civic action as subversion — have no simple, non-“underground” way to take a small trusted nucleus of their congregation from a concrete local failure (the hospital has no drugs, though people pay tax) to a clear nonviolent campaign: a named issue, a who-to-talk-to, and a next action.**

### User persona (sharpened)

**Primary user: “the pastor” — designed around Evan Mawarire’s lived pattern, not a generic activist.**

- Has moral authority in a largely Christian community and can convene people a secular app cannot.
- Will not (and should not) turn the pulpit into a political platform; action lives in a separate program, with a nucleus of deacons, volunteers, or members he or she chooses — not automatically the whole church.
- Has seen a national stay-away start to work and then die when the internet and Facebook went dark.
- Has lived the cost of attaching a movement to a church (role strain, leaving the church, losing a salary).
- Has refused outside grants so the state cannot say the work is foreign-directed — and then had no reliable livelihood.
- Knows the state will call even nonviolent, issue-focused organizing an attack, a coup, or subversion (public record: repeated arrests, phone seizure, subversion charges under more than one president). Tyler’s context is that this included exile.
- Defines winning as ordinary people forming campaigns around a real local issue, not as removing a president.

**Secondary users:** the nucleus members, who may type or refine the issue and take assigned next steps. They should not have to install anything that looks like covert tradecraft.

**Not the day-one user:** the entire nation, the general public, merchants accepting a new currency, or “everyone who wants freedom education.”

### Threat model the product must respect

- **Communications cut:** national or targeted internet shutdown; Facebook and similar apps go dark mid-action.
- **Device compromise:** a phone can be seized (this happened to Evan in 2016). Anything on the device or on a server behind an account is potentially in the state’s hands.
- **Narrative attack:** foreign funding, “underground app,” revolution theology, or regime-change branding will be used against the pastor and the church.
- **Church harm:** fusing the whole congregation to the campaign can destroy the church even if the state does not.
- **Time and money:** organizers and congregants may be in informal work; they have little time and cannot assume a salary or a grant.

The MVP will not solve shutdowns or seizures. It must not make them worse, and the demo should show that we took them seriously.

---

## 2. Runner-up options, and why they are rejected

### Runner-up A — Censorship-resistant pastor–congregation comms (WebRTC “normal-looking” site, mesh, or a private platform the government cannot shut down)

**Why it was attractive:** Evan’s campaign lost messaging when the internet was shut. A teammate asked about mesh; Evan recalled an election-time mesh that worked and was then dismantled. At the end of the recording someone starts pitching a web WebRTC chat. This is a real wound.

**Why we are not building it this weekend:**

- Evan’s own objection to a comms/Bitcoin platform was **adoption** and the feel of an **underground tool**, starting with pastors themselves. A new messenger is exactly that, unless it is indistinguishable from ordinary church software — which is not a 24-hour trust problem you can honestly claim to have solved.
- The mesh precedent in his account **did not last**. Rebuilding mesh or a full calling stack is infrastructure, not a judge-ready story about mobilization.
- Evan’s stated win is **campaigns on a named local issue**, not a new place to talk. Comms without a workflow around “the hospital has no drugs” is a chat app.
- A half-finished messenger is easy to demo badly and dangerous to over-claim.

**Keep as a later chapter:** an “export this campaign brief so it can be carried on a USB stick / printed / republished when the network dies” is a small, honest nod to shutdowns. Do not build a phone.

### Runner-up B — National Bitcoin circular economy: shops stop taking the state currency; pastors onboard their congregations onto a private transact-and-chat platform

**Why it was attractive:** a teammate offered a clear (if sweeping) theory of nonviolent leverage over a state that pays its lackeys in spendable money. Bitcoin was already in the room; churches “not afraid of Bitcoin and crypto” came up around funding.

**Why we are not building it this weekend:**

- The proposer already said **it would not work because of scaling**.
- Evan’s pushback was rollout, adoption, and underground optics — all worse if pastors are the on-ramp to a parallel currency.
- It recasts the pastor as an economic insurgent. That is close to the **subversion** story Evan has already been charged with. It also collides with his refusal of funding structures the state can call foreign-directed.
- It is not a 24-hour MVP. A fake “shop accepts Bitcoin” demo would look like a toy next to a real issue-to-action walkthrough in his own words.

**Keep as a later chapter:** a single optional, clearly voluntary “support this local campaign” Lightning invoice can exist in a post-MVP, designed so it does not look like an NGO grant to the pastor. It is not on the critical path.

### Not even a runner-up (so it does not eat the weekend)

A **Limitless Living / “what is freedom?” Q&A** as the product. Evan said he liked the education point and wanted to come back to it, but he defined the win as action. The tool, in the group’s own playback, must “steward the flock towards… leading to action.” A philosophy chatbot is a possible **resource card** inside the campaign brief, not the app.

---

## 3. MVP architecture

### What Shepherd is, in one demo sentence

A pastor opens a simple web app, names a local issue in plain language (“our hospital has no drugs, and we pay tax”), and in under a minute gets a **campaign brief** he can use with a small nucleus: a one-sentence issue, who is affected, who has authority, three nonviolent next actions, a safety checklist, and a link or code to share with the nucleus — not with the whole internet.

### User flow

1. **Enter as a pastor** (or demo as Evan). No real-name signup. Create a **local workspace** protected by a passphrase the pastor chooses. Optional display name (“Pastor,” “St. Michael’s nucleus”).
2. **Name the issue** in ordinary language, plus optional place (“Harare,” “our district hospital”).
3. **Generate a campaign brief.** A templated generator (LLM if the network is up; a deterministic template if it is not) returns:
   - Issue in one sentence
   - Who is hurt
   - Who we talk to (local authority, hospital admin, ward councilor — framed as engagement, not “remove them”)
   - What “a win” looks like (drugs in the hospital), distinct from national regime change
   - Three concrete nonviolent actions (request a meeting, document the shortage, convene a community/church-hall gathering, prayer vigil that is not a pulpit sermon, petition, public question at a local forum)
   - What not to do (no doxxing, no violence, do not move this into the Sunday sermon, do not upload a membership list)
   - Safety notes (assume this phone can be seized; do not store other people’s full names; print or export a copy)
4. **Pastor reviews and edits** the brief. The model does not get the last word. This is important for legitimacy and for not auto-generating reckless tactics.
5. **Invite a nucleus** with a short code or link and a campaign PIN, not an address book import. Cap the demo at a handful of seats.
6. **Nucleus view:** read the brief, claim or tick a next step, add a short update (“visited the clinic, photographed the empty dispensary”).
7. **Export / survive a shutdown:** download or print the brief as a plain page or PDF; copy a text version. Optional, time-boxed stretch: publish a **no-real-names** copy to a public relay (e.g. Nostr) so the issue can outlive a single server. If this stretch slips, the print/export is enough to talk about shutdowns honestly.
8. **Demo script for judges:** Evan (or the non-dev, with Evan beside him) walks the hospital example, says out loud what the win is and is not, and points at the safety checklist and the “not from the pulpit / nucleus not the whole church” choices.

### Components

| Component | Job | Notes |
| --- | --- | --- |
| Web client (mobile-first) | All pastor and nucleus UI | One app, two roles. Must look like a normal church/community tool, not a dark-web toy. |
| Issue intake | Text field + optional place | No voice, no video in the MVP. |
| Brief generator | Issue → structured campaign brief | Prompted LLM with a strict JSON schema, plus a **built-in fallback template** so the demo never depends on an API key in a bad network. |
| Brief editor | Pastor edits every field | Required, not a nicety. |
| Nucleus invite | Code / link + PIN | No phone-number harvest. |
| Action board | 3–5 steps, owners, check-off, short updates | The “lead to action” layer. |
| Safety panel | Fixed copy, always visible on a brief | Written with Evan. |
| Local store | Passphrase-protected workspace in the browser | See data flow. |
| Export | Print / PDF / plain text | Shutdown story without pretending we built a mesh. |
| Stretch: anonymous publish | Public, no-name brief only | Cut if not done by morning. |
| Demo seed | Preloaded “hospital has no drugs” brief | So the pitch cannot be killed by a blank state. |

No account server, no membership directory, no live video, no wallet in v1, no mesh, no native mobile apps.

### Tech stack (2 devs + Evan + a non-dev, 24 hours)

Choose boring and finishable:

- **Frontend:** Vite + React (or Next.js static export if someone already has it). Mobile-first, one CSS approach (Tailwind is fine if already familiar). English UI; keep copy in a single file so Evan and the non-dev can edit tone without touching logic.
- **Persistence:** browser `localStorage` or `indexedDB`, with a workspace sealed by a passphrase (even a simple passphrase-derived key around a JSON blob is enough to talk about seizure honestly). A tiny optional backend (e.g. a single Worker or a static host plus a ephemeral JSON bin) **only** if needed for the invite link between two demo phones. Prefer encoding the brief in the invite URL / a QR so two phones can demo **with no server**.
- **Brief generation:** one LLM API (OpenAI, Grok, or whatever key the team already has) behind a small function, schema-validated. Ship a hand-written fallback for the hospital demo and a generic template for any other issue.
- **Hosting:** static hosting (Pages, Netlify, GitHub Pages) so there is no app server to subpoena for a membership list that does not exist.
- **Stretch only:** a Nostr event for the public, nameless brief, if someone on the team already knows the library. Do not learn Nostr from zero tonight.
- **Pitch:** a one-page script and 5–7 slides or a live demo only. The non-dev owns this.

This stack is deliberately not “build Bitcoin + mesh + WebRTC.” If HRF judges reward freedom-tech, the story is **local-first, exportable, no central dossier of activists**, with an optional nameless publish. That is honest. A fake Lightning checkout is not.

### Data flow

```text
Pastor types issue
        ↓
[optional] LLM API  →  JSON brief  →  pastor edits
        ↓  (if API fails)
fallback template
        ↓
Sealed workspace in the browser (passphrase)
        ↓
Invite URL / QR carries the brief (or a short ID if a tiny relay is used)
        ↓
Nucleus phones open the same brief, write ticks/updates into the shared workspace
        ↓
Export: PDF / print / text  (+ optional nameless public copy)
```

**Do not send** the pastor’s passphrase, nucleus real names, phone numbers, or church membership lists to the LLM or to any server. Send only the issue text and place, and only when generating.

### Security and privacy considerations

- **No real identities required.** Demo data is fictional or clearly consented role-play. Warn in the UI: do not type other people’s full names, ID numbers, or home addresses.
- **Seizure assumption:** a locked workspace is a speed bump, not magic. The safety panel says so. Export a paper copy; do not keep a longer activist history on the phone than you need.
- **No central dossier.** If a relay is used for invites, store only a random ID and the brief. Expire it. Log as little as possible.
- **Prompt hygiene:** the model is instructed to propose only nonviolent, local, legal-meeting-style actions, to avoid regime-change language, and to leave a “not from the pulpit” reminder in every brief. The pastor can still edit.
- **Optics:** visual design should look like civic/church software (clear type, calm color, no skulls, no “resistance OS” skin). This is a direct response to Evan’s “underground tool” concern.
- **Funding:** no grant-application flow, no automatic donation to the pastor, no “sponsored by” in the MVP.
- **Honesty in the pitch:** do not claim the app works through a national internet shutdown. Claim: the workflow is available offline on a device that already has it, and the brief can be printed or carried.

### What to fake vs what to build

**Build for real:**

- Issue intake, editable campaign brief, fallback template, nucleus invite (URL/QR), action check-off, safety panel, local persistence, export/print, the hospital demo seed, and a 3-minute spoken demo.

**Fake or stub:**

- True multi-user sync at scale (two phones via a URL is enough)
- Accounts, email, SMS, push
- Mesh, sneakernet automation, real shutdown traversal
- Bitcoin / Lightning (unless a stretch is finished early, which is unlikely)
- WebRTC / calling
- Translation, voice input, automated “who is the councilor” lookup (put a placeholder “who has authority — pastor fills this in”)
- Real legal advice; the safety panel is a checklist, not a lawyer
- Limitless Living knowledge base (at most, one static “discussion prompts” card Evan and the non-dev write)

---

## 4. Architecture diagram

```mermaid
flowchart TB
  subgraph pastorPhone [Pastor phone or laptop]
    UI[Shepherd web app]
    Store[Passphrase-sealed local workspace]
    UI --> Store
  end

  Pastor[Pastor] -->|types local issue| UI
  UI -->|issue text only, if online| LLM[LLM brief generator]
  LLM -->|JSON brief| UI
  FB[Offline fallback template] -->|JSON brief| UI
  Pastor -->|edits brief, assigns actions| UI
  UI -->|print / PDF / text| Paper[Paper or file export]
  UI -->|invite URL or QR, no real names| Nucleus[Nucleus member phones]
  Nucleus -->|tick next steps, short updates| UI
  UI -.->|stretch: nameless public brief| Relay[Optional public relay]
  Safety[Always-on safety panel] --- UI
```

```mermaid
sequenceDiagram
  actor Pastor
  participant App as Shepherd app
  participant LLM as LLM or fallback
  actor Nucleus
  Pastor->>App: Create workspace with passphrase
  Pastor->>App: "Hospital has no drugs; we pay tax"
  App->>LLM: Issue text and place only
  LLM-->>App: Structured brief
  Pastor->>App: Edit, confirm safety, create invite
  App-->>Nucleus: URL or QR plus PIN
  Nucleus->>App: Open brief, claim a next step
  Pastor->>App: Export / print before a shutdown
```

---

## 5. Rough build plan, split by role

Assume roughly now through noon tomorrow. Times are order-of-work, not a rigid clock. Re-plan at mid-evening and again at breakfast.

### Evan Mawarire — domain lead, safety, demo voice

Evan should not spend the night on CSS or hosting. He is the reason the project is true.

- Confirm the problem statement and the “win / not a win” language in the first hour. Veto anything that smells like pulpit-politics, regime-change branding, or an underground comms app.
- Write or heavily edit: safety panel, the hospital seed brief, action examples that are actually usable in a Zimbabwean (or similar) local setting, and the “not from the pulpit / nucleus not the whole church” copy.
- Walk the two developers through a real issue-to-action sequence so the template is not generic NGO sludge.
- At mid-evening, try the flow on a phone and say what a pastor would not trust.
- Own the live demo with judges: the story, the threat model in one minute, the hospital walkthrough. Public #ThisFlag history can be context; the product story is local issues and ordinary people organizing.

### Developer A — product shell (recommended for Tyler if he wants the integration role)

- Repo, Vite/React (or Next static), routing for Pastor / Nucleus / Export, mobile-first layout, passphrase-sealed local workspace, invite URL/QR, print/export, demo seed hookup.
- Keep the app usable with **no LLM key**.
- Integration point: accept a `CampaignBrief` JSON schema and render/edit it.
- If there is time after export works: two-phone invite test, and only then the nameless publish stretch.
- **Do not start** a backend, auth, or wallet.

### Developer B — brief engine and action board

- JSON schema for the brief.
- LLM prompt with hard rules (nonviolent, local, no regime-change language, no personal data in, pastor-editable out).
- Deterministic fallback template that makes the hospital demo shine even if the API is down.
- Action board: three to five steps, claim, check-off, one-line update.
- Stub “who has authority” as an editable field, not a scraping project.
- Help Developer A plug the generator into the UI.

### Non-developer (Rob, if that is the correct name — unconfirmed)

- Pitch structure: 3-minute script, one page, or a very short slide path. Lead with the hospital and the shutdown, not with technology.
- Sit with Evan on all user-facing copy. Make it sound like a pastor’s tool.
- Judge logistics, demo props (a printed brief is a good physical artifact when talking about shutdowns), and timekeeping.
- Play a nucleus member in rehearsals.
- If Limitless Living education matters to this person, write **one** optional “conversation prompts for the nucleus” card — and then stop. Do not reopen the product question.

### Suggested time boxes

| Window | Focus |
| --- | --- |
| First 90 minutes | Agree this doc; schema on a whiteboard; hospital seed written by Evan; repo standing |
| Afternoon / evening | Shell + generator + editor working on one phone; safety copy in |
| Mid-evening review | Evan tries it; cut anything that is not in the demo path |
| Night | Action board, invite URL/QR, export/print, visual polish so it does not look underground |
| Morning | Two-phone rehearsal, printed brief, script; **no new features after breakfast** |
| To noon | Demo, backup video or screenshots if the room network dies |

### Definition of done (noon)

A judge can watch a pastor type (or open the seeded) “our hospital has no drugs,” see a brief that looks considered rather than generated-and-forgotten, invite a nucleus, tick an action, and hold a printed page while Evan explains why Facebook failed him and why this is not a tool for overthrowing a government.

If that path works, you shipped. Everything else is extra.
