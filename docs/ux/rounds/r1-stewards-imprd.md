# Round 1 · stewards and mentors · IMPRD v1.1.0

Method: `conceptual-refinement/methodologies/` IMPRD v1.1.0 runtime.

**Scope**
- The pastor and mentor copy that changed in round 1, in English (the source).
- sn and nd are DRAFTS that follow `docs/i18n/README.md`. They still need a first-language reviewer.
- The concept was settled first, in `r1-stewards-impcd.md`. IMPRD changed wording only.

**Run**
- A single agent ran it (Claude Opus) and simulated every persona.
- No real reader took part, so read the scores as structured self-critique, not as user evidence.

## Persona pool and sample

The pool had 17 personas. An odd sample of 9 was drawn from it, the nine the brief asked for:

| # | Persona | Reads as |
| :--- | :--- | :--- |
| P1 | **Tendai**, rural pastor, phone, chiShona first | The main reader. Is it plain, short, and fits at 375 px? |
| P2 | **Ruth**, urban pastor, careful with words | Does every sentence say exactly what happens? |
| P3 | **Kamau**, diaspora pastor, desk | Is it efficient, does it show history, can he change his mind? |
| P4 | **Evan-like mentor**, retired organiser | Is it honest about what he sees, and is it never a dashboard of failures? |
| P5 | **Bishop Ndlovu**, overseer | Is the tone pastoral, does it put the church first, does it intrude on the pastor? |
| P6 | **Hostile state commentator** | Hunting for campaign or opposition language to screenshot |
| P7 | **Rival pastor** | Hunting for self-righteousness, judgement, or "this app watches you" |
| P8 | **Security trainer** | Does every privacy sentence hold? Can the key words be stolen? |
| P9 | **Machine-tell critic** | Spotting AI voice: triplets, "not X but Y" twists, empty warmth, em-dash stacks |

These were in the pool but not sampled: a youth leader, a deacon treasurer, a women's fellowship chair, an elderly congregant, a journalist, a donor, a translator and a ward councillor.

## Manipulation audit (before scoring)

Checked: urgency, guilt, flattery, false scarcity, social proof, fear.

- **Found:** "Harvest anyway" was a pressure verb with no pause.
  - Fix: every harvest now gets the same calm confirm.
- **Found:** "stalled" on the mentor home read as blame.
  - Fix: replaced with "no step recorded for N days".
- **Found:** the old seed subtitle came from the topic summary, and P7 read it as the app naming a fault.
  - Fix: the subtitle is now the pastor's own goal.
- **Nothing found** that would push a pastor towards a harvest, an escalation or a public post.

## Scores (1–10; the hard minimums are understandability ≥7, human voice ≥7, voice fidelity ≥7)

| Persona | Iteration 1 (draft copy) | Iteration 2 | Iteration 3 (shipped) |
| :--- | :--- | :--- | :--- |
| P1 Tendai | 6 | 7 | 8 |
| P2 Ruth | 6 | 8 | 8 |
| P3 Kamau | 7 | 8 | 8 |
| P4 Mentor | 6 | 7 | 8 |
| P5 Bishop | 5 | 7 | 8 |
| P6 Hostile commentator (lower = less to quote) | 5 quotable lines | 1 | 0 |
| P7 Rival pastor | 5 | 7 | 7 |
| P8 Security trainer | 5 | 7 | 8 |
| P9 Machine-tell count (lower is better) | 9 | 3 | 1 |

| Hard requirement | It. 1 | It. 3 |
| :--- | :--- | :--- |
| Accessibility and understandability (P1 at 375 px) | 6 | 8 |
| Human voice (P9) | 6 | 8 |
| Voice fidelity to Seedwork (plain, British, calm, church first) | 7 | 8 |

**Stop:** iteration 3. Every hard requirement was ≥7, and the last iteration changed only two strings.

The one machine tell left is "The milestone stays open. The seed grows when a step works." P9 called it slightly aphoristic. It was kept because P1 reads it fastest.

## Five audits (shipped copy)

1. **Accuracy (P8).**
   - The pastor-side mentor line first said "never places". Seed names can include a suburb, so that was false.
   - It now reads: "Your mentor sees totals only, unless you share the seed list or include neighbours' words in a question. Never helpers' names or numbers, and never photos."
   - The handover copy says the old words "stop working" and "cannot come back". Both are true: the key was rotated and Restore refuses it. A copy written down elsewhere can still sign a message with the old key outside Seedwork, so the copy does not claim the key is "destroyed".
2. **Consistency.**
   - The stage names come from `stage.*` everywhere, including the mentor seed list.
   - The pastor-facing UI says "pastor" (the "Pastor did" strip, sign in, nav) and "mentor". "Steward" is gone from the English UI on the pastor and mentor side. The neighbour-side `enter.steward` and `voice.anonymous` belong to the neighbour agent.
3. **Tone (P5, P7).**
   - "Where to step in" became "Where you could help": the bishop and the rival pastor both read "step in" as an intrusion.
   - Removed "louder demand", "escalate", "delegation" and "media note".
