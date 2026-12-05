# Languages in Seedwork

Seedwork is built for all 16 official languages of Zimbabwe (Constitution 2013, section 6: Chewa, Chibarwe, English, Kalanga, Koisan, Nambya, Ndau, Ndebele, Shangani, Shona, Sign language, Sotho, Tonga, Tswana, Venda, Xhosa). Three ship now:

| Code | Name in the picker | Status |
| --- | --- | --- |
| `en` | English | Source of truth, British English |
| `sn` | chiShona | **DRAFT**, machine-drafted, needs native-speaker review |
| `nd` | isiNdebele | **DRAFT**, machine-drafted, needs native-speaker review |

The sn and nd files are drafts. Do not put them in front of real congregations until a native speaker has gone through `review-sn.md` / `review-nd.md`, safety-critical strings first.

## How it works

- `lib/i18n/messages/en/*.ts` hold every user-visible string as a flat `"area.name": "Text"` map. `MessageKey` is `keyof` the merged English object, so `t("no.such.key")` is a type error.
- `lib/i18n/messages/<code>/*.ts` are partial copies of the same keys (`satisfies Partial<Record<…>>`, so a key that is not in English is also a type error). A missing key falls back to English, one key at a time.
- `lib/i18n/index.ts`: `makeT(locale)`, `negotiateLocale`, `formatDate`, `coverage`, `AVAILABLE_LOCALES`. A language appears in the picker only if its dictionary is registered in `DICTIONARIES` and covers at least 95% of the English keys (`MIN_COVERAGE`).
- `lib/i18n/format.ts`: a small ICU-style formatter. `{name}` substitutes; `{count, plural, =0 {…} one {…} other {…}}` picks by `Intl.PluralRules` for the locale (English rules if the engine lacks it), `#` is the number; `{kind, select, a {…} other {…}}` picks by value.
- `lib/i18n/client.tsx`: `I18nProvider`, `useT()`, `useI18n()` (`locale`, `t`, `date`, `setLocale`), `LanguagePicker`, `apiErrorText`.
- `lib/i18n/server.ts`: `getLocale()` / `getT()` for server components and route handlers, `errorBody(t, code)` for API refusals.
- **Choosing the language.** Cookie `seedwork_lang` first, then `Accept-Language` (only `en`, `sn`, `nd` match), then English. A tap on the picker writes the cookie and `localStorage["seedwork.lang"]`; if the cookie is lost, localStorage restores it on the next load. `<html lang>` is set on the server and kept in step on the client.
- **The picker** is one inline row at the foot of every page (root layout): `English · chiShona · isiNdebele`, each name in its own language, plain buttons at least 44px tall. No menu, no dialog.
- **API messages.** Routes return `{ error, code }`. The client shows `t("errors.<code>")`; `error` is already in the reader's language (from the cookie) for anything that shows it verbatim.
- **Dates.** English uses `Intl` with `en-GB` ("4 Dec 2026"). For sn and nd the month names come from the dictionaries (`date.month.1`…`12`) as "4 Zvita 2026" / "4 Mpalakazi 2026": many browsers ship no sn/nd date data, and Node's ICU orders them differently ("2026 Zvi 4"), so the dictionary form keeps one spelling on every engine. A language with no month names falls back to `Intl` `en-ZW`.

## Stored English shown in sn and nd (DRAFT)

`lib/stored-text.ts` holds sn and nd lines, keyed by the English, for text stored in English that every reader sees: the demo's seed names ("Budiriro sewer burst" becomes "Pombi yetsvina yakaputika kuBudiriro"), harvest goals, stories, rest notes and step notes, and the brain's facts (`lib/facts.ts`, the "From the brain" line and the toolbox). A line with a suburb in it is a pattern; the suburb is kept as written. The stored record stays English. `lib/use-church` applies it to every screen's church, the mentor church page applies it to its seeds, and `toolboxFor(topic, locale)` to the facts. `test/r4-guards.test.ts` fails when a demo name, goal or note, or a facts line, has no sn and nd line (round 4, L8). All of it is **DRAFT, machine-drafted, needs native-speaker review**.

## Not translated (on purpose)

