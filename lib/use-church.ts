"use client";

import type { Church } from "./domain";
import type { NeighbourView } from "./neighbour";
import { useCallback, useEffect, useState } from "react";

/** The full church. Only its signed-in steward gets it; the pastor pages use this. */
export function useChurch(id: string | null) {
  const { doc, ready, reload, setDoc } = useDoc<Church>(id ? `/api/church/${id}` : null);
  return { church: doc, ready, reload, setChurch: setDoc };
}

/** What every neighbour sees (lib/neighbour.ts). The /c pages use this, also for a signed-in steward. */
export function useNeighbourView(id: string | null) {
  const { doc, ready, reload } = useDoc<NeighbourView>(id ? `/api/church/${id}?view=neighbour` : null);
  return { church: doc, ready, reload };
}

function useDoc<T>(url: string | null) {
  const [doc, setDoc] = useState<T | null>(null);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    if (!url) return null;
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) return null;
    const next = (await response.json()) as T;
    setDoc(next);
    return next;
  }, [url]);

  useEffect(() => {
    let cancel = false;
    void reload().finally(() => {
      if (!cancel) setReady(true);
    });
    return () => {
      cancel = true;
    };
  }, [reload]);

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
