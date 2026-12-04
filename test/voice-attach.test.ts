import { describe, expect, it } from "vitest";
import { buildDemoChurch } from "@/lib/import-history";
import { guessTopic } from "@/lib/topics";
import { attachSeed, namesPlace, receiptFields, seedPlace } from "@/lib/voice-receipt";

const NOW = Date.UTC(2026, 11, 4);

/** What the voice route does with the words and Where (no model key). */
function attach(text: string, where = "") {
  const church = buildDemoChurch(NOW);
  const said = `${text} ${where}`.trim();
  const { topicId, confident } = guessTopic(said);
  return attachSeed(church, topicId, confident, said, NOW)?.name ?? null;
}

describe("attaching a voice to a seed", () => {
  it("attaches when the problem is clear and the seed's place is named", () => {
    expect(attach("Sewage is in the lane again in Budiriro.")).toBe("Budiriro sewer burst");
    expect(attach("Sewage is in the lane again.", "Budiriro 5")).toBe("Budiriro sewer burst");
    expect(attach("The taps are dry", "Glen View 7")).toBe("Glen View tap days");
  });

  it("does not attach to a seed in another suburb (round 1: Mabvuku water filed under Glen View)", () => {
    expect(attach("Mvura haisi kubuda kuMabvuku kwemazuva matatu 😢")).toBeNull();
    expect(attach("No water for three days", "Mabvuku")).toBeNull();
  });

  it("does not attach on a word that only appears in a street name (round 1: Seke Road streetlights)", () => {
    expect(attach("Streetlights on Seke Road are off at night. Girls get mugged.")).toBeNull();
  });

  it("does not attach when no place is named", () => {
    expect(attach("Sewage is in the lane again.")).toBeNull();
  });

  it("does not attach a photo sent with no words", () => {
    expect(attach("", "Budiriro 5")).toBeNull();
  });

  it("does not attach when the topic is a tie or unknown", () => {
    expect(guessTopic("The road is dark at night").confident).toBe(false);
    expect(guessTopic("Something is wrong").confident).toBe(false);
    expect(guessTopic("Sewage again").confident).toBe(true);
  });

  it("reads places as whole words, with a locative prefix allowed", () => {
    expect(namesPlace("kuMabvuku", "Mabvuku")).toBe(true);
    expect(namesPlace("eMbare", "Mbare")).toBe(true);
    expect(namesPlace("Glen  View", "Glen View")).toBe(true);
    expect(namesPlace("Glen Norah", "Glen View")).toBe(false);
    expect(namesPlace("Budiriros", "Budiriro")).toBe(false);
    expect(seedPlace({ summary: "Budiriro. The broken sewer line." })).toBe("Budiriro");
    expect(seedPlace({ summary: "sewage in the streets and rivers" })).toBeNull();
  });

  it("a seed with no place takes the voice only when it is the one growing seed on the topic", () => {
    const church = buildDemoChurch(NOW);
    for (const seed of church.seeds) if (seed.topicId === "wetlands") seed.stage = "harvest";
    church.seeds.unshift({ ...church.seeds[0], id: "seed-x", topicId: "wetlands", name: "Wetlands", summary: "wetlands being sold to developers", stage: "seed", closed: undefined, fallowUntil: null });
    expect(attachSeed(church, "wetlands", true, "The vlei is being built on", NOW)?.id).toBe("seed-x");
    expect(attachSeed(church, "wetlands", false, "The vlei is being built on", NOW)).toBeUndefined();
  });

  it("names a seed on the receipt only when the voice was attached to it", () => {
    const church = buildDemoChurch(NOW);
    expect(receiptFields(church, "sewage").seedName).toBeUndefined();
    expect(receiptFields(church, "sewage", "hcc-2026-35-sewage").seedName).toBe("Budiriro sewer burst");
  });
});
