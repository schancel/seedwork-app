import { describe, expect, it } from "vitest";
import { areaString, osmLink, roundArea } from "@/lib/area";
import { decodeVoiceRequest, decodeVoiceResponse, encodeVoiceRequest, encodeVoiceResponse } from "@/lib/voice-wire";

describe("SubmitVoiceRequest", () => {
  it("round-trips through protobuf binary", () => {
    const photo = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 1, 2, 3, 0xff, 0xd9]);
    const bytes = encodeVoiceRequest({
      churchId: "hills",
      text: "Sewage in the lane behind the shops.",
      photo,
      photoType: "image/jpeg",
      where: "Behind the shops",
      when: "2026-12-01",
      area: { lat: -17.83, lng: 31.05 },
    });
    const back = decodeVoiceRequest(bytes);
    expect(back.churchId).toBe("hills");
    expect(back.text).toBe("Sewage in the lane behind the shops.");
    expect(back.photo).toEqual(photo);
    expect(back.photoType).toBe("image/jpeg");
    expect(back.where).toBe("Behind the shops");
    expect(back.when).toBe("2026-12-01");
    expect(back.area?.lat).toBe(-17.83);
    expect(back.area?.lng).toBe(31.05);
  });

  it("leaves optional photo and area unset when not sent", () => {
    const back = decodeVoiceRequest(encodeVoiceRequest({ churchId: "hills", text: "Water is off again." }));
    expect(back.photo).toBeUndefined();
    expect(back.area).toBeUndefined();
  });

  it("throws on garbage", () => {
    expect(() => decodeVoiceRequest(Uint8Array.from([0xff, 0xff, 0xff, 0xff]))).toThrow();
  });
});

describe("SubmitVoiceResponse", () => {
  it("round-trips, with and without a seed", () => {
    const seeded = decodeVoiceResponse(
      encodeVoiceResponse({ topicId: "sewage", topicTitle: "Sewage", seedId: "s-1", seedName: "Sewer burst", neighbours: 12, others: 11 }),
    );
    expect(seeded).toMatchObject({ topicId: "sewage", seedId: "s-1", seedName: "Sewer burst", neighbours: 12, others: 11, duplicate: false });
    const unseeded = decodeVoiceResponse(encodeVoiceResponse({ topicId: "water", topicTitle: "Water", neighbours: 1, others: 0, duplicate: true }));
    expect(unseeded.seedId).toBeUndefined();
    expect(unseeded.duplicate).toBe(true);
  });
});

describe("roundArea", () => {
  it("rounds to two decimals (about 1 km)", () => {
    expect(roundArea(-17.829141, 31.052234)).toEqual({ lat: -17.83, lng: 31.05 });
    expect(roundArea(51.50735, -0.12776)).toEqual({ lat: 51.51, lng: -0.13 });
  });

  it("is stable when applied twice (client then server)", () => {
    const once = roundArea(-17.829141, 31.052234)!;
    expect(roundArea(once.lat, once.lng)).toEqual(once);
  });

  it("rejects impossible coordinates", () => {
    expect(roundArea(Number.NaN, 0)).toBeNull();
    expect(roundArea(91, 0)).toBeNull();
    expect(roundArea(0, 181)).toBeNull();
    expect(roundArea(Infinity, 0)).toBeNull();
  });

  it("formats as lat,lng and never as -0.00", () => {
    expect(areaString(roundArea(-17.829141, 31.052234)!)).toBe("-17.83,31.05");
    expect(areaString(roundArea(-0.001, 0.001)!)).toBe("0.00,0.00");
    expect(osmLink("-17.83,31.05")).toBe("https://www.openstreetmap.org/?mlat=-17.83&mlon=31.05#map=14/-17.83/31.05");
    expect(osmLink("nonsense")).toBeNull();
  });
});
