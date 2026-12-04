import type { LanguageCode } from "./i18n";

/**
 * Short verses shown quietly on a few screens (components/Scripture.tsx), at most one per screen.
 *
 * The text is the King James Version (public domain), in English, on every language. Scripture is
 * never machine-translated. For chiShona and isiNdebele only the reference is in the reader's
 * language (book names below are DRAFTS, to be checked by a native speaker). A reviewer may
 * replace `kjv` with the verse from the Bible the churches actually use (for example the Shona
 * Union Bible or the isiNdebele Bible) where its licence allows; keep the reference in step.
 *
 * Chosen in docs/ux/rounds/r1-stewards-imprd.md: verses about shared work, love, patience and
 * humility, kept away from topic, office and complaint words. No sowing or reaping (it reads as an
 * offering request in many churches), no "rise up", nothing a reader could take as a political sermon.
 */
export type VerseId = "increase" | "burdens" | "rest" | "body" | "love";

type BookId = "1cor" | "gal" | "mark" | "john";

/** DRAFT book names for sn and nd: needs native-speaker review. */
const BOOKS: Record<BookId, { en: string } & Partial<Record<LanguageCode, string>>> = {
  "1cor": { en: "1 Corinthians", sn: "1 VaKorinde", nd: "1 KwabaseKorinte" },
  gal: { en: "Galatians", sn: "VaGaratiya", nd: "KwabaseGalathiya" },
  mark: { en: "Mark", sn: "Mako", nd: "UMarku" },
  john: { en: "John", sn: "Johani", nd: "UJohane" },
};

export type Verse = { book: BookId; place: string; kjv: string; speaker: "Paul" | "Jesus" };

export const VERSES: Record<VerseId, Verse> = {
  /* After a step worked: the growth is not the pastor's alone. */
  increase: { book: "1cor", place: "3:6", kjv: "I have planted, Apollos watered; but God gave the increase.", speaker: "Paul" },
  /* A neighbour joins a task ("I'm in"). */
  burdens: { book: "gal", place: "6:2", kjv: "Bear ye one another's burdens, and so fulfil the law of Christ.", speaker: "Paul" },
  /* Resting a seed. Replaces Galatians 6:9, whose "reap in due season" is preached as a seed-offering promise. */
  rest: { book: "mark", place: "6:31", kjv: "Come ye yourselves apart into a desert place, and rest a while.", speaker: "Jesus" },
  /* The work strip: neighbours' tasks and the pastor's milestones. */
  body: { book: "1cor", place: "12:14", kjv: "For the body is not one member, but many.", speaker: "Paul" },
  /* The neighbour home. */
  love: { book: "john", place: "13:34", kjv: "A new commandment I give unto you, That ye love one another.", speaker: "Jesus" },
};

export function verseReference(id: VerseId, locale: LanguageCode): string {
  const verse = VERSES[id];
  return `${BOOKS[verse.book][locale] ?? BOOKS[verse.book].en} ${verse.place}`;
}

export function isVerseId(value: string): value is VerseId {
  return Object.hasOwn(VERSES, value);
}
