import { stewardOf } from "@/lib/auth";
import { cf } from "@/lib/cf";
import { CHURCH_SEGMENT, PHOTO_FILE, photoKey } from "@/lib/photo-store";

export const dynamic = "force-dynamic";

const SERVED_TYPES = new Set(["image/webp", "image/jpeg"]);

function notFound() {
  return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain", "X-Content-Type-Options": "nosniff" } });
}

/** Neighbours' photos are for that church's steward only. Anyone else gets the same 404 as a missing file. */
export async function GET(request: Request, { params }: { params: Promise<{ churchId: string; file: string }> }) {
  const { churchId, file } = await params;
  // Next has already decoded the segments; anything outside these shapes (dots, slashes, %2F) is refused.
  if (!CHURCH_SEGMENT.test(churchId) || !PHOTO_FILE.test(file)) return notFound();
  if ((await stewardOf(request)) !== churchId) return notFound();
  const object = await cf().env.PHOTOS.get(photoKey(churchId, file));
  if (!object) return notFound();
  const stored = object.httpMetadata?.contentType ?? "";
  // Stored files are WebP from the Images binding, or a metadata-stripped JPEG from the local fallback.
  const contentType = SERVED_TYPES.has(stored) ? stored : "image/webp";
  return new Response(object.body as unknown as BodyInit, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      ETag: object.httpEtag,
      "Content-Length": String(object.size),
    },
  });
}
