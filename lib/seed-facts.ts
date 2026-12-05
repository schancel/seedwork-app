import { VOICE_GOAL, WEEK_GOAL, weekKey, type Church, type MilestoneStatus, type Voice } from "./domain";

/**
 * Facts about one seed that more than one audience shows: the pastor, the neighbours and a
 * mentor. Each is computed here once, so the three screens cannot disagree (round 2, H1 and M2:
 * the pastor counted voices topic-wide while neighbours counted the seed's own, and the two
 * sides used different names for the same milestones).
 *
 * Every count of voices shown to anyone is a count of people (distinct senders), made here and
 * nowhere else (round 4, M2: the receipt counted phones while the seed page counted sends).
 * test/r4-guards.test.ts fails on a voice count made outside this module.
 */

/** The fields a count reads. */
export type Countable = Pick<Voice, "id" | "sender">;

/**
 * Who sent a voice, for counting people rather than sends: the phone's hashed key. Every phone that
 * sends through the app has one (lib/neighbour-memory phoneKey). Demo and older voices have none, and
 * each counts as its own sender, so a simulated neighbour is never merged with another or with the
 * reader's phone (round 4, M4).
 */
export function senderOf(voice: Countable): string {
  return voice.sender ? `phone:${voice.sender}` : `voice:${voice.id}`;
}

/** How many people raised these voices. A phone sending three times is one. */
export function raisedBy(voices: readonly Countable[]): number {
  return new Set(voices.map(senderOf)).size;
}

/** How many other people raised these voices: distinct senders, the sender's own phone left out. Repeat sends add 0. */
export function othersAmong(voices: readonly Countable[], sender?: string): number {
  const mine = sender ? `phone:${sender}` : null;
  const people = new Set(voices.map(senderOf));
  if (mine) people.delete(mine);
  return Math.max(0, people.size - (mine ? 0 : 1));
}

/** People per key (a seed, a topic): `key` returns undefined for a voice that is in no group. */
export function raisedByGroup<V extends Countable>(voices: readonly V[], key: (voice: V) => string | undefined): Record<string, number> {
  const people = new Map<string, Set<string>>();
  for (const voice of voices) {
    const group = key(voice);
    if (!group) continue;
    const set = people.get(group) ?? new Set<string>();
    set.add(senderOf(voice));
    people.set(group, set);
  }
  return Object.fromEntries([...people.entries()].map(([group, set]) => [group, set.size]));
}

/** How many neighbours raised this seed: the people whose voices joined it, never every voice on its topic. */
export function seedVoiceCount(voices: readonly (Countable & { seedId?: string })[], seedId: string): number {
  return raisedBy(voices.filter((voice) => voice.seedId === seedId));
}

/** People per seed, for every seed at once. */
export function voicesBySeed(voices: readonly (Countable & { seedId?: string })[]): Record<string, number> {
  return raisedByGroup(voices, (voice) => voice.seedId);
}

/** How many people raised this topic, in the whole record. */
export function voiceCount(church: Pick<Church, "voices">, topicId: string): number {
  return raisedBy(church.voices.filter((voice) => voice.topicId === topicId));
}

/** Whether a topic is ready to plant: enough people, over enough weeks. */
export function readiness(church: Pick<Church, "voices">, topicId: string): { count: number; weeks: number; ready: boolean } {
  const rows = church.voices.filter((voice) => voice.topicId === topicId);
  const count = raisedBy(rows);
  const weeks = new Set(rows.map((voice) => weekKey(voice.createdAt))).size;
  return { count, weeks, ready: count >= VOICE_GOAL && weeks >= WEEK_GOAL };
}

/** People per topic. */
export function voicesByTopic(voices: readonly (Countable & { topicId: string })[]): Record<string, number> {
  return raisedByGroup(voices, (voice) => voice.topicId);
}

/**
 * One display name per milestone or task title, for every audience. The simulated history and
 * the built-in path (lib/milestones.ts) use words that read as a pressure campaign or as staff
 * jargon ("escalate", "delegation", "evidence", "more voices", "steward", "cultivators").
 * The church record keeps the stored title; every screen shows this label. A title the pastor
 * wrote is shown as written. No label is itself a key, so labelling twice changes nothing.
 */
