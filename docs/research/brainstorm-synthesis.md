# HRF Hackathon Team Brainstorm — Synthesis

**Written:** Thursday, Dec 3, 2026, afternoon, America/Los_Angeles  
**Purpose:** Pull a usable picture out of the pocket recordings so the team can stop circling and build. The companion decision is in `decision-and-architecture.md`.

## Source and caveats

Tyler attached seven markdown transcripts. At the time this was written, **only one of the seven files was present and readable on the box:**

| File (hash prefix) | Size | Title as given in the file |
| --- | --- | --- |
| `aa0dda19…md` | 23 KB (459 lines) | *Pastors Mobilizing Congregations for Freedom - Transcript* |
| `9ff4d3d1…md` (11 KB), `67ccceda…md` (25 KB), `33123dc2…md` (5.4 KB), `d71f1806…md` (2.4 KB), `fd9e138c…md` (4.2 KB), `9efeb8d4…md` (37 KB) | — | **Not available.** Not on the box. This synthesis cannot cover them. If those recordings continue or reverse the conversation, treat this document as incomplete. |

The available transcript is a messy speech-to-text of a live table conversation. Names, product terms, and place names are often garbled. Uncertain hearings are flagged in *italics* or with a “(?)”. Only statements that appear in this transcript are treated as things the team said. Public-record facts about Evan Mawarire (Wikipedia, and Tyler’s identification of him as the activist-developer on the team) are marked as such and are not put in his mouth as transcript quotes.

Speaker labels in the file are almost useless: the document is tagged **Speaker 1** at the top and then runs as an unattributed group conversation. Attribution below is inferred from first-person content (a Zimbabwean pastor describing his movement, arrests-adjacent history, and church), from names spoken (“Rob,” “Jay”), and from Tyler’s team description. Those inferences are labeled.

## Chronological order

With only one file, a seven-recording order cannot be established. Clues inside this recording:

- It opens mid-conversation, already on Zimbabwean church denominations.
- A bit later someone asks, “Is it okay if I record this?” and another person answers that the recording will “help the AI help us.” *Inference:* this is an early pocket recording of the idea conversation, started after introductions had already begun.
- Near the end the group is “getting towards an idea” and “getting closer,” and a WebRTC chat idea is only beginning to be stated when the transcript cuts off. *Inference:* this is not the final lock-in conversation. The missing files may continue it.
- Tyler’s later context (the team has been talking in circles and still does not know what to build) is consistent with this recording ending before a hard decision.

No wall-clock timestamps appear in the file itself.

## Event details mentioned

What this transcript actually states:

- The team has **until noon tomorrow** to deliver.
- They have **twenty-four hours to build a tool.** (“On twenty-four dollars” and “what’s the 24 hours” are almost certainly the same deadline, mis-heard.)
- They are trying to “dial in… what do we want to build and what problems we solve.”

**Not mentioned in the available transcript:** hackathon theme, tracks, judging criteria, prizes, official rules, venue, or organizer briefing content. Those may be in the missing files. Do not treat their absence here as absence from the event.

*Context, not from the transcript:* this is an HRF (Human Rights Foundation) hackathon. HRF events often favor tools for people living under authoritarian governments, and often reward Bitcoin, privacy, and censorship-resistant communications — but that preference is not documented in the recording we have.

## Teammates

Tyler’s framing of the table: an activist who is also a developer, one other developer, one non-developer, and Tyler. Four people.

### Evan Mawarire — activist and developer; Zimbabwean pastor

