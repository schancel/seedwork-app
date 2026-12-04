import { areaString, roundArea } from "@/lib/area";
import { cf } from "@/lib/cf";
import { isClosed, type Church, type Voice } from "@/lib/domain";
import { newId } from "@/lib/ids";
import { sha256Hex, sniffImage } from "@/lib/image-bytes";
import { completeJson } from "@/lib/llm";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";
import { BadImageError, MAX_PHOTO_BYTES, photoKey, photoUrl, preparePhoto, UnsupportedPhotoError } from "@/lib/photo-store";
import { capVoices, ConflictError, loadChurch, mutateChurch } from "@/lib/store";
import { matchTopic, topicById } from "@/lib/topics";
import { decodeVoiceRequest, encodeVoiceResponse, PROTOBUF } from "@/lib/voice-wire";

export const dynamic = "force-dynamic";

const MAX_TEXT = 2000;
const MAX_FIELD = 200;
/** Photo plus text and a little protobuf framing. */
const MAX_BODY = MAX_PHOTO_BYTES + 64 * 1024;

function fail(status: number, error: string) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

function liveSeed(church: Church, topicId: string) {
  return church.seeds.find(
    (item) =>
      item.topicId === topicId &&
      item.stage !== "harvest" &&
      !isClosed(item) &&
      !(typeof item.fallowUntil === "number" && item.fallowUntil > Date.now()),
  );
}

function receipt(church: Church, topicId: string, duplicate: boolean) {
  const seed = liveSeed(church, topicId);
  const neighbours = church.voices.filter((item) => item.topicId === topicId).length;
  const body = encodeVoiceResponse({
    topicId,
    topicTitle: topicById(topicId).title,
    seedId: seed?.id,
    seedName: seed?.name,
    neighbours,
    others: Math.max(0, neighbours - 1),
    duplicate,
  });
  return new Response(body as Uint8Array<ArrayBuffer>, { headers: { "Content-Type": PROTOBUF, "Cache-Control": "no-store" } });
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Error && /UNIQUE constraint failed/i.test(`${error.message} ${String(error.cause ?? "")}`);
}

async function classify(church: Church, text: string): Promise<string> {
  const live = await completeJson(
    "classify",
    JSON.stringify({ text, topics: church.topics.map((topic) => ({ id: topic.id, title: topic.title })) }),
  );
  if (typeof live?.nodeId === "string" && church.topics.some((topic) => topic.id === live.nodeId)) return live.nodeId;
  if (typeof live?.issueId === "string" && church.topics.some((topic) => topic.id === live.issueId)) return live.issueId;
  return matchTopic(text);
}

export async function POST(request: Request) {
  if (!(await allow("VOICE_LIMIT", clientIp(request)))) return tooMany();
  if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith(PROTOBUF)) return fail(415, "Send application/x-protobuf.");
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY) return fail(413, "That photo is too large.");
  const raw = new Uint8Array(await request.arrayBuffer());
  if (raw.byteLength > MAX_BODY) return fail(413, "That photo is too large.");

  let body;
  try {
    body = decodeVoiceRequest(raw);
  } catch {
    return fail(400, "That message could not be read.");
  }
  const text = body.text.trim();
  if (!body.churchId || !text) return fail(400, "missing");
  if (!(await allow("VOICE_CHURCH_LIMIT", body.churchId))) return tooMany();
  if (text.length > MAX_TEXT) return fail(413, `Keep it under ${MAX_TEXT} characters.`);
  const church = await loadChurch(body.churchId);
  if (!church) return fail(404, "That church link is not open.");

  const photo = body.photo && body.photo.byteLength > 0 ? body.photo : undefined;
  const kind = photo ? sniffImage(photo) : null;
  if (photo) {
    if (photo.byteLength > MAX_PHOTO_BYTES) return fail(413, "That photo is too large.");
    if (!kind) return fail(415, "Send a JPEG, PNG, WebP or HEIC photo.");
  }

  const topicId = await classify(church, text);
  const { env } = cf();

  let photoFields: Pick<Voice, "photo" | "photoThumb"> = {};
  let stored: { keys: string[]; sha256: string; uuid: string } | null = null;
  if (photo && kind) {
    const sha256 = await sha256Hex(photo);
    const seen = await env.DB.prepare("SELECT key FROM photos WHERE church_id = ? AND sha256 = ? LIMIT 1")
      .bind(church.id, sha256)
      .first<{ key: string }>();
    if (seen) return receipt(church, topicId, true);

    let prepared;
    try {
      prepared = await preparePhoto(env, photo, kind);
    } catch (error) {
      if (error instanceof UnsupportedPhotoError) return fail(415, error.message);
      if (error instanceof BadImageError) return fail(415, "This photo couldn't be read.");
      throw error;
    }
    const uuid = crypto.randomUUID();
    const fullKey = photoKey(church.id, uuid);
    const thumbKey = photoKey(church.id, `${uuid}-thumb`);
    const httpMetadata = { contentType: prepared.contentType, cacheControl: "public, max-age=31536000, immutable" };
    await Promise.all([
      env.PHOTOS.put(fullKey, prepared.full, { httpMetadata }),
      env.PHOTOS.put(thumbKey, prepared.thumb, { httpMetadata }),
    ]);
    stored = { keys: [fullKey, thumbKey], sha256, uuid };
    photoFields = { photo: photoUrl(church.id, uuid), photoThumb: photoUrl(church.id, `${uuid}-thumb`) };
  }

  const area = body.area ? roundArea(body.area.lat, body.area.lng) : null;
  const voice: Voice = {
    id: newId("v"),
    text,
    topicId,
    ...photoFields,
    area: area ? areaString(area) : undefined,
    where: body.where.trim().slice(0, MAX_FIELD) || undefined,
    when: body.when.trim().slice(0, MAX_FIELD) || undefined,
    createdAt: Date.now(),
  };

  if (stored) {
    try {
      await env.DB.prepare("INSERT INTO photos (key, church_id, voice_id, sha256, created_at) VALUES (?, ?, ?, ?, ?)")
        .bind(stored.keys[0], church.id, voice.id, stored.sha256, voice.createdAt)
        .run();
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      /* The same photo landed in a concurrent request (unique on church_id, sha256). */
      await Promise.allSettled([env.PHOTOS.delete(stored.keys)]);
      return receipt(church, topicId, true);
    }
  }

  const forget = async () => {
    if (!stored) return;
    await Promise.allSettled([
      env.PHOTOS.delete(stored.keys),
      env.DB.prepare("DELETE FROM photos WHERE key = ?").bind(stored.keys[0]).run(),
    ]);
  };
  let saved;
  try {
    saved = await mutateChurch(church.id, async (fresh) => {
      voice.seedId = liveSeed(fresh, topicId)?.id;
      fresh.voices.unshift(voice);
      await capVoices(fresh);
    });
  } catch (error) {
    await forget();
    if (error instanceof ConflictError) return fail(409, error.message);
    throw error;
  }
  if (!saved) {
    await forget();
    return fail(404, "That church link is not open.");
  }

  // Nothing about a voice goes to a relay: not its text, photo, area or time.
  return receipt(saved.church, topicId, false);
}
