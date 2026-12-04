import type { ImagesBinding } from "@cloudflare/workers-types";
import type { CloudflareEnv } from "@/lib/cf";
import { BadImageError, sniffImage, stripJpegMetadata, stripWebpMetadata, type ImageKind } from "@/lib/image-bytes";

export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
export const FULL_WIDTH = 1280;
export const THUMB_WIDTH = 320;

/** Path segments for /api/photo/[churchId]/[file]. Checked before any R2 key is built. */
export const CHURCH_SEGMENT = /^[A-Za-z0-9_-]{1,80}$/;
export const PHOTO_FILE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(-thumb)?$/;

export function photoKey(churchId: string, file: string): string {
  return `photos/${churchId}/${file}.webp`;
}

export function photoUrl(churchId: string, file: string): string {
  return `/api/photo/${encodeURIComponent(churchId)}/${file}`;
}

export type PreparedPhoto = { full: Uint8Array; thumb: Uint8Array; contentType: "image/webp" | "image/jpeg" };

export class UnsupportedPhotoError extends Error {}

type ImageStream = Parameters<ImagesBinding["input"]>[0];

function streamOf(bytes: Uint8Array): ImageStream {
  return new Blob([bytes as Uint8Array<ArrayBuffer>]).stream() as unknown as ImageStream;
}

/**
 * Re-encode with the Images binding. The binding's output() has no metadata
 * option; WebP output always discards EXIF/XMP (Cloudflare transform docs and
 * workers-types `metadata` notes). stripWebpMetadata re-checks the bytes anyway.
 */
async function resize(images: ImagesBinding, bytes: Uint8Array, width: number): Promise<Uint8Array> {
  const result = await images
    .input(streamOf(bytes))
    .transform({ width, fit: "scale-down" })
    .output({ format: "image/webp", quality: 80 });
  const out = new Uint8Array(await new Response(result.image() as unknown as BodyInit).arrayBuffer());
  if (sniffImage(out) !== "image/webp") throw new Error("Images binding did not return WebP");
  return stripWebpMetadata(out);
}

/**
 * Turn uploaded bytes into what we store. Never returns the uploaded bytes as they came:
 * either Images re-encodes them, or (no binding, e.g. local dev) a JPEG loses every
 * APP1-APP15 and COM segment. Anything else without the binding is refused.
 */
export async function preparePhoto(env: Partial<Pick<CloudflareEnv, "IMAGES">>, bytes: Uint8Array, kind: ImageKind): Promise<PreparedPhoto> {
  if (env.IMAGES) {
    try {
      const [full, thumb] = await Promise.all([resize(env.IMAGES, bytes, FULL_WIDTH), resize(env.IMAGES, bytes, THUMB_WIDTH)]);
      return { full, thumb, contentType: "image/webp" };
    } catch (error) {
      console.warn("Images binding failed; using the JPEG fallback", error instanceof Error ? error.message : error);
    }
  }
  if (kind !== "image/jpeg") throw new UnsupportedPhotoError("Only JPEG photos can be prepared right now.");
  const stripped = stripJpegMetadata(bytes);
  return { full: stripped, thumb: stripped, contentType: "image/jpeg" };
}

export { BadImageError };