export const MILESTONE_LABELS: Record<string, string> = {
  "No reply — escalate": "Ask again",
  "No reply yet — ask again": "Ask again",
  "Meeting with the councillor or the office": "Meeting at the office",
  "Join the delegation": "Visit the office",
  "Go with the pastor to the office": "Visit the office",
  "Gather evidence": "Gather the facts",
  "Collect more voices": "Hear from more neighbours",
  "Hear from more households": "Hear from more neighbours",
  "Voices reach the steward": "Neighbours tell the pastor",
  "Voices reach the pastor": "Neighbours tell the pastor",
  "Plant the seed and notify the people who raised it": "Start the work and tell those who raised it",
  "Two cultivators check a week later": "Two neighbours check a week later",
  "Write the report and submit it": "Write it up and hand it in",
};

/**
 * The same labels in chiShona and isiNdebele, keyed by the English label (DRAFT, in the glossary's
 * register: danho / isigaba, basa / umsebenzi, kugadziriswa / ukulungiswa; awaiting native review in
 * docs/i18n/review-sn.md and review-nd.md). Every built-in path title and every demo milestone and
 * task label must be here: test/i18n.test.ts fails otherwise. A title the pastor wrote has no entry
 * and is shown as written.
 */
export const LOCAL_LABELS: Record<string, { sn: string; nd: string }> = {
  "Agree the goal in one sentence": { sn: "Bvumiranai chinangwa mumutsara mumwe", nd: "Livumelane ngenjongo ngomutsho owodwa" },
  "Ask again": { sn: "Bvunzai zvakare", nd: "Buzani njalo" },
  "Attend the hall meeting": { sn: "Pindai kumusangano wechechi muhoro", nd: "Yanini emhlanganweni webandla ehholo" },
  "Bring one photo or one date": { sn: "Uyai nemufananidzo mumwe kana zuva rimwe", nd: "Lethani isithombe esisodwa kumbe usuku olulodwa" },
  "Check the promised fix": { sn: "Ongororai kugadzirisa kwakavimbiswa", nd: "Hlolani ukulungiswa okwathenjiswayo" },
  "Confirm the fix on the ground": { sn: "Simbisai kuti zvagadziriswa chaizvo panzvimbo", nd: "Qinisekisani ukulungiswa endaweni uqobo" },
  "Count the households affected": { sn: "Verengai mhuri dzakabatwa", nd: "Balani imizi ethintekayo" },
  "Draft the one-page letter": { sn: "Nyorai tsamba ine peji rimwe", nd: "Bhalani incwadi yekhasi elilodwa" },
  "First meeting in the church hall": { sn: "Musangano wekutanga muhoro yechechi", nd: "Umhlangano wokuqala ehholo lebandla" },
  "Gather the facts": { sn: "Unganidzai chokwadi", nd: "Qoqani amaqiniso" },
  "Hand it to the councillor or the office": { sn: "Ipai kanzura kana hofisi", nd: "Kunikeni ukhansela kumbe ihovisi" },
  "Hear from more neighbours": { sn: "Inzwai kubva kuvavakidzani vakawanda", nd: "Zwanini komakhelwane abanengi" },
  "Look on the promised day": { sn: "Tarisai pazuva rakavimbiswa", nd: "Khangelani ngosuku olwathenjiswayo" },
  "Meeting at the office": { sn: "Musangano kuhofisi", nd: "Umhlangano ehovisi" },
  "Name the street or the clinic": { sn: "Taurai zita remugwagwa kana rekiriniki", nd: "Bizani igama lomgwaqo kumbe lekliniki" },
  "Neighbours tell the pastor": { sn: "Vavakidzani vanoudza mufundisi", nd: "Omakhelwane batshela umfundisi" },
  "Say whether the harvest goal is met": { sn: "Taurai kana chinangwa chekugadziriswa chazadzikiswa", nd: "Tshonini ukuthi injongo yokulungiswa ifinyelelwe yini" },
  "Send a dated note of what failed": { sn: "Tumirai chinyorwa chine zuva chezvakakundikana", nd: "Thumelani umbhalo olosuku wokwehlulekayo" },
  "Send a dated photo": { sn: "Tumirai mufananidzo une zuva", nd: "Thumelani isithombe esilosuku" },
  "Send a photo of the site": { sn: "Tumirai mufananidzo wenzvimbo", nd: "Thumelani isithombe sendawo" },
  "Send one follow-up": { sn: "Tumirai chiyeuchidzo chimwe", nd: "Thumelani isikhumbuzo esisodwa" },
  "Start the work and tell those who raised it": { sn: "Tangai basa uye muudze vakazvitaura", nd: "Qalani umsebenzi litshele abakuphakamisayo" },
  "Take notes of what was promised": { sn: "Nyorai zvakavimbiswa", nd: "Bhalani okwathenjiswayo" },
  "Tell each person the harvest goal": { sn: "Udzai munhu wese chinangwa chekugadziriswa", nd: "Tshelani umuntu wonke injongo yokulungiswa" },
  "Two neighbours check a week later": { sn: "Vavakidzani vaviri vanoongorora mushure mevhiki", nd: "Omakhelwane ababili bahlola ngemva kweviki" },
  "Visit the office": { sn: "Shanyirai hofisi", nd: "Vakatshelani ihovisi" },
  "Write a second letter": { sn: "Nyorai tsamba yechipiri", nd: "Bhalani incwadi yesibili" },
  "Write it up and hand it in": { sn: "Zvinyorei muzviise", nd: "Kubhaleni likunikele" },
};