- **Identified by Tyler**, not by name in the transcript. Public record (Wikipedia): founder of the **#ThisFlag** movement (2016); pastor (His Generation Church in Harare); central figure in the 2016–17 protests against Robert Mugabe; arrested multiple times (including July 2016, when police seized his phone; February 2017 on return to Zimbabwe from the United States, charged with trying to overthrow Mugabe; June 2017 for praying with protesting University of Zimbabwe students; September 2017 at his church; January 2019 under Emmerson Mnangagwa, charged with subversion after a national boycott). Acquitted in 2017 of the overthrow charge; thousands gathered at the courthouse and about 150 lawyers stood up for him. Wikipedia does not, in the page fetched for this write-up, use the word “exile”; Tyler’s context is that Evan was arrested and went into exile. Use exile as team context, not as a Wikipedia citation.
- **In the transcript, the Zimbabwean pastor’s first-person account** (attributed here to Evan):
  - He built a movement as a pastor and church leader. He says it succeeded in part because of the **moral authority** of that office — people of every background look to pastors for spiritual guidance and “the love your neighbor aspect.” Government came after them, but he believes there was hesitance because they were pastors.
  - The work in Zimbabwe was **non-violent**. They were “not out to attack people, not even the government, even though they viewed it as an attack.” The aim was a better community, better governance, a government that looks after its people.
  - During a campaign of “shutting the country down” that was succeeding mid-day, **the government shut the internet** and stopped their messaging. They could not continue on Facebook.
  - He knew of a **mesh network** used in an election season to send in vote numbers outside the internet; it was dismantled after the election and did not return.
  - His **stated problem:** “there is no mobilization of ordinary people to challenge what is wrong.”
  - After a movement *("in the pool last year, Gently movement" — likely the 2017 events that removed Mugabe; uncertain hearing)* overthrew the old government, a new process was implemented, the old problem was not really gotten rid of, and the country is “becoming a bit more authoritarian again.”
  - **The win is not** removing a government or installing a new leader, and he does not treat “would you run for president?” as the point. **The win is** people starting to form campaigns and movements, and ordinary residents confronting a concrete local failure — his running example: **the hospital has no drugs, but we pay tax.** Clarify the issue, figure out who to talk to, and choose actions that confront that issue.
  - He raises **“syndrome assemblies”** (? almost certainly *citizens’ assemblies* or *synod assemblies*): people form themselves into a standing practice of engaging local authority on live issues, with solutions, rather than only saying “you are wrong, we want you out.”
  - Zimbabwe is “eighty-five plus percent Christian”; the rest agnostic, Muslim, or ATR (African traditional religion). He says much of the leadership also holds ancestral belief alongside Christian language.
  - Pastors generally do **not** preach “revolution theology” from the pulpit, in part because they “don’t want to be rescued by the government” (? *don’t want to be targeted / picked up*). A pastor may mention the system, but it is not carried through.
  - The goal is **not** to turn the pastor into a politician. It is to bring the spiritual role into a **social transformation / community / activist role**: “shepherd his flock into action.” **Not from the pulpit.** The pulpit stays spiritual; action happens in a separate program, with a **nucleus** the pastor identifies — deacons, volunteers, or ordinary church members, not necessarily the whole church.
  - **Scope:** resist the temptation to go immediately “for all of Zimbabwe.” This should be a **local** approach: a pastor, in a physical community, building people-power around an identified local issue.
  - **The tool is one the pastor uses** to steward that nucleus, not primarily a tool the wider community uses to find the pastor. He calls the pastor “the most difficult person” (? *the hardest user to design for / the person the design must win*).
  - When he attached this work to his own church, it created serious strain (*“seemed to join my church… Instead of to blow the church up”* — uncertain, but the point is the church relationship broke under the work).
  - He had resolved **not to take a grant or money from anyone** for the organizing, so the government could not say he was somebody else’s instrument. He still needed to live. He eventually **left the church**, lost a salary, and relied on irregular donations from “random people.”
  - In **2016, when he was underground**, he says unemployment was running at about **95 percent**. Formal jobs were scarce; many people resold goods in the street, worked as mechanics, or imported from China or South Africa to resell.

### “Rob” — likely the non-developer; possible Limitless Living connection

