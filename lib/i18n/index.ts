import { formatMessage, type Vars } from "./format";
import { DEFAULT_LOCALE, MIN_COVERAGE, ZIMBABWE_LANGUAGES, isLanguageCode, type LanguageCode } from "./locales";
import { en, type Dictionary, type MessageKey } from "./messages/en";
import { nd } from "./messages/nd";
import { sn } from "./messages/sn";

export { formatMessage, type Vars } from "./format";
export { DEFAULT_LOCALE, LANG_COOKIE, MIN_COVERAGE, ZIMBABWE_LANGUAGES, isLanguageCode, nativeName, type LanguageCode } from "./locales";
export type { MessageKey, Dictionary } from "./messages/en";

/**
 * Every dictionary that exists. To add a language: create lib/i18n/messages/<code>/,
 * import it here, and it appears in the picker once it covers MIN_COVERAGE of the keys.
 * The messages are small, so all of them ship in one bundle.
 */
export const DICTIONARIES: Partial<Record<LanguageCode, Dictionary>> = { en, sn, nd };

export const MESSAGE_KEYS = Object.keys(en) as MessageKey[];

/** Share of English keys a dictionary translates (a non-empty string). */
export function coverage(code: LanguageCode): number {
  if (code === "en") return 1;
  const dictionary = DICTIONARIES[code];
  if (!dictionary) return 0;
  const done = MESSAGE_KEYS.filter((key) => typeof dictionary[key] === "string" && dictionary[key] !== "").length;
  return done / MESSAGE_KEYS.length;
}

/** Picker order: English, chiShona, isiNdebele, then the rest as section 6 lists them. */
const ORDER: LanguageCode[] = ["en", "sn", "nd"];

/** Languages offered in the picker: a dictionary exists and covers at least MIN_COVERAGE. */
export const AVAILABLE_LOCALES: LanguageCode[] = [
  ...ORDER,
  ...ZIMBABWE_LANGUAGES.map((language) => language.code).filter((code) => !ORDER.includes(code)),
].filter((code) => coverage(code) >= MIN_COVERAGE);

export type Locale = LanguageCode;
export type T = ((key: MessageKey, vars?: Vars) => string) & { locale?: LanguageCode };

export function isAvailable(code: unknown): code is LanguageCode {
  return isLanguageCode(code) && AVAILABLE_LOCALES.includes(code);
}

/** The message for `key` in `locale`, falling back to English key by key. */
export function message(locale: LanguageCode, key: MessageKey): string {
  const own = locale === "en" ? undefined : DICTIONARIES[locale]?.[key];
  return own || en[key] || key;
}

export function makeT(locale: LanguageCode): T {
  const t: T = (key, vars) => formatMessage(message(locale, key), vars, locale);
  t.locale = locale;
  return t;
}

/** English, for server code and tests that have no reader. */
export const tEn: T = makeT("en");

/** Primary subtags we accept, in the reader's Accept-Language order (q-weighted). */
export function fromAcceptLanguage(header: string | null | undefined): LanguageCode | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const weight = q ? Number(q.slice(2)) : 1;
      return { tag: tag.trim().toLowerCase(), weight: Number.isFinite(weight) ? weight : 0, index };
    })
    .filter((item) => item.tag && item.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  for (const item of ranked) {
    const primary = item.tag.split("-")[0];
    if (isAvailable(primary)) return primary;
  }
  return null;
}

/** The cookie wins if it names an offered language; then Accept-Language; then English. */
export function negotiateLocale({ cookie, acceptLanguage }: { cookie?: string | null; acceptLanguage?: string | null }): LanguageCode {
  if (isAvailable(cookie)) return cookie;
  return fromAcceptLanguage(acceptLanguage) ?? DEFAULT_LOCALE;
}

/** Read `seedwork_lang` from a raw Cookie header. */
export function cookieLocale(cookieHeader: string | null | undefined): string | null {
  const match = /(?:^|;\s*)seedwork_lang=([^;]+)/.exec(cookieHeader ?? "");
  return match ? decodeURIComponent(match[1]) : null;
}

/** The reader's language for an API request (cookie, then Accept-Language). */
export function requestLocale(request: Request): LanguageCode {
  return negotiateLocale({ cookie: cookieLocale(request.headers.get("cookie")), acceptLanguage: request.headers.get("accept-language") });
}

export type DateStyle = "dayMonthYear" | "dayMonth" | "dayMonthLong" | "monthYear" | "monthYearLong";

const INTL_OPTIONS: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  dayMonthYear: { day: "numeric", month: "short", year: "numeric" },
  dayMonth: { day: "numeric", month: "short" },
  dayMonthLong: { day: "numeric", month: "long" },
  monthYear: { month: "short", year: "numeric" },
  monthYearLong: { month: "long", year: "numeric" },
};

/**
 * Dates. English uses Intl (en-GB, "4 Dec 2026"). For chiShona and isiNdebele the month
 * names come from the dictionaries ("4 Zvita 2026"), because browser Intl data often lacks
 * sn/nd and the server's ICU orders them differently; this keeps one form everywhere.
 * Any other language without its own month names uses Intl en-ZW.
 */
export function formatDate(at: number | Date, locale: LanguageCode, style: DateStyle = "dayMonthYear", timeZone?: string): string {
  const date = typeof at === "number" ? new Date(at) : at;
  const dictionary = DICTIONARIES[locale];
  const month = (dictionary?.["date.month.1"] && locale !== "en") ? dictionary : null;
  if (!month) {
    const options = { ...INTL_OPTIONS[style], ...(timeZone ? { timeZone } : {}) };
    return date.toLocaleDateString(locale === "en" ? "en-GB" : "en-ZW", options);
  }
  const parts = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "numeric", year: "numeric", ...(timeZone ? { timeZone } : {}) }).formatToParts(date);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  const name = message(locale, `date.month.${get("month")}` as MessageKey);
  const day = get("day");
  const year = get("year");
  if (style === "dayMonth" || style === "dayMonthLong") return `${day} ${name}`;
  if (style === "monthYear" || style === "monthYearLong") return `${name} ${year}`;
  return `${day} ${name} ${year}`;
}
