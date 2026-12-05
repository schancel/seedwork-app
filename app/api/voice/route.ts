import { areaString, roundArea } from "@/lib/area";
import { cf } from "@/lib/cf";
import type { Church, Voice } from "@/lib/domain";
import { newId } from "@/lib/ids";
import { sha256Hex, sniffImage } from "@/lib/image-bytes";
import { completeJson } from "@/lib/llm";
import { allow, clientIp, refuse, tooMany } from "@/lib/rate-limit";
import { BadImageError, MAX_PHOTO_BYTES, photoKey, photoUrl, preparePhoto, UnsupportedPhotoError } from "@/lib/photo-store";
import { capVoices, ConflictError, loadChurch, mutateChurch } from "@/lib/store";
import { keywordType, loadCauseTypes, proposeCause } from "@/lib/causes";
import { guessTopic } from "@/lib/topics";
import { attachSeed, receiptFields, visibleTo } from "@/lib/voice-receipt";
import { stewardOf } from "@/lib/auth";
import { churchScope } from "@/lib/demo";
import { syncHeard } from "@/lib/milestones";
import { decodeVoiceRequest, encodeVoiceResponse, PROTOBUF } from "@/lib/voice-wire";

export const dynamic = "force-dynamic";

const MAX_TEXT = 2000;
const PHOTO_ONLY = "A photo from the neighbourhood.";
const MAX_FIELD = 200;
/** Photo plus text and a little protobuf framing. */
const MAX_BODY = MAX_PHOTO_BYTES + 64 * 1024;

/** `{ error, code }` in the reader's language (lib/rate-limit refuse). */
function fail(request: Request, status: number, code: string, options?: Parameters<typeof refuse>[3]) {
  return refuse(request, status, code, options);
}

function receipt(church: Church, topicId: string, seedId?: string, causeId?: string, sender?: string) {
  const body = encodeVoiceResponse(receiptFields(church, topicId, seedId, causeId, sender));
  return new Response(body as Uint8Array<ArrayBuffer>, { headers: { "Content-Type": PROTOBUF, "Cache-Control": "no-store" } });
}

/** Voice photo URLs for a stored R2 key `photos/<church>/<uuid>.webp`. */
function fieldsForKey(churchId: string, key: string): Pick<Voice, "photo" | "photoThumb"> {
  const uuid = key.slice(key.lastIndexOf("/") + 1).replace(/\.webp$/, "");
  return { photo: photoUrl(churchId, uuid), photoThumb: photoUrl(churchId, `${uuid}-thumb`) };
}

async function findPhoto(env: CloudflareEnv, churchId: string, sha256: string): Promise<string | null> {
  const row = await env.DB.prepare("SELECT key FROM photos WHERE church_id = ? AND sha256 = ? LIMIT 1").bind(churchId, sha256).first<{ key: string }>();
  return row?.key ?? null;
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Error && /UNIQUE constraint failed/i.test(`${error.message} ${String(error.cause ?? "")}`);
}

type Classified = { topicId: string; confident: boolean; causeType: string | null };

/**
 * The topic, whether it is sure enough to attach the voice to a seed (lib/voice-receipt attachSeed),
 * and a cause hint id from the catalogue (C5, C8). The model's hint must be a catalogue id; with no
 * model answer, the catalogue keywords pick one (ties give none).
 */
async function classify(church: Church, said: string): Promise<Classified> {
  if (!said) return { ...guessTopic(""), causeType: null };
  const types = loadCauseTypes();
  const live = await completeJson(
    "classify",
    JSON.stringify({
      text: said,
      topics: church.topics.map((topic) => ({ id: topic.id, title: topic.title })),
      causeTypes: types.map((type) => ({ id: type.id, thing: type.thing, state: type.state, topics: type.topics })),
    }),
  );
  const known = (value: unknown): value is string => typeof value === "string" && church.topics.some((topic) => topic.id === value);
  /* The model's pick counts only when it chose an existing problem, not a new one. */
  const topic = known(live?.nodeId)
    ? { topicId: live.nodeId, confident: live.isNew !== true }
    : known(live?.issueId)
      ? { topicId: live.issueId, confident: false }
      : guessTopic(said);
  const hinted = live && "causeType" in live ? (types.some((type) => type.id === live.causeType) ? (live.causeType as string) : null) : keywordType(said, topic.topicId);
  return { ...topic, causeType: hinted };
}