- Addressed by name: “Rob, you’re saying you are not a developer, but you are one.” The sentence is contradictory; *inference:* Rob is the non-developer on the team, or is being teased about being “basically a developer.” Not certain.
- A speaker who talks about **“Limitlit Living”** (? *Limitless Living*) describes a global movement with ambassadors in Nigeria, Malawi, Uganda, none in Zimbabwe (a “guy called Magabe,” which is why they get confused — *do not assume this is Robert Mugabe*). Two principles: **don’t aggress**, and **love thy neighbor as thyself.** They say they are building “all the central tools” and infrastructure for that ambassador network, and float a partnership if those principles harmonize with Evan’s methods. They also offer an existing Q&A resource: ask any question (they use a prostitution / victimless-crime example) and it answers how “freedom” applies through those two principles. They worry that “what the people want” is unsafe if people have not been taught what freedom means, and that without that teaching a movement slides back to authoritarianism.
- It is **not certain** that the Limitless Living speaker is Rob. It may be Rob, or a partner at the table. Treat the movement and the person as uncertainly linked.

### The other developer, and Tyler

- A speaker who says “I’m an activist too, a bit… I’m a developer and an activist” and is “building out tools for a specific kind of cause” proposes the Bitcoin + private communications platform, and asks about mesh networks. This could be Tyler or the other developer. Not named.
- Near the end, a speaker (possibly the same person, possibly not) mentions a **WebRTC video chat** that “runs it all on web” and “looks like one web track” (? *a normal webpage / one web app*), and friends around the world, including a China-related remark (*“China was called either”* — uncertain; maybe about calls being blocked). The thought is cut off.
- Someone who is “a Catholic” and refers to parishes “here in the States,” “render unto Caesar,” and inter-church funding / Bitcoin donations, is likely Tyler or the other U.S.-based teammate. Not named.
- **“Jay”** is mentioned once: “Jay is… using restaurant, but he’s the rest of another partner.” *Highly uncertain.* May not be on the hackathon team.

## Ideas floated

### 1. Partnership with Limitless Living / freedom-education infrastructure

- **Who:** the Limitless Living speaker (possibly Rob).
- **Problem it claims to solve:** freedom movements fail when they lack a moral “what do you do with that freedom”; people are not taught what freedom means, so “what the people want” can lead back to authoritarianism.
- **Users:** pastors and congregations as a channel; a global ambassador network (Africa mentioned; no Zimbabwe ambassador yet).
- **Approach:** existing principles, ambassador network, and a Q&A knowledge base already built; partnership if Evan agrees with “don’t aggress” and “love thy neighbor.”
- **Pros raised:** aligns with church moral authority; they have already “spent a long many years filling the category of knowledge.”
- **Cons / pushback:** Evan’s win is mobilization and action on concrete local issues, not a philosophy curriculum first. Freedom “means different things to different people” (a Pakistan example is used). Risk of shoehorning a pre-existing project into a 24-hour hackathon. Offered with “no pressure.”

### 2. Mesh networks for Zimbabwe

- **Who:** a developer-activist teammate, after Evan describes the internet shutdown.
- **Problem:** the state can kill Facebook/internet messaging mid-campaign, as happened to Evan’s stay-away / shutdown campaign.
- **Users:** organizers and possibly election monitors; Evan recalls a vote-count mesh during an election.
- **Approach:** wireless mesh “outside the internet.”
- **Pros:** directly answers a threat Evan actually lived.
- **Cons:** Evan says the one effort he knew of was **dismantled after the election and never returned.** No one develops this into a 24-hour product in the recording. Interesting, not selected.

### 3. Bitcoin as everyday currency + a private, un-shut-downable comms platform, adopted via pastors

