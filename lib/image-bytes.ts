/** Pure byte helpers for uploaded photos. No platform APIs beyond Web Crypto, so they run in Workers and in tests. */

export type ImageKind = "image/jpeg" | "image/png" | "image/webp" | "image/heic";

const HEIC_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"]);

function ascii(bytes: Uint8Array, start: number, length: number): string {
  if (bytes.length < start + length) return "";
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

/** Identify the image from its first bytes. The declared type is never trusted. */
export function sniffImage(bytes: Uint8Array): ImageKind | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    ascii(bytes, 1, 3) === "PNG" &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") return "image/webp";
  if (ascii(bytes, 4, 4) === "ftyp" && HEIC_BRANDS.has(ascii(bytes, 8, 4))) return "image/heic";
  return null;
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes as Uint8Array<ArrayBuffer>);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export class BadImageError extends Error {}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/** APP1..APP15 (EXIF, XMP, ICC, Photoshop IRB, ...) and COM. APP0 (JFIF) is kept. */
function dropJpegMarker(marker: number): boolean {
  return (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
}

/**
 * Remove every metadata segment from a JPEG and keep everything needed to decode it.
 * Walks the marker stream, including the entropy-coded data after each SOS, so
 * progressive JPEGs (several scans with tables between them) are handled too.
 * Throws BadImageError on anything that does not parse.
 */
export function stripJpegMetadata(input: Uint8Array): Uint8Array {
  const bytes = input;
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new BadImageError("not a JPEG");
  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  let at = 2;
  let sawScan = false;
  while (at < bytes.length) {
    if (bytes[at] !== 0xff) throw new BadImageError("expected a marker");
    // Fill bytes: any number of 0xFF before the marker code.
    let codeAt = at + 1;
    while (codeAt < bytes.length && bytes[codeAt] === 0xff) codeAt += 1;
    if (codeAt >= bytes.length) throw new BadImageError("truncated marker");
    const marker = bytes[codeAt];
    if (marker === 0xd9) {
      parts.push(Uint8Array.of(0xff, 0xd9));
      if (!sawScan) throw new BadImageError("no image data");
      return concat(parts);
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(Uint8Array.of(0xff, marker));
      at = codeAt + 1;
      continue;
    }
    if (codeAt + 2 >= bytes.length) throw new BadImageError("truncated segment");
    const length = (bytes[codeAt + 1] << 8) | bytes[codeAt + 2];
    const end = codeAt + 1 + length;
    if (length < 2 || end > bytes.length) throw new BadImageError("bad segment length");
    if (!dropJpegMarker(marker)) {
      parts.push(Uint8Array.of(0xff, marker));
      parts.push(bytes.subarray(codeAt + 1, end));
    }
    at = end;
    if (marker === 0xda) {
      sawScan = true;
      // Entropy-coded data runs until a marker that is not a stuffed 0xFF00 or a restart marker.
      let scan = at;
      while (scan < bytes.length) {
        if (bytes[scan] === 0xff && scan + 1 < bytes.length) {
          const next = bytes[scan + 1];
          if (next === 0x00 || (next >= 0xd0 && next <= 0xd7) || next === 0xff) {
            scan += next === 0xff ? 1 : 2;
            continue;
          }
          break;
        }
        scan += 1;
      }
      if (scan >= bytes.length) throw new BadImageError("truncated scan");
      parts.push(bytes.subarray(at, scan));
      at = scan;
    }
  }
  throw new BadImageError("no end of image");
}

/**
 * Drop EXIF and XMP chunks from a WebP and clear their VP8X flags. Cloudflare's
 * WebP output already carries no metadata; this is a belt-and-braces check on
 * whatever comes back before it is stored.
 */
export function stripWebpMetadata(input: Uint8Array): Uint8Array {
  if (ascii(input, 0, 4) !== "RIFF" || ascii(input, 8, 4) !== "WEBP") throw new BadImageError("not a WebP");
  const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  const riffEnd = Math.min(input.length, 8 + view.getUint32(4, true));
  const chunks: Uint8Array[] = [];
  let changed = false;
  let at = 12;
  while (at + 8 <= riffEnd) {
    const fourcc = ascii(input, at, 4);
    const size = view.getUint32(at + 4, true);
    const end = at + 8 + size + (size & 1);
    if (at + 8 + size > riffEnd) throw new BadImageError("bad WebP chunk");
    const chunk = input.subarray(at, Math.min(end, riffEnd));
    if (fourcc === "EXIF" || fourcc === "XMP ") {
      changed = true;
    } else if (fourcc === "VP8X" && size >= 1 && (chunk[8] & 0x0c) !== 0) {
      const copy = chunk.slice();
      copy[8] &= ~0x0c;
      chunks.push(copy);
      changed = true;
    } else {
      chunks.push(chunk);
    }
    at = end;
  }
  if (!changed) return input;
  const body = concat(chunks);
  const out = new Uint8Array(12 + body.length);
  out.set(input.subarray(0, 12));
  new DataView(out.buffer).setUint32(4, 4 + body.length, true);
  out.set(body, 12);
  return out;
}
