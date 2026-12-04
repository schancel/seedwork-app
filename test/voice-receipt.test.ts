import { describe, expect, it } from "vitest";
import { buildDemoChurch } from "@/lib/import-history";
import { receiptFields } from "@/lib/voice-receipt";
import { decodeVoiceResponse, encodeVoiceResponse } from "@/lib/voice-wire";

const NOW = Date.UTC(2026, 11, 4);

describe("voice receipt", () => {
  it("never says whether the photo was sent before", () => {
    const church = buildDemoChurch(NOW);
    const fields = receiptFields(church, "sewage");
    expect(Object.keys(fields).sort()).toEqual(["neighbours", "others", "seedId", "seedName", "topicId", "topicTitle"]);
    const decoded = decodeVoiceResponse(encodeVoiceResponse(fields));
    expect(decoded.duplicate).toBe(false);
  });

  it("is the same for a repeated photo and a new one, given the same saved voices", () => {
    /* The route saves a voice with a repeated photo like any other, so both receipts come from the same doc shape. */
    const first = buildDemoChurch(NOW);
    first.voices.unshift({ id: "v-new", text: "new photo", topicId: "sewage", photo: "/api/photo/hills/a", createdAt: NOW });
    const second = buildDemoChurch(NOW);
    second.voices.unshift({ id: "v-again", text: "same photo again", topicId: "sewage", photo: "/api/photo/hills/a", createdAt: NOW });
    expect(encodeVoiceResponse(receiptFields(first, "sewage"))).toEqual(encodeVoiceResponse(receiptFields(second, "sewage")));
  });
});
