"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AVAILABLE_LOCALES,
  LANG_COOKIE,
  formatDate,
  isAvailable,
  makeT,
  nativeName,
  type DateStyle,
  type LanguageCode,
  type MessageKey,
  type T,
} from "./index";

type I18n = {
  locale: LanguageCode;
  t: T;
  setLocale: (code: LanguageCode) => void;
  date: (at: number | Date, style?: DateStyle, timeZone?: string) => string;
};

const STORAGE_KEY = "seedwork.lang";

function fallback(locale: LanguageCode): I18n {
  return { locale, t: makeT(locale), setLocale: () => undefined, date: (at, style, timeZone) => formatDate(at, locale, style, timeZone) };
}

const Context = createContext<I18n>(fallback("en"));

function writeCookie(code: LanguageCode) {
  document.cookie = `${LANG_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * Holds the reader's language. The server picks `initial` from the cookie or Accept-Language.
 * A choice is kept in the `seedwork_lang` cookie (so API messages match) and in localStorage
 * (so it survives a cleared cookie on this phone).
 */
export function I18nProvider({ initial, fromCookie, children }: { initial: LanguageCode; fromCookie: boolean; children: ReactNode }) {
  const [locale, setLocaleState] = useState<LanguageCode>(initial);

  useEffect(() => {
    if (fromCookie) return;
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch {
      /* storage blocked */
    }
    if (isAvailable(saved) && saved !== locale) {
      writeCookie(saved);
      setLocaleState(saved);
    }
    // Only on first load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((code: LanguageCode) => {
    if (!isAvailable(code)) return;
    writeCookie(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      /* storage blocked */
    }
    setLocaleState(code);
  }, []);

  const value = useMemo<I18n>(
    () => ({ locale, t: makeT(locale), setLocale, date: (at, style, timeZone) => formatDate(at, locale, style, timeZone) }),
    [locale, setLocale],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useI18n(): I18n {
  return useContext(Context);
}

export function useT(): T {
  return useContext(Context).t;
}

/**
 * The text to show for a failed API call: the server's code translated here, else the
 * server's own message (already in the reader's language), else `fallbackKey`.
 */
export function apiErrorText(t: T, data: unknown, fallbackKey: MessageKey): string {
  const body = (data ?? {}) as { code?: unknown; error?: unknown };
  if (typeof body.code === "string") {
    const key = `errors.${body.code}` as MessageKey;
    const text = t(key);
    if (text !== key) return text;
  }
  if (typeof body.error === "string" && body.error.length > 8 && /\s/.test(body.error)) return body.error;
  return t(fallbackKey);
}

/** Inline language row, each name in its own language. Plain buttons, no menu. */
export function LanguagePicker({ className = "" }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  if (AVAILABLE_LOCALES.length < 2) return null;
  return (
    <nav aria-label={t("lang.label")} className={`flex flex-wrap items-center justify-center gap-x-1 text-sm ${className}`}>
      {AVAILABLE_LOCALES.map((code, index) => (
        <span key={code} className="inline-flex items-center">
          {index > 0 ? (
            <span aria-hidden className="px-1 text-ink/40">
              ·
            </span>
          ) : null}
          <button
            type="button"
            lang={code}
            aria-current={code === locale ? "true" : undefined}
            className={`inline-flex min-h-11 min-w-11 items-center justify-center px-2 ${code === locale ? "font-semibold text-ink underline underline-offset-4" : "font-medium text-leaf"}`}
            onClick={() => setLocale(code)}
          >
            {nativeName(code)}
          </button>
        </span>
      ))}
    </nav>
  );
}
