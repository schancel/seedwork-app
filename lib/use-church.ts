"use client";

import type { Church } from "./domain";
import { useCallback, useEffect, useState } from "react";

export function useChurch(id: string | null) {
  const [church, setChurch] = useState<Church | null>(null);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    if (!id) return null;
    const response = await fetch(`/api/church/${id}`, { cache: "no-store" });
    if (!response.ok) return null;
    const next = (await response.json()) as Church;
    setChurch(next);
    return next;
  }, [id]);

  useEffect(() => {
    let cancel = false;
    void reload().finally(() => {
      if (!cancel) setReady(true);
    });
    return () => {
      cancel = true;
    };
  }, [reload]);

  return { church, ready, reload, setChurch };
}

export function waLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function touchChurch(note?: string) {
  if (typeof window === "undefined") return;
  if (note) sessionStorage.setItem("seedwork.flash", note);
  window.dispatchEvent(new Event("seedwork-church"));
}