4. **Political reading (P6).**
   - Nothing on the pastor or mentor screens names an office alongside a verb of pressure.
   - "Go with the pastor to the office" replaced the delegation wording.
   - No verse sits on a screen that carries topic, office or complaint words.
5. **Length at 375 px (P1).**
   - The "still open" line was cut from three sentences to two short ones and an option.
   - The handover is three numbered steps, each under 20 words.
   - The verse never sits above a primary action.

## Copy changes (en; sn and nd drafts updated to match)

| Key | Before | After |
| :--- | :--- | :--- |
| `work.strip` | … · Steward did {steward} | … · Pastor did {steward} |
| `pastor.signIn.title` | Steward sign in. | Pastor sign in. |
| `pastor.seed.brainSuggests` | The brain suggests this milestone. | Suggested next milestone. |
| `pastor.seed.fromBrain` | From the brain | Facts for this seed |
| `pastor.seed.signedNames` | (list of names) | Neighbours have offered to help. |
| `pastor.harvest.notFinished` | (unconditional warning) | A recent voice says it is not fixed yet. (Shown only when one matches) |
| `pastor.nostr.title` | Nostr | Public record |
| `pastor.nostr.line` | (technical) | On: your plant, step and harvest notes are posted to public servers (Nostr). Anyone can read them, and they stay for good. Neighbours' words are never posted. |
| `pastor.key.line` / `words` | (key jargon) | The church key is the church's signature on its own record… / Anyone with them can sign as this church until the next handover. |
| `pastor.handover.*` | Change passphrase | Hand over to a new pastor. Three steps. Done line. |
| `pastor.mentors.line` | (said "never places") | Totals only… never helpers' names or numbers, and never photos. |
| `mentor.home.line` | (long) | Totals only, unless your pastor shares a seed or includes neighbours' words in a question. |
| `mentor.home.stepIn` | (new; draft "Where to step in") | Where you could help |
| `mentor.home.quietSeed` | (new; draft "stalled") | {seed}: no step recorded for {days} days |
| `mentor.signIn.wrong` | That mentor name… | That mentor ID, name or passphrase is not right. |
| `mentor.question.shareWarning` | Every church's companion will be able to cite… | Any church's companion… The question, the church's name and your name stay out. Take out any neighbour's words or place names first. |
| `mentor.church.notShared` / `shared` | The steward… | Your pastor… |
| `effort.bigger` | Bigger · a day or more | Bigger · half a day |
| Milestone path | Escalate · Delegation · Media note · named and dated | No reply yet — ask again · Go with the pastor to the office · Write a second letter · First voices heard, with their dates |
| `pastor.happened.stillOpen` | (3 sentences) | The milestone stays open. The seed grows when a step works. You can try another task, or rename the milestone. |
| `pastor.goal.check` | (new) | A harvest is the problem fixed, not a meeting, a letter or a promise. What will be different when it is fixed? |
| `pastor.harvest.confirm` | (new) | Neighbours will see this as fixed. Is it fixed? |
| `pastor.map.tiles` | (new) | The map pictures come from OpenStreetMap. It sees which area you look at, not who raised what. |

## Scripture

The verses are KJV, and every placement is quiet and small, below the primary action.

**Kept**

| Verse | Screen | Why it survived |
| :--- | :--- | :--- |
| 1 Cor 3:6 "I have planted, Apollos watered; but God gave the increase." | "What happened?", after **Worked** only | It fits the seed language and credits God, not the pastor. P5 was warm. P6 found nothing to quote. |
| Mark 6:31 "Come ye yourselves apart… and rest a while." | Rest a seed | Rest without guilt. It replaced Gal 6:9 (below). |
| 1 Cor 12:14 "For the body is not one member, but many." | End of pastor home | Shared work. Not a call to action. |
| Gal 6:2 "Bear ye one another's burdens…" | Neighbour seed page (one inserted line) | Mutual care. It sits below the tasks. |
| John 13:34 "…That ye love one another." | Neighbour home (one inserted line) | The plainest verse, with no political reading. |

**Dropped**

| Verse | Why |
| :--- | :--- |
| Gal 6:9 "…in due season we shall reap, if we faint not." | P5 and P7: "reap in due season" is preached as a seed-offering (prosperity) promise. The brief excludes sowing and reaping as money. |
| Matt 25:40 "…the least of these my brethren…" | P6 found it quotable as "the church says the state neglects the poor". It breaks IMPCD C38 and C39. |
| Mark 10:43–44 "…whosoever will be great among you, shall be your minister…" | P7 and P5 read it as lecturing pastors. Handover was its only natural home, and IMPCD C39 excludes it there. It would also have made a second verse on a screen. |

**For sn and nd:** the book name is localised (DRAFT, for example "1 VaKorinde 3:6" or "1 KwabaseKorinte 3:6"), and the text stays in KJV English. The code comment in `lib/scripture.ts` invites a reviewer to paste the verse from the churches' own Bible if its licence allows. Scripture is never machine-translated.
