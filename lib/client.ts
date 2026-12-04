import { roundArea, type RoughArea } from "@/lib/area";
import type { SubmitVoiceResponse } from "@/lib/gen/seedwork/v1/voice_pb";
import { decodeVoiceResponse, encodeVoiceRequest, PROTOBUF, type VoiceRequestInit } from "@/lib/voice-wire";

export async function postJson<T>(url: string, body: unknown): Promise<T | null> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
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
