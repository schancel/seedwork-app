"use client";

import { roundArea, type RoughArea } from "@/lib/area";
import type { SubmitVoiceResponse } from "@/lib/gen/seedwork/v1/voice_pb";
import type { MessageKey } from "@/lib/i18n";
import { apiErrorText, useT } from "@/lib/i18n/client";
import { decodeVoiceResponse, encodeVoiceRequest, PROTOBUF, type VoiceRequestInit } from "@/lib/voice-wire";
import { useCallback, useState } from "react";

/**
 * The one way a page calls an API that changes something (round 4, D: hand-rolled fetches dropped
 * the server's refusal, so Save did nothing). `useApi` sends; `<ApiStatus api={…} />`, placed next
 * to the control, says why the server refused, in the reader's language. test/r4-guards.test.ts
 * fails on a POST, PUT or DELETE fetch anywhere else in app/ or components/, and on a useApi with
 * no ApiStatus beside it.
 */
export type ApiReply<T> = { ok: boolean; status: number; data: T | null };

async function send<T>(url: string, body: unknown, method: "POST" | "PUT" | "DELETE"): Promise<ApiReply<T>> {
  try {
    const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = (await response.json().catch(() => null)) as T | null;
    return { ok: response.ok, status: response.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

export type Api = {
  /** Send a write. On a refusal, `error` holds the server's reason; on success it is cleared. */
  send: <T>(url: string, body: unknown, method?: "POST" | "PUT" | "DELETE") => Promise<ApiReply<T>>;
  busy: boolean;
  /** The last refusal in the reader's language, or "". */
  error: string;
  /** Show a refusal the page found itself (a check before sending), or clear it with "". */
  setError: (text: string) => void;
};

/** A write control's request and its outcome. `fallback` is shown when the server gave no reason (or could not be reached). */
export function useApi(fallback: MessageKey = "errors.notSaved"): Api {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = useCallback(
    async <T,>(url: string, body: unknown, method: "POST" | "PUT" | "DELETE" = "POST") => {
      setBusy(true);
      const reply = await send<T>(url, body, method);
      setBusy(false);
      setError(reply.ok ? "" : reply.status === 0 ? t("common.cantReach") : apiErrorText(t, reply.data, fallback));
      return reply;
    },
    [t, fallback],
  );
  return { send: run, busy, error, setError };
}

/**
 * The refusal line beside a control: role=status, aria-live polite, so a screen reader reads it
 * without moving focus. `role="alert"` for a sign-in form. Nothing is drawn while there is nothing to say.
 */
export function ApiStatus({ api, className = "mt-2 text-base", role = "status", inline = false }: { api: Pick<Api, "error">; className?: string; role?: "status" | "alert"; inline?: boolean }) {
  if (!api.error) return null;
  const Tag = inline ? "span" : "p";
  return (
    <Tag role={role} aria-live={role === "alert" ? "assertive" : "polite"} className={`break-words ${inline ? "block " : ""}${className}`}>
      {api.error}
    </Tag>
  );
}

export type ShrunkPhoto = { bytes: Uint8Array; type: "image/jpeg"; blob: Blob };

/**
 * Redraw the photo on a canvas and re-encode it as JPEG, at most 1600px on the long side.
 * The re-encode is the point: camera EXIF (GPS, device, time) is not carried over.
 * Returns null if the browser cannot decode or encode it. The original file is never a fallback.
 */
export async function shrinkImage(file: File, max = 1600, quality = 0.8): Promise<ShrunkPhoto | null> {
  let bitmap: ImageBitmap | null = null;
  try {
    // Apply the EXIF rotation now, since the orientation tag is about to be dropped.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob || blob.type !== "image/jpeg" || blob.size === 0) return null;
    return { bytes: new Uint8Array(await blob.arrayBuffer()), type: "image/jpeg", blob };
  } catch {
    return null;
  } finally {
    bitmap?.close();
  }
}

/** Ask for the position once, and keep only a rough area (two decimals, about 1 km). */
export function roughAreaOnce(): Promise<RoughArea | null> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(roundArea(position.coords.latitude, position.coords.longitude)),
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 },
    );
  });
}

export type VoiceSendResult = { ok: true; data: SubmitVoiceResponse } | { ok: false; status: number };

export async function submitVoice(init: VoiceRequestInit): Promise<VoiceSendResult> {
  try {
    const response = await fetch("/api/voice", {
      method: "POST",
      headers: { "Content-Type": PROTOBUF, Accept: PROTOBUF },
      body: new Blob([encodeVoiceRequest(init) as Uint8Array<ArrayBuffer>], { type: PROTOBUF }),
    });
    if (!response.ok) return { ok: false, status: response.status };
    return { ok: true, data: decodeVoiceResponse(new Uint8Array(await response.arrayBuffer())) };
  } catch {
    return { ok: false, status: 0 };
  }
}