- Neighbours' voices, the pastor's notes, and seed names, harvest goals and milestone titles the pastor typed (in the language they typed it). Demo text with a line in `lib/stored-text.ts` is the exception above.
- The brain / playbook markdown (`brain/`), and anything the companion drafts from it (suggested harvest goals, step drafts, letters). The knowledge base stays English for now; the "From the brain" facts are the exception above.
- Milestone and task titles proposed from the built-in path (`lib/milestones.ts`) are written into the church record when proposed, so they are data, not UI, and stay in English. Translating them needs a keyed template id on the record: a later change.
- The simulated Hills history (`demo/history/export.json`): voices, and any name or note not in `lib/stored-text.ts`.
- Product and service names: Seedwork, Nostr, WhatsApp, Harare Water, ZESA, church names.
- The text sent as a photo-only voice ("A photo from the neighbourhood.") is stored as the voice itself, so it stays English for the pastor and the topic matcher.

## Glossary

Plain everyday register: how a pastor and a neighbour in Harare (Shona) or Bulawayo (Ndebele) talk, not school or Bible-translation language. Code-switching words people actually use (pasiwedhi, WhatsApp) are fine.

| English | chiShona | isiNdebele | Why |
| --- | --- | --- | --- |
| steward, pastor | mufundisi | umfundisi | People call him their pastor. "Steward" words (mutariri, umgcini) sound like an official or a party post. The role is shown with the pastor word everywhere. |
| neighbour / neighbours | muvakidzani / vavakidzani | umakhelwane / omakhelwane | Everyday word, no membership or party sense. |
| **seed** (one local problem the church works on) | **basa** (pl. mabasa), "basa iri" | **umsebenzi** (pl. imisebenzi) | **Never "mbeu" / "imbewu".** In prophetic and Pentecostal churches "kudyara mbeu" / "ukuhlanyela imbewu" ("sow a seed") means giving money to the prophet. A screen that says "dyara mbeu" next to a church name reads as an offering request. "Basa / umsebenzi" ("the work") is plain and has no money or political sense. The garden picture stays in the stage names (sprout, growing) and the Garden page, not in the word for the unit. |
| plant (a seed) | tanga basa | qala umsebenzi | Same reason: "dyara" / "hlanyela" is the offering verb. "Start the work". |
| **harvest** (the problem actually fixed) | zvagadziriswa / kugadziriswa | kulungisiwe / ukulungiswa | **Never "goho / kukohwa" / "isivuno / ukuvuna".** Many Zimbabwean churches hold "Harvest" Sundays that collect offerings. The product meaning is "the problem is fixed", so say exactly that. |
| win(s) | zvakabudirira | okuphumeleleyo | "What succeeded". |
| rest / fallow | zorora / kuzorora | phumula / ukuphumula | Plain "rest". |
| wake (a resting seed) | mutsa | vusa | |
| milestone | danho (pl. matanho) | isigaba (pl. izigaba) | A stage on the way. |
| step (one action) | nhanho | isinyathelo | |
| task (Easy / Medium / Bigger) | chekuita (pl. zvekuita) | into yokwenza (pl. izinto zokwenza) | "Something to do"; avoids a second "basa". |
| mentor | mupi wezano | umeluleki | "Adviser", an older pastor who gives counsel. |
| voice (a neighbour's message) | izwi (pl. manzwi) | ilizwi (pl. amazwi) | Also means "word": fits "say what is wrong". |
| "I'm in" | Ndiripo | Ngikhona | "I'm here / count me", what people say at roll call or when volunteering. |
| hands (people who help) | vabatsiri | abasizi | "Helpers". |
| passphrase | pasiwedhi | iphasiwedi | Everyone says "password". On the sign-in and handover screens a clear loanword is safer than a coined phrase. |
| church key | kiyi yechechi | isikhiye sebandla | Literal; the screen explains it. |
| rough area | nharaunda yako (kwete pachaipo) | indawo yakho (hatshi khona kanye) | Must say "not your exact spot". |
| church | chechi | ibandla | |
| garden (the seeds page) | munda | insimu | |
| Listening (pastor's voices page) | Kuteerera | Ukulalela | |
| Brain (community brain) | Pfungwa | Ingqondo | "Mind / thinking", not the organ (uropi / ubuchopho). |
| Story (year in review) | Nyaya | Indaba | |
| simulated / demo | zvekuedza (hazvisi zvechokwadi) | okokuhlola (akusikho okweqiniso) | Must say "not real". |
| meeting | kusangana, musangano wechechi | umhlangano webandla | Say whose meeting; a bare "musangano" can sound like a rally. |
| likely cause (a physical root cause the pastor confirmed) | chikonzero chingangoita | imbangela engaba khona | **DRAFT, NEEDS NATIVE-SPEAKER CHECK**, including whether chikonzero / imbangela leans towards "who is to blame". The product meaning is one broken physical thing (a pump, a sewer), never a person, an office or a reason. If either word reads as blame, pick a word for "what is behind it" instead. |
| possible shared cause (proposed by the brain, not yet confirmed) | chikonzero chingave chakafanana | imbangela engaba ngefanayo | **DRAFT, NEEDS NATIVE-SPEAKER CHECK**. Must read as "maybe", weaker than "likely". |

Stage names: Seed, Sprout, Plant, Harvest = **Kutanga, Kumera, Kukura, Zvagadziriswa** (sn) / **Ukuqala, Ukuhluma, Ukukhula, Kulungisiwe** (nd). Infinitive nouns, so they need no agreement with "basa" / "umsebenzi".

### Words to avoid

- Money or offering sense: mbeu / imbewu, dyara / hlanyela (sow), goho / isivuno (harvest), chipo / umnikelo (offering), chegumi / okweshumi (tithe).
- Political-organising sense: kurwira / ukulwela (fight for), chimurenga / umzabalazo (struggle), kumukira / ukuvukela (rise up), simba revanhu / amandla abantu as a slogan ("people power"), mubatanidzwa / inhlangano (movement, party), toyi-toyi. The product is neighbours fixing local services with their church, so say "fix", "help each other", "work together" (kugadzirisa, kubatsirana, kushanda pamwe chete / ukulungisa, ukusizana, ukusebenza ndawonye).
- The tagline "Converting moral authority into people power" is not translated word for word; the drafts say "trust that turns into work we do together".

## Adding a language

1. Create `lib/i18n/messages/<code>/` with one file per namespace (copy `sn/`), each starting `// DRAFT: machine-drafted, needs native-speaker review before real use` until reviewed, and an `index.ts` that merges them.
2. Register it in `DICTIONARIES` in `lib/i18n/index.ts`. Its native name is already in `lib/i18n/locales.ts`.
3. Translate `date.month.1`…`12` so dates use the language's month names.
4. Run `npx vitest run test/i18n.test.ts`: it prints coverage. The language joins the picker at 95%.
5. Copy `review-sn.md` to `review-<code>.md` and have a native speaker tick every safety-critical string.
6. Zimbabwe Sign Language (`zib`) needs video, not a dictionary: keep it out of `DICTIONARIES`.

## Review checklist (for every language)

Safety-critical first. A wrong word here can put someone at risk or lose a church its record.

1. **Who sees what.** "No name or number needed. Only your pastor reads what you send." "Only your pastor reads this. Your pastor may show a few lines to a senior pastor for advice, never your name or place." "Only your pastor sees this, rounded to about 1 km." "(only your pastor sees it)". The mentor notices ("A mentor sees your church's totals, never neighbours' words"). "No places or photos". Map "Only you see it". The receipt line "Your report may share a cause with N others" and the mentor line "N likely causes · may explain X% of the last 30 days" (counts only, never a cause's name or place). Must not promise more privacy than the screen says.
2. **Rough-area consent.** "Add my rough area", "Rough area added, to about 1 km", "Couldn't find your area. You can still send without it." Must say *rough* and *optional*.
3. **Sign-in and handover.** Passphrase, church code, "signs out every other device", the handover steps, the 24 key words, "shown only now", "works once, for 7 days".
4. **Nostr warning.** Publishing is public and permanent; neighbours' voices are never published.
5. Simulated / demo labels: must say "not real".
6. Then everything else: buttons, empty states, plurals (check one and many), dates.

Also check: no word from "Words to avoid", and nothing overflows on a 375px phone.
