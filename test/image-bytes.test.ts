import { describe, expect, it } from "vitest";
import { BadImageError, sha256Hex, sniffImage, stripJpegMetadata, stripWebpMetadata } from "@/lib/image-bytes";
import { BASELINE_JPEG_B64, PROGRESSIVE_JPEG_B64 } from "./fixtures/jpeg-fixtures";

const fromB64 = (b64: string) => new Uint8Array(Buffer.from(b64, "base64"));
const has = (bytes: Uint8Array, text: string) => Buffer.from(bytes).includes(Buffer.from(text, "latin1"));

/** Marker codes in order, skipping entropy-coded data, so we can see what survived. */
function markers(bytes: Uint8Array): number[] {
  const out: number[] = [];
  let at = 2;
  out.push(0xd8);
  while (at < bytes.length) {
    const marker = bytes[at + 1];
    out.push(marker);
    if (marker === 0xd9) break;
    const length = (bytes[at + 2] << 8) | bytes[at + 3];
    at += 2 + length;
    if (marker === 0xda) {
      while (!(bytes[at] === 0xff && bytes[at + 1] !== 0x00 && (bytes[at + 1] < 0xd0 || bytes[at + 1] > 0xd7))) at += 1;
    }
  }
  return out;
}

describe("stripJpegMetadata", () => {
  for (const [name, b64] of [
    ["baseline", BASELINE_JPEG_B64],
    ["progressive", PROGRESSIVE_JPEG_B64],
  ] as const) {
    it(`removes APP1 EXIF/GPS and COM from a ${name} JPEG and keeps the decode markers`, () => {
      const input = fromB64(b64);
      expect(markers(input)).toContain(0xe1);
      expect(has(input, "Exif")).toBe(true);
      expect(has(input, "SecretPhone")).toBe(true);
      expect(has(input, "secret comment")).toBe(true);

      const output = stripJpegMetadata(input);
      const kept = markers(output);
      expect(kept.some((marker) => (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe)).toBe(false);
      expect(has(output, "Exif")).toBe(false);
      expect(has(output, "SecretPhone")).toBe(false);
      expect(has(output, "secret comment")).toBe(false);

      // Everything a decoder needs is still there, in order.
      expect(kept[0]).toBe(0xd8);
      expect(kept.at(-1)).toBe(0xd9);
      expect(kept).toContain(0xdb); // DQT
      expect(kept).toContain(0xc4); // DHT
      expect(kept).toContain(name === "progressive" ? 0xc2 : 0xc0); // SOF
      expect(kept).toContain(0xda); // SOS
      const original = markers(input).filter((marker) => !((marker >= 0xe1 && marker <= 0xef) || marker === 0xfe));
      expect(kept).toEqual(original);
      expect(sniffImage(output)).toBe("image/jpeg");
      // Stripping is idempotent.
      expect(stripJpegMetadata(output)).toEqual(output);
    });
  }

  it("rejects non-JPEG and truncated input", () => {
    expect(() => stripJpegMetadata(Uint8Array.of(0x89, 0x50, 0x4e, 0x47))).toThrow(BadImageError);
    const input = fromB64(BASELINE_JPEG_B64);
    expect(() => stripJpegMetadata(input.subarray(0, input.length - 40))).toThrow(BadImageError);
  });
});

describe("sniffImage", () => {
  const pad = (head: number[]) => Uint8Array.from([...head, ...new Array(16).fill(0)]);
  const text = (value: string) => Array.from(value, (char) => char.charCodeAt(0));

  it("accepts JPEG, PNG, WebP and HEIC by their bytes", () => {
    expect(sniffImage(fromB64(BASELINE_JPEG_B64))).toBe("image/jpeg");
    expect(sniffImage(pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(sniffImage(pad([...text("RIFF"), 0, 0, 0, 0, ...text("WEBPVP8 ")]))).toBe("image/webp");
    expect(sniffImage(pad([0, 0, 0, 0x18, ...text("ftypheic")]))).toBe("image/heic");
    expect(sniffImage(pad([0, 0, 0, 0x18, ...text("ftypmif1")]))).toBe("image/heic");
  });

  it("rejects everything else, whatever it claims to be", () => {
    expect(sniffImage(new Uint8Array())).toBeNull();
    expect(sniffImage(pad(text("GIF89a")))).toBeNull();
    expect(sniffImage(pad(text("<svg xmlns=")))).toBeNull();
    expect(sniffImage(pad([0, 0, 0, 0x18, ...text("ftypisom")]))).toBeNull(); // MP4
    expect(sniffImage(pad([...text("RIFF"), 0, 0, 0, 0, ...text("WAVE")]))).toBeNull();
    expect(sniffImage(Uint8Array.of(0xff, 0xd8))).toBeNull();
  });
});

describe("stripWebpMetadata", () => {
  const chunk = (fourcc: string, data: number[]) => {
    const size = data.length;
    return [...Array.from(fourcc, (char) => char.charCodeAt(0)), size & 0xff, (size >> 8) & 0xff, 0, 0, ...data, ...(size & 1 ? [0] : [])];
  };
  const riff = (chunks: number[][]) => {
    const body = [..."WEBP"].map((char) => char.charCodeAt(0)).concat(...chunks);
    const size = body.length;
    return Uint8Array.from([..."RIFF"].map((char) => char.charCodeAt(0)).concat([size & 0xff, (size >> 8) & 0xff, 0, 0], body));
  };

  it("drops EXIF and XMP chunks and clears their VP8X flags", () => {
    const input = riff([
      chunk("VP8X", [0x0c, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      chunk("VP8 ", [1, 2, 3, 4, 5]),
      chunk("EXIF", Array.from("GPS secret", (char) => char.charCodeAt(0))),
      chunk("XMP ", [9, 9, 9]),
    ]);
    const output = stripWebpMetadata(input);
    expect(has(output, "EXIF")).toBe(false);
    expect(has(output, "XMP ")).toBe(false);
    expect(has(output, "GPS secret")).toBe(false);
    expect(output[20] & 0x0c).toBe(0);
    expect(new DataView(output.buffer).getUint32(4, true)).toBe(output.length - 8);
    expect(sniffImage(output)).toBe("image/webp");
  });

  it("returns a clean WebP unchanged", () => {
    const input = riff([chunk("VP8 ", [1, 2, 3, 4])]);
    expect(stripWebpMetadata(input)).toBe(input);
  });
});

describe("sha256Hex", () => {
  it("hashes bytes to lowercase hex", async () => {
    expect(await sha256Hex(new TextEncoder().encode("abc"))).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});
