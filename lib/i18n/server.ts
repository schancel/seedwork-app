import { cookies, headers } from "next/headers";
import { LANG_COOKIE, makeT, negotiateLocale, type LanguageCode, type MessageKey, type T, type Vars } from "./index";

/** The reader's language in a server component or route handler (cookie, then Accept-Language, then English). */
export async function getLocale(): Promise<LanguageCode> {
  const [jar, list] = await Promise.all([cookies(), headers()]);
  return negotiateLocale({ cookie: jar.get(LANG_COOKIE)?.value, acceptLanguage: list.get("accept-language") });
}

export async function getT(): Promise<T> {
  return makeT(await getLocale());
}

/** `{ error, code }` for an API refusal: `code` for the client to translate, `error` already in the reader's language. */
export function errorBody(t: T, code: string, vars?: Vars): { error: string; code: string } {
  return { error: t(`errors.${code}` as MessageKey, vars), code };
}