- **Who:** the developer-activist who is “building out tools for a specific kind of cause.” They lead with a theory of state power: a corrupt government’s power depends on its money being spendable. Hypothetical: if all Safeways stopped taking dollars and took “Chinese Guan” (? *yuan*) instead, that would nonviolently disempower the government on that territory. Apply this to Zimbabwe: everyone uses Bitcoin; shops stop accepting the national currency; a platform lets people transact and communicate privately so the government cannot shut it down. Pastors take calls and messages only on that platform, so the congregation joins without the pastor even having to “advocate.”
- **Users:** the general public, merchants, and church congregations under a corrupt/authoritarian government.
- **Pros:** nonviolent; ties money and communications together; uses pastoral influence without a sermon.
- **Cons (raised in the room):** the proposer already says “it wouldn’t work because of scaling problems.” Evan’s challenge is **rollout and adoption**, and that starting with pastors on a tool that **feels underground** is a serious problem. This is also far beyond a 24-hour MVP, and it recasts pastors as the on-ramp to a parallel financial system — the sort of frame a state can call subversion.

### 4. Freedom education first, through pastors, then a community that can act

- **Who:** likely the Limitless Living speaker, responding to Evan’s “what do the people want” / hospital example.
- **Problem:** people (in the “Western world” and “developing world”) are not taught what freedom means in school; some churches never touch it. Acting on raw demand is like *“sheep in the ditch”* (garbled proverb).
- **Approach:** use pastors to cultivate a community that shares an understanding of freedom, then that community can act.
- **Pros:** Evan says “I like that. And I want to come back to that.”
- **Cons / tension:** Evan immediately distinguishes that the country’s politics are not simply “based on religion,” and later insists the tool must **lead to action**, not only educate. Education can be a module; it is not the win he defined.

### 5. “Syndrome assemblies” (? citizens’ / synod assemblies) — standing local issue engagement

- **Who:** Evan.
- **Problem:** protest that only says “you are wrong, get out” does not build a practice of engaging authority on real, named problems with proposed solutions.
- **Users:** ordinary people in a city, convened in some way (pastor-catalyzed).
- **Approach:** regularly gather, name the prevailing issue, bring solutions, engage local authority.
- **Pros:** matches Evan’s hospital example and his definition of a win (campaigns formed, whether or not they “win” the policy fight).
- **Cons:** not specified as a full product in the recording; it is a *practice* the tool should enable.

### 6. A local, pastor-facing tool that steers a nucleus of the flock from a typed-in issue to action *(strongest convergence in this recording)*

- **Who:** the group, with Evan defining the user and the win; another teammate summarizing “we’re getting towards an idea” and playing it back for agreement.
- **Problem:** pastors have moral authority and a flock, but no practical way to take people from a lived local issue to organized action, without turning the pulpit into politics and without attaching the whole church to a movement in a way that can blow the church up.
- **Users:** a pastor in a physical community, plus a small nucleus (deacons, volunteers, church members the pastor chooses). Not “all of Zimbabwe” on day one. Not, in the first instance, a general public app.
- **Approach sketched in the room:** someone types in a community issue (hospital has no drugs); the tool helps clarify the issue, points to resources, and **stewards toward action**. The pastor uses the tool to supercharge that work. Pulpit remains spiritual; action sits in a parallel program.
- **Pros:** Evan agrees repeatedly (“yes, yes,” “leading to action,” local not national, tool the pastor uses). It is scoped to 24 hours in the conversation itself. It uses Evan’s real lived example. It avoids asking pastors to preach revolution.
- **Cons / open edges in the recording:** exact pastor role in the product still being probed; funding / livelihood for organizers is raised and not solved; a teammate starts to inject inter-church grants and Bitcoin donations; the “underground tool” feeling is still a design constraint; the transcript ends before UX, stack, or a name are agreed.

### 7. Inter-church funding, grants, or Bitcoin donations to resource organizers

- **Who:** a U.S./Catholic-sounding teammate, connecting Pauline churches helping churches in hardship, the lack of a way to “go to the church and get a grant” in the American church, government friction, and churches being “not afraid to like Bitcoin and crypto.”
- **Problem:** organizing work has no salary; Evan had to leave the church and live on irregular donations; people who are “doing tab” (? *hustling / informal work*) “don’t have time to organize.”
- **Pros:** answers a real constraint Evan describes; Bitcoin is already in the conversation.
- **Cons:** Evan’s own history is that **taking money, especially grant money, is a political vulnerability** the government can use against the organizer. Any funding feature has to respect that threat, or it is not a feature — it is a liability. Not developed into the core idea in this recording.