export async function POST(request: Request) {
  if (!(await allow("VOICE_LIMIT", clientIp(request)))) return tooMany(request);
  if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith(PROTOBUF)) return fail(request, 415, "sendProtobuf");
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY) return fail(request, 413, "photoTooLarge");
  const raw = new Uint8Array(await request.arrayBuffer());
  if (raw.byteLength > MAX_BODY) return fail(request, 413, "photoTooLarge");

  let body;
  try {
    body = decodeVoiceRequest(raw);
  } catch {
    return fail(request, 400, "unreadable");
  }
  /* A photo sent with no words is stored with this line; it is never shown back as the neighbour's words. */
  const text = body.text.trim() || (body.photo && body.photo.byteLength > 0 ? PHOTO_ONLY : "");
  if (!body.churchId || !text) return fail(request, 400, "missing", { error: "missing" });
  if (!(await allow("VOICE_CHURCH_LIMIT", body.churchId))) return tooMany(request);
  if (text.length > MAX_TEXT) return fail(request, 413, "textTooLong", { vars: { max: MAX_TEXT } });
  const scope = await churchScope(request);
  const church = await loadChurch(body.churchId, scope);
  if (!church) return fail(request, 404, "churchNotOpen");

  const photo = body.photo && body.photo.byteLength > 0 ? body.photo : undefined;
  const kind = photo ? sniffImage(photo) : null;
  if (photo) {
    if (photo.byteLength > MAX_PHOTO_BYTES) return fail(request, 413, "photoTooLarge");
    if (!kind) return fail(request, 415, "photoType");
  }

  const where = body.where.trim().slice(0, MAX_FIELD);
  const said = `${text === PHOTO_ONLY ? "" : text} ${where}`.trim();
  const { topicId, confident, causeType } = await classify(church, said);
  const steward = (await stewardOf(request)) === church.id;
  const { env } = cf();

  let photoFields: Pick<Voice, "photo" | "photoThumb"> = {};
  let stored: { keys: string[]; sha256: string; uuid: string } | null = null;
  /* A photo this church already has is not stored again; the voice points at the stored copy and is saved like any other. */
  const sha256 = photo && kind ? await sha256Hex(photo) : "";
  const seen = sha256 ? await findPhoto(env, church.id, sha256) : null;
  if (seen) photoFields = fieldsForKey(church.id, seen);
  if (photo && kind && !seen) {
    let prepared;
    try {
      prepared = await preparePhoto(env, photo, kind);
    } catch (error) {
      if (error instanceof UnsupportedPhotoError) return fail(request, 415, "photoJpegOnly");
      if (error instanceof BadImageError) return fail(request, 415, "photoUnreadable");
      throw error;
    }
    const uuid = crypto.randomUUID();
    const fullKey = photoKey(church.id, uuid);
    const thumbKey = photoKey(church.id, `${uuid}-thumb`);
    const httpMetadata = { contentType: prepared.contentType, cacheControl: "private, max-age=3600" };
    await Promise.all([
      env.PHOTOS.put(fullKey, prepared.full, { httpMetadata }),
      env.PHOTOS.put(thumbKey, prepared.thumb, { httpMetadata }),
    ]);
    stored = { keys: [fullKey, thumbKey], sha256, uuid };
    photoFields = { photo: photoUrl(church.id, uuid), photoThumb: photoUrl(church.id, `${uuid}-thumb`) };
  }

  const area = body.area ? roundArea(body.area.lat, body.area.lng) : null;
  /* Only a hash of the phone's random key is kept, salted with the church, so it says nothing about who sent it. */
  const phoneKey = body.phoneKey.trim();
  const sender = /^[\w-]{16,64}$/.test(phoneKey) ? (await sha256Hex(new TextEncoder().encode(`${body.churchId}|${phoneKey}`))).slice(0, 16) : undefined;
  const voice: Voice = {
    id: newId("v"),
    text,
    topicId,
    ...photoFields,
    area: area ? areaString(area) : undefined,
    where: where || undefined,
    when: body.when.trim().slice(0, MAX_FIELD) || undefined,
    sender,
    createdAt: Date.now(),
  };

  if (stored) {
    try {
      await env.DB.prepare("INSERT INTO photos (key, church_id, voice_id, sha256, created_at) VALUES (?, ?, ?, ?, ?)")
        .bind(stored.keys[0], church.id, voice.id, stored.sha256, voice.createdAt)
        .run();
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      /* The same photo landed in a concurrent request (unique on church_id, sha256): use that copy. */
      await Promise.allSettled([env.PHOTOS.delete(stored.keys)]);
      stored = null;
      const winner = await findPhoto(env, church.id, sha256);
      if (winner) Object.assign(voice, fieldsForKey(church.id, winner));
      else {
        delete voice.photo;
        delete voice.photoThumb;
      }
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
    saved = await mutateChurch(church.id, scope, async (fresh) => {
      /* C5 before attachSeed: the cause link can carry a voice to work on another topic (C14). */
      delete voice.causeId;
      proposeCause(fresh, voice, causeType);
      /* A visitor's demo plant takes a voice only from a demo pastor session (lib/voice-receipt visibleTo). */
      const seed = attachSeed(visibleTo(fresh, steward), topicId, confident, said, Date.now(), voice.causeId, text === PHOTO_ONLY);
      voice.seedId = seed?.id;
      /* A Where-only photo takes the topic of the work it joined (L4). */
      if (seed && !confident && text === PHOTO_ONLY) voice.topicId = seed.topicId;
      fresh.voices.unshift(voice);
      /* The first voice on a seed finishes "Neighbours tell the pastor" (lib/milestones syncHeard). */
      const joined = voice.seedId ? fresh.seeds.find((item) => item.id === voice.seedId) : undefined;
      if (joined) syncHeard(joined, fresh.voices, voice.createdAt);
      await capVoices(fresh);
    });
  } catch (error) {
    await forget();
    if (error instanceof ConflictError) return fail(request, 409, "busy");
    throw error;
  }
  if (!saved) {
    await forget();
    return fail(request, 404, "churchNotOpen");
  }

  // Nothing about a voice goes to a relay: not its text, photo, area or time.
  return receipt(saved.church, voice.topicId, voice.seedId, voice.causeId, sender);
}
