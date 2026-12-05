"use client";

import type { Church } from "./domain";
import type { NeighbourView } from "./neighbour";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useI18n } from "./i18n/client";
import { localSeeds } from "./stored-text";

/*
 * Both hooks hand screens the seeds' stored text (demo names, goals, notes) in the reader's
 * language (lib/stored-text, round 4 L8). The stored doc stays English; only the view changes.
 */

/** The full church. Only its signed-in steward gets it; the pastor pages use this. */
export function useChurch(id: string | null) {
  const { doc, ready, reload, setDoc } = useDoc<Church>(id ? `/api/church/${id}` : null);
  const { locale } = useI18n();
  const church = useMemo(() => (doc ? localSeeds(doc, locale) : doc), [doc, locale]);
  return { church, ready, reload, setChurch: setDoc };
}

/** What every neighbour sees (lib/neighbour.ts). The /c pages use this, also for a signed-in steward. */
export function useNeighbourView(id: string | null) {
  const { doc, ready, reload } = useDoc<NeighbourView>(id ? `/api/church/${id}?view=neighbour` : null);
  const { locale } = useI18n();
  const church = useMemo(() => (doc ? localSeeds(doc, locale) : doc), [doc, locale]);
  return { church, ready, reload };
}

/*
 * One shared copy per URL for the whole tab. The header strip and the page both read the
 * church; before this cache each mounted its own fetch (three ~140 KB downloads per screen on
 * slow data). Now a page load starts at most one request and every reader shares it. A copy
 * older than FRESH_MS is never shown as current: a page opened after a change elsewhere (a seed
 * just planted) waits for the new copy instead of saying "That seed isn't here."
 * reload() (after a change) fetches once and tells every reader.
 */
type Entry = { doc: unknown; at: number };
const cache = new Map<string, Entry>();
const inflight = new Map<string, Promise<unknown>>();
const listeners = new Map<string, Set<(doc: unknown) => void>>();
/** A second mount within this window (the strip and the page together) reuses the copy. */
const FRESH_MS = 1500;

function publish(url: string, doc: unknown) {
  cache.set(url, { doc, at: Date.now() });
  for (const listener of listeners.get(url) ?? []) listener(doc);
}

/** Fetch `url` once, even when many readers ask at the same moment. */
export function fetchShared(url: string): Promise<unknown> {
  const running = inflight.get(url);
  if (running) return running;
  const request = fetch(url, { cache: "no-store" })
    .then(async (response) => {
      if (!response.ok) return null;
      const next = (await response.json()) as unknown;
      publish(url, next);
      return next;
    })
    .catch(() => null)
    .finally(() => inflight.delete(url));
  inflight.set(url, request);
  return request;
}

function freshEntry(url: string): Entry | undefined {
  const entry = cache.get(url);
  return entry && Date.now() - entry.at < FRESH_MS ? entry : undefined;
}

/** Forget every cached copy (after signing out). */
export function clearSharedDocs() {
  cache.clear();
}

function useDoc<T>(url: string | null) {
  const [doc, setLocal] = useState<T | null>(() => (url ? ((freshEntry(url)?.doc as T | undefined) ?? null) : null));
  const [ready, setReady] = useState(() => Boolean(url && freshEntry(url)));

  useEffect(() => {
    if (!url) return;
    const listener = (next: unknown) => setLocal(next as T);
    let set = listeners.get(url);
    if (!set) {
      set = new Set();
      listeners.set(url, set);
    }
    const mine = set;
    mine.add(listener);
    return () => {
      mine.delete(listener);
    };
  }, [url]);

  const reload = useCallback(async () => {
    if (!url) return null;
    return (await fetchShared(url)) as T | null;
  }, [url]);

  useEffect(() => {
    if (!url) return;
    let cancel = false;
    const entry = freshEntry(url);
    if (entry) {
      setLocal(entry.doc as T);
      setReady(true);
      return;
    }
    void fetchShared(url).finally(() => {
      if (!cancel) setReady(true);
    });
    return () => {
      cancel = true;
    };
  }, [url]);

  const setDoc = useCallback(
    (next: T | null) => {
      if (url && next) publish(url, next);
      else setLocal(next);
    },
    [url],
  );

  return { doc, ready, reload, setDoc };
}

export function waLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function touchChurch(note?: string) {
  if (typeof window === "undefined") return;
  if (note) sessionStorage.setItem("seedwork.flash", note);
  window.dispatchEvent(new Event("seedwork-church"));
}