### 8. WebRTC video chat that looks like an ordinary website

- **Who:** a developer, at the very end, after saying “I have an idea.”
- **Problem / approach:** incomplete in the transcript. A web-based WebRTC video call, possibly to look like a normal page (relevant under censorship). Mentions friends around the world; a China remark is unintelligible.
- **Status:** cut off. Do not treat this as a team decision. It may continue in a missing file.

### 9. Translation into various languages

- Mentioned as a possible add-on. Immediately followed by “that’s like I don’t know what we want to do.” Not a lead idea.

## Where the team converged — and where it is still split

**Convergence in this recording (explicit playback, Evan agreeing):**

1. Build a **tool**, in **24 hours**, not a national movement plan.
2. **Local** first, not “all of Zimbabwe.”
3. **Pastor-facing:** the pastor stewards a **nucleus**, not the whole church, and **not from the pulpit**.
4. The tool must **educate and lead to action** on a **concrete community issue**.
5. The win is **people forming campaigns and confronting a named local failure** (hospital without drugs), not regime change and not a presidential run.
6. Non-violence and moral/spiritual legitimacy matter; the work should not feel like an attack on persons, even if the state will call it that.

**Still split or unresolved:**

- Whether **freedom-education / Limitless Living content** is the on-ramp, a module, or a distraction.
- Whether **Bitcoin rails or private comms / WebRTC / mesh** belong in the MVP or are a different product (and a different risk profile).
- Whether the end user is **only the pastor** or also the nucleus members typing issues themselves. The playback uses “someone types in an issue,” then Evan re-centers the pastor as the user of the tool.
- **Money:** organizers need to live; taking grants can be used against them.
- The recording ends mid-idea. The team had not named the product, the stack, or a build split.

## Open questions and decisions needed

1. **Lock the problem and the user** (pastor + nucleus, local issue → action) so the table stops re-litigating Bitcoin, mesh, and philosophy apps. See the companion decision.
2. **What must the first demo do in one minute** for a judge who does not know #ThisFlag?
3. **What is stored where**, given phone seizure, internet shutdown, and the “foreign-funded agitator” smear?
4. **Does the MVP include money** (Bitcoin/Lightning donations) or only action-planning? Default recommendation: not in the critical path.
5. **Language and setting for the demo:** English + a Zimbabwean local-issue story is enough for 24 hours; full translation is later.
6. If the six missing transcripts already decided something else, **reconcile before coding.**

## Constraints

- **Time:** about 24 hours; deadline **noon tomorrow** (from the time of the recording).
- **Team shape:** two developers besides Evan, plus Evan (who can develop but should not be wasted on generic scaffolding), plus one non-developer. Four people.
- **Adoption and optics:** the tool must not feel “underground” to pastors; pulpit and action program stay separate; do not blow up the church by fusing the whole congregation to the campaign.
- **Threat model (from Evan’s account + public record):** internet shutdown mid-campaign; Facebook unusable; phones seized; organizing characterized as subversion or foreign-directed if money is attached; very high informal unemployment, little spare time or formal salary for organizers; prior mesh efforts did not last.
- **Tech mentioned, not chosen:** Bitcoin, mesh, WebRTC, Facebook (as the thing that failed), a web app. Nostr, Signal, and a specific official stack are **not** named in this transcript.
- **Scope discipline:** local community, nucleus not nation, action not regime change.

## Recommendation (short)

Decide for the team: build a **pastor-facing, local issue-to-action tool** for a trusted church nucleus — the only idea in this recording that Evan both defined and agreed was the thing to build, and the only one that fits 24 hours without feeling like an underground comms or currency coup.

Full problem statement, runner-ups, architecture, and a role-by-role build plan are in:

**`/workspace/hrf-hackathon/decision-and-architecture.md`**
