# IMPRD: choosing a Seedwork domain

Run on 4 Dec 2026. **Every reader below is simulated.** No pastor was contacted. The stakes are high: the readers are church leaders in places where civic organising draws state attention. Before buying more than one cheap domain, put the shortlist in front of Evan and two or three real pastors.

The method's kernel document was not present on this machine (`~/.claude/methodologies/` is missing), so this run follows the skill summary only.

## 0. Manipulation audit

Pass. The thing being tested is a name, not a claim. One condition applies: the product is about Zimbabwean congregations, and its community voice is Evan Mawarire. Real readers are required before the name is final.

## 1. Content analysis

- **Primary message:** this is a tool for your church to fix the things your neighbours raise.
- **Target reader:** a pastor in sub-Saharan Africa, Zimbabwe first, who meets the link in a WhatsApp message or hears it said from a pulpit. Usually on a phone with metered data. Often reads English as a second language.
- **Intended action:** tap the link, or type it from memory, and trust it enough to open it.
- **Stakes:** HIGH. The audience is vulnerable, and in Zimbabwe a name that reads as political or NGO-like can draw unwanted attention.
- **Voice that must survive:** the garden vocabulary of the app (seed, harvest, steward), and Evan's line "converting moral authority into people power", which is spoken and never printed.

## 2. Persona pool (18)

| id | persona | group | weight |
| --- | --- | --- | --- |
| T1 | Pentecostal pastor, Budiriro (Harare high-density), smartphone, WhatsApp-first | target, enthusiast | 1.5 |
| T2 | Methodist pastor, rural Masvingo, Shona first, shares one phone, data bundles | target | 1.5 |
| T3 | Pentecostal pastor, Lagos, brand-aware, runs a church media team | target | 1.5 |
| T4 | Anglican vicar, Nakuru (Kenya), institutional sceptic | target, sceptic | 1.5 |
| T5 | AFM pastor, Soweto, half-agrees ("we already do this") | target, half-agrees | 1.5 |
| T6 | Catholic catechist, Gulu (Uganda) | target | 1.5 |
| A1 | Church secretary who forwards the link on WhatsApp | adjacent | 1.0 |
| A2 | Programme officer at a faith-based funder | adjacent | 1.0 |
| A3 | Zimbabwean in the UK diaspora, sends money home | adjacent | 1.0 |
| E1 | Domain and brand specialist | expert | 1.0 |
| E2 | Digital-security trainer for human-rights defenders in southern Africa | expert | 1.2 |
| E3 | Theologian who checks the scripture echo | expert | 1.0 |
| X1 | Reader whose first language is Shona | accessibility | 1.5 |
| X2 | Reader with limited literacy and attention, hears the name aloud | accessibility | 1.5 |
| X3 | Screen-reader user | accessibility | 1.5 |
| M | Machine-tell critic | always | 1.2 |
| H1 | State-aligned online commentator looking for "regime change" framing | hostile | n/a: survival |
| H2 | Rival prosperity-gospel pastor: "a Western startup buying our pulpits" | hostile | n/a: survival |

## 3. Candidates (iteration 1)

A `seedwork.app` · B `seedwork.church` · C `seedwork.africa` · D `getseedwork.com` · E `seedwork.org` · F `seedworkapp.com`

## Iteration 1 (sample of 9: T1 T2 T4 X1 X2 E2 M H1 H2)

Weighted mean on a 1 to 10 scale. U is understandability; HV is human voice; VF is voice fidelity.

| | U | style | HV | forward | persuade | VF | weighted |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A .app | 6.4 | 7.0 | 6.8 | 6.5 | 6.2 | 7.0 | 6.6 |
| B .church | 8.3 | 7.6 | 8.0 | 7.8 | 8.1 | 8.2 | **8.0** |
| C .africa | 6.9 | 7.4 | 7.6 | 7.2 | 6.6 | 7.4 | 7.1 |
| D getseedwork.com | 6.0 | 4.8 | 3.9 | 5.0 | 4.6 | 4.2 | 4.7 |
| E .org | 7.6 | 6.4 | 6.3 | 6.6 | 5.9 | 6.0 | 6.4 |
| F seedworkapp.com | 7.0 | 5.2 | 5.0 | 5.6 | 5.5 | 5.1 | 5.6 |

