# Round 2: confirmations and what triggers them

Root cause 1 of round 2 was "confirmations and promises written apart from what is stored". Every line below tells a person that something happened, or promises what will happen. Each is checked against the server response (or the stored record) that triggers it. "Read back" means the page shows the same line after a reload, from the stored record.

Rule kept from here on: a confirmation is written from the response or the record, never from what the page sent. A promise names only what the code does.

## Neighbour (`/c/[churchId]`)

| Key | Line (English) | Trigger | Read back after reload |
|---|---|---|---|
| `receipt.addedTo` | Your voice was added to {seed} | `POST /api/voice` 200, `seedName` in the response (only when the server attached the voice: `attachSeed`) | Since you spoke lists the seed (phone memory, from the response's `seedId`) |
| `receipt.youAndOthers` | You and N others raised this. / **You are the first to raise this here.** (N = 0) | response `others` = voices stored on that seed − 1 (`receiptFields`, the same count as `seedVoiceCount`) | The seed page's "Neighbours raised this N times" uses the same count |
| `receipt.heard` / `receipt.notInSeed` | Your voice was heard. / Your pastor will read it. It is not part of a seed yet. | response with no `seedId` | Since you spoke: "You spoke on {date}…" |
| `receipt.noArea` | Your rough area wasn't added. | box ticked and the browser gave no position; the request carried no area | — (nothing stored) |
| `voice.whereHelp` | Name the suburb. With a few words about what is wrong, it can join the right seed. | Promise. **Changed (M9):** a photo with no words cannot be given a topic (`guessTopic("")` is not confident), so naming a suburb alone never joins a seed; the hint no longer promises it | — |
| `voice.addArea` (box) | Add my rough area | Ticked by default; **once unticked it stays unticked on this phone** (`seedwork.area`). Location is asked for only on Send and only when ticked (`roughAreaOnce` in `send`) | Box state read back from the phone |
| `voice.areaBeside` | Only your pastor sees this, rounded to about 1 km. | `roundArea` on the client and again on the server; the public view drops `area` (`lib/neighbour.ts`) | — |
| `seed.oneOfHands` | You're one of N hands. | `op: join` 200 with `helperId` and `hands` (= `handsOn(seed)` after the save). **Was** the page's own count + 1 | **Yes:** the phone keeps the `helperId`; the line shows only while the stored seed's `helperIds` contains it (a reset demo shows "Lend a hand" again) |
| `seed.signedUpIn` / `seed.youreIn` | N signed up. You're in. | `op: task` 200, `done` from the stored task | The task card's "N neighbours have joined" from the stored signups |
| `seed.followDone` | Following on this phone. Come back to see what happened. | Stored on this phone (`remember(…, followed: true)`); nothing is sent, as `seed.followLine` says | **Yes:** read from the phone on load (`isFollowing`); the seed appears in Since you spoke, and stays followed after the neighbour speaks into it |
| `since.latest` / `since.nothingNew` / `since.heard` | Latest: …; Nothing new since …; You spoke on … | Phone memory joined with the stored seed history | Yes |
| `since.kept` | Kept on this phone for 30 days, without your words. | `Remembered` holds seed id, name, time, followed; entries older than 30 days are dropped on read | — |
| `voice.privacy`, `receipt.pastorReads`, `seed.lendLine` | Only your pastor reads your words; neighbours see only how many | The public view is allow-listed (`neighbourView`): no voice text, nicknames or numbers. `helperIds` are opaque ids, never names | — |
| `story.raised` | Neighbours raised this N times. / No neighbour has raised this here yet. | `NeighbourSeed.voices` = `seedVoiceCount` | Same number on the pastor's seed page |

## Pastor (`/pastor`)

| Key | Line | Trigger | Notes |
|---|---|---|---|
| `pastor.plant.planted` | Planted. | `op: plant` response `seedId` | Planting now also joins the topic's unattached voices from the seed's place (`adoptVoices`) |
| `outcome.*.sentence` + `pastor.happened.grew` / `pastor.happened.stillOpen` | This step worked. The seed grew. / The milestone stays open… | `op: happened` response. **Changed:** "grew" and the seedling pulse now follow the response's `done` (milestone marked done) and `stage`, not the button the pastor pressed | — |
| `pastor.seed.awake` | Awake. | `op: wake` returned the saved church | — |
| `pastor.rest.resting` + `pastor.rest.until` | Resting. Resting until {date}. | **Changed:** shown only on a 200, with the date the server stored (`until`), not the date picked | — |
| `pastor.harvest.harvested` / `doneLine` / `flash` | Harvested. / {church} just harvested… / +1 win | `op: harvest` 200 | — |
| `pastor.goal.kept`, `pastor.goal.changed` | The old goal stays on the seed… / {date}: changed from … | `op: goal` keeps `goalChanges`; the list is read from the stored seed | — |
| `pastor.ask.sent` | Sent. | `POST /api/steward/questions` 200 with `id` | The question is listed from `GET` after a reload |
| `pastor.ask.answer` + `pastor.ask.edited` | {date} · Answer · edited | Stored `answered_at`, and **new** `edited_at` (set when a mentor changes a sent answer) | — |
| `pastor.settings.restored` / `pastor.handover.done` / `pastor.settings.resetDone` | Restored… / Handed over… / The demo is back to its starting year. | Each on the endpoint's 200 only | Reset demo now sits apart from Sign out, as a quiet link with its own line |
| `pastor.seed.similar` | N similar seeds, M harvested. | `similarSeeds`; **hidden when N is 0** | — |

## Mentor (`/mentor`)

| Key | Line | Trigger | Read back |
|---|---|---|---|
| `mentor.link.done` | Linked to {church}. | `POST /api/mentor/link` 200, `churchName` from the response | The church is listed from the overview |
| `mentor.question.answeredOn` (+ `mentor.question.edited`) | Your answer · {date} · edited | Response view: `answeredAt`, `editedAt` | Yes |
| Worth keeping (checkbox) + `mentor.question.keepWhat` | Kept answers are listed on your Kept page, and on the pastor's. | Checkbox state is the response's `keep` | Yes (guard: `ux/r2-guards.spec.ts`) |
| `mentor.question.shareWarning` | …The question, the church's name and your name stay out. Take out any neighbour's words or place names first. | **Changed (H2):** the Short title starts empty, and `POST op: share` refuses a title with four or more words in a row from the question (`errors.titleQuotes`) or a known place name (`errors.titlePlace`) | — |
| `mentor.question.inGuide` | In the shared guide… | Response `shared` (a row in `shared_lessons`) | Yes |
| `mentor.kept.who` | Only the mentor and the pastor of that church see this list… | `keptLessons` scoped to the mentor's linked churches or the steward's church | — |

## Guards

- `test/guide-title.test.ts`: the share route returns 400 for a quoting or place-naming title, and shares nothing.
- `test/seed-facts.test.ts`: pastor, neighbour and mentor counts and milestone labels match for every demo seed; the receipt never says "You and 0 others"; planting adopts voices by the place rule.
- `ux/r2-guards.spec.ts`: act → reload → same state for follow, lend, rough area off, keep, share (and the edited mark).
