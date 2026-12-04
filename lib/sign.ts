/**
 * TEMPORARY. Nostr moved to lib/nostr.ts (per-church encrypted key, off by
 * default, published via waitUntil). This file only keeps
 * app/api/voice/route.ts compiling until the photo-pipeline branch is merged.
 * Delete it then.
 */
import { publish } from "./nostr";

export async function publishVoice(churchId: string, text: string, topicId: string): Promise<void> {
  publish(churchId, topicId, text);
}
