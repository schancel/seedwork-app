import { NextResponse } from "next/server";

/**
 * JSON for API routes. Always `Cache-Control: no-store`, so a browser, proxy or
 * shared phone never keeps a steward's or mentor's data in a cache.
 */
export function json(body: unknown, init: ResponseInit = {}): NextResponse {
  const response = NextResponse.json(body, init);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

/** Largest JSON body the model routes accept. */
export const MAX_MODEL_BODY = 16 * 1024;

/** The parsed JSON body, or null when it is missing, not JSON, or larger than `max` bytes. */
export async function readJson<T>(request: Request, max: number): Promise<T | null | "too large"> {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > max) return "too large";
  const text = await request.text().catch(() => "");
  if (new TextEncoder().encode(text).byteLength > max) return "too large";
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}