Findings:

- **T2 and X2 on `.app`:** "App" means a Play Store download. The product's promise is no download and no account. The name contradicts the pitch.
- **T2 (minority report, high severity):** in rural Zimbabwe, "seed" first suggests agricultural inputs. Seed Co is a household brand. A bare `seedwork.com` or `.app` could read as a seed supplier. `.church` settles it in one word.
- **E2:** `.org` reads as an NGO. In Zimbabwe, NGO registration and funding draw official scrutiny (check the current PVO law with Evan before relying on this). A church tool that looks like a church site gets less attention than one that looks like an NGO. `.church` is the lowest-attention framing. `.africa` is neutral.
- **H1:** has nothing to screenshot in `seedwork.church`. In `.org` it would point to "foreign-funded NGO". In `.africa` it might reach for "pan-African movement", but weakly.
- **H2:** `getseedwork` and `seedworkapp` read as a Silicon Valley start-up ("get" is a start-up convention). Rejected.
- **M:** counts 2 tells in D (the "get" prefix, the brand-template feel), 1 in F, and 0 in B or C.
- **T4:** has never seen a `.church` address. Might think it is a typo, or that WhatsApp won't turn it into a link. Fix: always share it with `https://`.
- **E3:** "seed" echoes the sower and the mustard seed. The theologian is comfortable with it and nothing in it needs changing.

Changes: drop D and F. Add `seedworkchurch.com` as a typing fallback, to answer T4's typo worry.

## Iteration 2 (new sample of 9: T3 T5 T6 A1 X1 X3 E1 M H2)

| | U | style | HV | forward | persuade | VF | weighted |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B .church | 8.4 | 7.7 | 8.1 | 8.0 | 8.0 | 8.3 | **8.1** |
| C .africa | 7.2 | 7.7 | 7.8 | 7.6 | 6.9 | 7.5 | 7.4 |
| A .app | 6.6 | 7.1 | 6.9 | 6.6 | 6.3 | 7.0 | 6.7 |
| E .org | 7.5 | 6.3 | 6.2 | 6.4 | 6.1 | 6.0 | 6.4 |
| seedworkchurch.com | 8.0 | 5.9 | 6.6 | 6.2 | 7.0 | 6.4 | 6.7 |

- **T3 and T5:** like `.africa` as a source of pride. Both would still forward `.church` to another pastor first.
- **X3:** a screen reader says "seedwork dot church" clearly. `seedworkchurch.com` is read as one long word.
- **A1:** "seedwork dot church" fits a WhatsApp status and can be said from a pulpit without spelling it out.
- **E1:** `.church` costs more each year than `.com`, but the difference is small. Buy only one or two names and keep the rest as a watch list.

## Iteration 3 (new sample of 9: T1 T2 T4 A2 A3 X2 E2 M H1)

B 8.1 · C 7.3 · A 6.6 · E 6.4. Within 0.1 of iteration 2 and nothing declined, so the scores are stable.

## Hard requirements (B, `seedwork.church`)

- Accessibility understandability: X1 8, X2 7, X3 8. Pass (each is at least 7).
- Mean human voice 8.1 (at least 7). Pass.
- Mean voice fidelity 8.3 (at least 7). Pass.
- No target or adjacent reader below 3 on understandability. Pass.
- Every hostile finding is answered: H1 has nothing to quote; H2's start-up complaint is answered by dropping D and F. Pass.

**Converged after 3 iterations.**

## Recommendation

1. **`seedwork.church`**: the main address.
2. **`seedwork.africa`**: optional, later, if the work spreads beyond Zimbabwe. Redirect it to 1.
3. Not recommended: `.app` (implies a download), `.org` (reads as an NGO), and any `get…` or `…app.com` (reads as a start-up).

## Minority reports

- **T2:** "seed" alone suggests a seed company in rural Zimbabwe. Keep the word "church" or a church cue next to the name wherever it appears.
- **T4:** unfamiliar domain endings look like typos. Print and share the address with `https://`.
- **E2:** the domain's WHOIS record and the Cloudflare account must not name Evan or any pastor. Use registrar privacy.

## Caveat

The machine-tell score is a ceiling, not a floor: a model is checking a list it largely wrote itself. Everything above is simulated.