/** The display label in the reader's language. Works on a stored title or on a label already made. */
export function milestoneLabel(title: string, locale: string = "en"): string {
  const raw = title.trim();
  const label = MILESTONE_LABELS[raw] ?? MILESTONE_LABELS[plainWords(raw)] ?? plainWords(raw);
  if (locale === "sn" || locale === "nd") return LOCAL_LABELS[label]?.[locale] ?? label;
  return label;
}

export type MilestoneFact = { id: string; n: number; status: MilestoneStatus; label: string };

/** The milestones as every audience lists them: id, place, status and the one display label. */
export function milestoneFacts(seed: { milestones?: { id: string; n: number; status: MilestoneStatus; title: string }[] }): MilestoneFact[] {
  return (seed.milestones ?? []).map((item) => ({ id: item.id, n: item.n, status: item.status, label: milestoneLabel(item.title) }));
}

/**
 * Plain, pastoral wording for milestone, task and note text that came from the simulated
 * history. A screenshot of a pastor's or mentor's screen must not read as a pressure campaign
 * ("escalate", "delegation", "media note") or as a register of names. Display only: the
 * vendored export is not changed. An empty result means "use the milestone title".
 */
const PLAIN: [RegExp, string][] = [
  [/^Voices reach the steward$/, "Voices reach the pastor"],
  [/^No reply — escalate$/, "No reply yet — ask again"],
  [/^Collect more voices$/, "Hear from more households"],
  [/^Second letter$/, "Write a second letter"],
  [/^Join the delegation$/, "Go with the pastor to the office"],
  [/^Two cultivators check a week later$/, "Two neighbours check a week later"],
  [/^The first voices, named and dated\.$/, "First voices heard, with their dates."],
  [/^Marked done\. Later milestones in a growing seed carry more names than the first one\.$/, ""],
  [/^AI proposed this milestone\..*$/, ""],
  [
    /^No reply by the date asked\. The steward approved an escalation.*$/,
    "No reply by the date asked. The pastor sent a follow-up letter and heard from more households.",
  ],
  [/, not from a louder demand\./, "."],
  [/^Cultivators checked /, "Neighbours checked "],
];

export function plainWords(text: string): string {
  let out = text;
  for (const [pattern, replacement] of PLAIN) out = out.replace(pattern, replacement);
  return out;
}
