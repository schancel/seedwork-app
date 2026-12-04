/**
 * The 16 official languages of Zimbabwe (Constitution 2013, section 6).
 * A language is offered in the picker only when its dictionary exists in
 * lib/i18n/messages/<code>/ and covers at least MIN_COVERAGE of the English keys
 * (see lib/i18n/index.ts). Everything else falls back to English, key by key.
 *
 * `code` is the BCP 47 tag used for the cookie, `<html lang>` and the dictionary folder:
 * ISO 639-1 where one exists, otherwise ISO 639-3. Check the 639-3 codes with a
 * speaker before shipping that language.
 */
export const ZIMBABWE_LANGUAGES = [
  { code: "ny", english: "Chewa", native: "Chichewa" },
  { code: "bwg", english: "Chibarwe", native: "Chibarwe" },
  { code: "en", english: "English", native: "English" },
  { code: "kck", english: "Kalanga", native: "TjiKalanga" },
  { code: "hio", english: "Koisan (Tshwao)", native: "Tshwao" },
  { code: "nmq", english: "Nambya", native: "Chinambya" },
  { code: "ndc", english: "Ndau", native: "ChiNdau" },
  { code: "nd", english: "Ndebele", native: "isiNdebele" },
  { code: "ts", english: "Shangani", native: "Xichangana" },
  { code: "sn", english: "Shona", native: "chiShona" },
  { code: "zib", english: "Zimbabwe Sign Language", native: "ZSL" },
  { code: "st", english: "Sotho", native: "Sesotho" },
  { code: "toi", english: "Tonga", native: "ChiTonga" },
  { code: "tn", english: "Tswana", native: "Setswana" },
  { code: "ve", english: "Venda", native: "Tshivenḓa" },
  { code: "xh", english: "Xhosa", native: "isiXhosa" },
] as const;

export type LanguageCode = (typeof ZIMBABWE_LANGUAGES)[number]["code"];

export const DEFAULT_LOCALE = "en" satisfies LanguageCode;

/** The cookie that remembers the reader's language. localStorage keeps the same value. */
export const LANG_COOKIE = "seedwork_lang";

/** A dictionary must cover this share of the English keys before the picker offers it. */
export const MIN_COVERAGE = 0.95;

export function isLanguageCode(value: unknown): value is LanguageCode {
  return typeof value === "string" && ZIMBABWE_LANGUAGES.some((language) => language.code === value);
}

export function nativeName(code: LanguageCode): string {
  return ZIMBABWE_LANGUAGES.find((language) => language.code === code)?.native ?? code;
}
