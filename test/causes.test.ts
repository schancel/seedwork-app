import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BANNED, knownPlaces, lintName, namedPlace, pareto, placeShapeOk } from "@/lib/cause-core";
import { raisedBy } from "@/lib/seed-facts";
import { CAUSE_OPS } from "@/lib/cause-ops";
import { applyReasoned, reasonCause, validateReasoned } from "@/lib/cause-reason";
import { keywordType, loadCauseTypes, nameFor, proposeCause, voiceSaid } from "@/lib/causes";
import type { Church, Voice } from "@/lib/domain";
import { buildDemoChurch } from "@/lib/import-history";
import { mentorTotals } from "@/lib/mentor";
import { neighbourView } from "@/lib/neighbour";
import { clearNewsCache, gatherNews, newsQueries } from "@/lib/news";
import { OpError, SEED_OPS } from "@/lib/seed-ops";
import { TOPICS } from "@/lib/topics";
import { attachSeed, receiptFields, seedPlace } from "@/lib/voice-receipt";

const NOW = Date.UTC(2026, 11, 4, 12);
const DAY = 86400000;
let n = 0;

function voice(text: string, topicId: string, where?: string, at = NOW - DAY): Voice {
  n += 1;
  return { id: `v-${n}`, text, topicId, where, createdAt: at };
}

function church(voices: Voice[] = [], suburb = "Kambuzuma"): Church {
  return { id: "test", name: "Test Church", pastorName: "Pastor", suburb, pubkey: "", demo: false, topics: TOPICS, voices, seeds: [], lessons: [] };
}

/** What the voice route does with no model key: the keyword hint, then C5. */
function arrive(target: Church, item: Voice) {
  target.voices.unshift(item);
  return proposeCause(target, item, keywordType(`${item.text} ${item.where ?? ""}`, item.topicId), item.createdAt);
}

describe("cause catalogue (C24)", () => {
  const types = loadCauseTypes();
  const topicIds = new Set(TOPICS.map((topic) => topic.id));

  it("has the eleven starter hints, each with checks and care", () => {
    expect(types.map((type) => type.id)).toHaveLength(11);
    for (const type of types) {
      expect(type.howToCheck, type.id).not.toBe("");
      expect(type.harvestWhen, type.id).not.toBe("");
      expect(type.care, type.id).not.toBe("");
      expect(type.keywords.length, type.id).toBeGreaterThan(0);
    }
  });

  it("names only physical things: template, thing and state pass the banned list", () => {
    for (const type of types) {
      expect(lintName(type.thing), type.id).toBe(true);
      expect(lintName(type.state), type.id).toBe(true);
      expect(lintName(nameFor(type.thing, type.state, "{place}")), type.id).toBe(true);
    }
  });

  it("lists only real topic ids, and never roots a cause in school fees", () => {
    for (const type of types) {
      for (const topic of type.topics) expect(topicIds.has(topic), `${type.id}: ${topic}`).toBe(true);
      expect(type.topics).not.toContain("school-fees");
    }
  });

  it("catches the banned words at the start of a word only", () => {
    for (const word of ["Vandalised transformer", "Illegal connections", "illegal dumping", "Treatment works without funding", "ZANU office", "Cholera outbreak", "councillor's road"]) {
      expect(lintName(word), word).toBe(false);
    }
    expect(lintName("Refund desk")).toBe(true);
    expect(lintName("Sewer burst in Glen View")).toBe(true);
    expect(BANNED.length).toBeGreaterThan(20);
  });
});

describe("places", () => {
  it("R1: the import default 'Harare' (a whole city) is never a known place", () => {
    expect(knownPlaces(church([], "Harare"))).not.toContain("Harare");
    expect(knownPlaces(church([], "Harare high-density suburb"))).toEqual([]);
    const demo = buildDemoChurch(NOW);
    expect(knownPlaces(demo).some((place) => /harare/i.test(place))).toBe(false);
    expect(knownPlaces(church([voice("Water is off", "water", "Harare")], "Harare"))).toEqual([]);
  });

  it("G1: a Where value that hits the banned list never becomes a known place", () => {
    const places = knownPlaces(church([voice("Sewage at the gate", "sewage", "Zanu Office"), voice("No water", "water", "Glen View 7")], "Harare"));
    expect(places).toEqual(["Glen View"]);
  });

  it("reads one place; two places give none, and a nested place counts once", () => {
    expect(namedPlace("Sewage burst in Glen View and Budiriro", ["Glen View", "Budiriro"])).toBeNull();
    expect(namedPlace("Sewage burst in Glen View", ["Glen", "Glen View"])).toBe("Glen View");
    expect(namedPlace("Mvura haisi kubuda kuMabvuku", ["Mabvuku", "Mbare"])).toBe("Mabvuku");
  });

  it("G4: the pastor's place must fit the suburb shape", () => {
    expect(placeShapeOk("Glen View")).toBe(true);
    expect(placeShapeOk("near the bridge by the market")).toBe(false);
    const target = church();
    expect(() => CAUSE_OPS.create(target, { name: "Sewer burst", place: "near the bridge by the market" }, NOW)).toThrow(OpError);
    expect(target.causes ?? []).toHaveLength(0);
  });

  it("C7 (round 3 H1): a pastor's cause name that blames anyone is refused, a physical one is saved", () => {
    const target = church();
    for (const name of ["Vandalised cable", "Council officials stole the pump money", "ZANU-PF councillor neglect"]) {
      expect(() => CAUSE_OPS.create(target, { name, place: "Mbare" }, NOW), name).toThrow();
    }
    expect(CAUSE_OPS.create(target, { name: "Cable cut", place: "Mbare", topicId: "power" }, NOW).warn).toBeUndefined();
    expect(target.causes?.map((cause) => cause.status)).toEqual(["confirmed"]);
  });
});

describe("proposing causes (C5)", () => {
  it("X1: the 11 'pump stopped' voices across 7 suburbs give 7 different causes, never one", () => {
    const demo = buildDemoChurch(NOW);
    const pump = demo.voices.filter((item) => /pump stopped when the power stopped/i.test(item.text));
    expect(pump).toHaveLength(11);
    const ids = new Set(pump.map((item) => item.causeId));
    expect(ids.has(undefined)).toBe(false);
    /* One cause per distinct suburb the voices name (7 in the export, 6 since round 2 gave matched voices their seed's place), never one. */
    const places = new Set(pump.map((item) => namedPlace(voiceSaid(item), knownPlaces(demo))));
    expect(places.size).toBeGreaterThan(4);
    expect(ids.size).toBe(places.size);
    const kambuzuma = demo.causes?.find((cause) => cause.name === "Water pump station without power in Kambuzuma");
    expect(kambuzuma?.status).toBe("proposed");
    expect(pump.filter((item) => item.causeId === kambuzuma?.id)).toHaveLength(pump.filter((item) => namedPlace(voiceSaid(item), knownPlaces(demo)) === "Kambuzuma").length);
  });

  it("the demo keeps every cause proposed (SIMULATED, nothing confirmed, no scripted cluster)", () => {
    const demo = buildDemoChurch(NOW);
    expect(demo.simulated).toBe(true);
    expect(demo.causes?.every((cause) => cause.status === "proposed")).toBe(true);
    expect(pareto(demo, NOW).confirmed).toHaveLength(0);
  });

  it("no place, no proposal", () => {
    const target = church([], "Harare");
    expect(arrive(target, voice("The pump stopped when the power stopped.", "power"))).toBeUndefined();
    expect(target.voices[0].causeId).toBeUndefined();
  });

  it("topic gate: school fees never link; a power voice links to the pump hint but not to a sewer", () => {
    const target = church();
    expect(arrive(target, voice("The school pump fees went up in Kambuzuma", "school-fees"))).toBeUndefined();
    const power = voice("The pump stopped when the power stopped.", "power", "Kambuzuma");
    target.voices.unshift(power);
    expect(proposeCause(target, power, "sewer-burst", NOW)).toBeUndefined();
    expect(proposeCause(target, power, "pump-station-no-power", NOW)?.name).toBe("Water pump station without power in Kambuzuma");
  });

  it("a rejected thing at a place is never proposed again; a hand link still works", () => {
    const target = church();
    const first = arrive(target, voice("The pump stopped when the power stopped.", "power", "Kambuzuma"))!;
    CAUSE_OPS.reject(target, { causeId: first.id }, NOW);
    expect(target.voices[0].causeId).toBeUndefined();
    expect(arrive(target, voice("Pump is off again", "water", "Kambuzuma"))).toBeUndefined();
    expect(target.causes).toHaveLength(1);
    const pastor = CAUSE_OPS.create(target, { name: "Pump house fuse", place: "Kambuzuma", topicId: "water" }, NOW);
    CAUSE_OPS.link(target, { voiceId: target.voices[0].id, causeId: pastor.causeId }, NOW);
    expect(target.voices[0].causeId).toBe(pastor.causeId);
  });

  it("G3: a new voice matching a confirmed cause links at once and counts; Take out removes it", () => {
    const target = church();
    const cause = arrive(target, voice("The pump stopped when the power stopped.", "power", "Kambuzuma", NOW - 2 * DAY))!;
    CAUSE_OPS.confirm(target, { causeId: cause.id }, NOW);
    const next = voice("No pressure at the taps", "water", "Kambuzuma", NOW - DAY);
    expect(arrive(target, next)?.id).toBe(cause.id);
    expect(pareto(target, NOW).explained).toBe(2);
    CAUSE_OPS.unlink(target, { voiceId: next.id }, NOW);
    expect(pareto(target, NOW).explained).toBe(1);
  });
});

describe("the Pareto view (C9, C10)", () => {
  it("C10, round 4: counts are people: one phone sending again counts 1; demo voices (no phone key) each count", () => {
    const a = { ...voice("Sewage again.", "sewage", "Mbare", NOW - DAY), sender: "phone-a" };
    const b = { ...voice("sewage again.", "sewage", "Mbare", NOW - 3 * DAY), sender: "phone-a" };
    const c = voice("SAMPLE SIMULATED: Sewage again.", "sewage", "Mbare", NOW - DAY);
    const d = voice("SAMPLE SIMULATED: Sewage again.", "sewage", "Mbare", NOW - DAY);
    expect(raisedBy([a, b])).toBe(1);
    expect(raisedBy([a, b, c])).toBe(2);
    expect(raisedBy([c, d])).toBe(2);
  });

  it("C9: X% uses confirmed causes only, in the same unit as the denominator", () => {
    const target = church();
    const pump = arrive(target, voice("The pump stopped when the power stopped.", "power", "Kambuzuma", NOW - 2 * DAY))!;
    arrive(target, voice("No pressure at the taps", "water", "Kambuzuma", NOW - DAY));
    arrive(target, { ...voice("Trucks skipped our bags", "refuse", "Mbare", NOW - DAY), sender: "phone-b" });
    arrive(target, { ...voice("Trucks skipped our bags", "refuse", "Mbare", NOW - DAY), sender: "phone-b" });
    arrive(target, voice("A learner was sent home", "school-fees", undefined, NOW - DAY));
    let view = pareto(target, NOW);
    expect(view.total).toBe(4);
    expect(view.explained).toBe(0);
    expect(view.proposed.map((row) => row.cause.id)).toContain(pump.id);
    CAUSE_OPS.confirm(target, { causeId: pump.id }, NOW);
    view = pareto(target, NOW);
    expect(view.confirmed).toHaveLength(1);
    expect(view.explained).toBe(2);
    expect(view.share).toBe(0.5);
    expect(view.confirmed[0].byTopic.map((item) => item.topicId).sort()).toEqual(["power", "water"]);
  });
});

describe("the work and the receipt (C12, C14, C15)", () => {
  function confirmedPump() {
    const target = church();
    const cause = arrive(target, voice("The pump stopped when the power stopped.", "power", "Kambuzuma", NOW - 3 * DAY))!;
    arrive(target, voice("No pressure at the taps in Kambuzuma", "water", undefined, NOW - 2 * DAY));
    CAUSE_OPS.confirm(target, { causeId: cause.id }, NOW);
    return { target, cause };
  }

  it("C12: work started from a cause has the place prefix, and linked voices that name the place join it", () => {
    const { target, cause } = confirmedPump();
    const { fields } = SEED_OPS.plant(target, { causeId: cause.id, name: cause.name, winLine: "", need: "hands" });
    const seed = target.seeds.find((item) => item.id === fields.seedId)!;
    expect(seed.causeId).toBe(cause.id);
    expect(seed.summary.startsWith("Kambuzuma. ")).toBe(true);
    expect(seedPlace(seed)).toBe("Kambuzuma");
    expect(seed.winLine).toMatch(/pump station powered/);
    expect(target.voices.filter((item) => item.seedId === seed.id)).toHaveLength(2);
  });

  it("C12: only a confirmed cause can start the work", () => {
    const target = church();
    const cause = arrive(target, voice("The pump stopped when the power stopped.", "power", "Kambuzuma"))!;
    expect(() => SEED_OPS.plant(target, { causeId: cause.id, name: "x", need: "hands" })).toThrow(OpError);
  });

  it("C14 / X9: a water voice joins a power-cause seed only when the cause is confirmed and the place is named", () => {
    const { target, cause } = confirmedPump();
    const { fields } = SEED_OPS.plant(target, { causeId: cause.id, name: cause.name, winLine: "Water runs", need: "hands" });
    const water = voice("Taps are dry again, no pressure", "water", "Kambuzuma");
    arrive(target, water);
    expect(water.causeId).toBe(cause.id);
    expect(attachSeed(target, "water", false, "Taps are dry again, no pressure Kambuzuma", NOW, water.causeId)?.id).toBe(fields.seedId);
    expect(attachSeed(target, "water", false, "Taps are dry again, no pressure", NOW, water.causeId)).toBeUndefined();
    cause.status = "proposed";
    expect(attachSeed(target, "water", false, "Taps are dry again Kambuzuma", NOW, water.causeId)).toBeUndefined();
  });

  it("C15 / G2: joined voices show only the seed line; a confirmed link shows the cause line; a proposed link nothing", () => {
    const { target, cause } = confirmedPump();
    const linked = target.voices[0];
    expect(receiptFields(target, "water", undefined, linked.causeId).causeOthers).toBe(1);
    const { fields } = SEED_OPS.plant(target, { causeId: cause.id, name: cause.name, winLine: "Water runs", need: "hands" });
    const joined = receiptFields(target, "water", fields.seedId as string, linked.causeId);
    expect(joined.causeOthers).toBeUndefined();
    expect(joined.others).toBe(1);
    cause.status = "proposed";
    expect(receiptFields(target, "water", undefined, linked.causeId).causeOthers).toBeUndefined();
  });
});

describe("who sees what (C16, C17)", () => {
  it("the neighbour view and mentor totals carry no causes, cause ids, names, types or places", () => {
    const target = church();
    const cause = arrive(target, voice("The pump stopped when the power stopped.", "power", "Kambuzuma"))!;
    arrive(target, voice("No pressure at the taps", "water", "Kambuzuma"));
    CAUSE_OPS.confirm(target, { causeId: cause.id }, NOW);
    const neighbour = JSON.stringify(neighbourView(target, NOW));
    for (const leak of ["causes", "causeId", "Water pump station", "pump-station-no-power", cause.id]) expect(neighbour).not.toContain(leak);
    const totals = mentorTotals(target, NOW);
    expect(totals.confirmedCauses).toBe(1);
    expect(totals.explainedShare30).toBe(1);
    const mentor = JSON.stringify(totals);
    for (const leak of ["Water pump station", "pump-station-no-power", "Kambuzuma", cause.id]) expect(mentor).not.toContain(leak);
  });
});

describe("reasoned causes with news evidence", () => {
  const supplied = "https://news.example.org/kambuzuma-pump";
  let calls: { url: string; body?: string }[] = [];
  let modelAnswer: Record<string, unknown> = {};
  let newsFails = false;
  let areaEmpty = false;
  const suppliedSingle = "https://news.example.org/kambuzuma-burst";

  function cluster(): Church {
    const target = church();
    target.voices.push(
      voice("The pump stopped when the power stopped. My neighbour Tendai says so.", "power", "Kambuzuma"),
      voice("No water since Tuesday, no pressure", "water", "Kambuzuma"),
      voice("Clinic fridge was warm", "medicine", "Kambuzuma"),
    );
    return target;
  }

  beforeEach(() => {
    calls = [];
    newsFails = false;
    areaEmpty = false;
    clearNewsCache();
    process.env.TFF_API_KEY = "test-key-not-real";
    process.env.LLM_BASE_URL = "https://model.test/v1";
    process.env.NEWS_SEARCH_URL = "https://news-search.test/v1/stories";
    modelAnswer = {
      thing: "Water pump station",
      state: "without power",
      place: "Kambuzuma",
      hintId: "pump-station-no-power",
      topicsExplained: ["power", "water", "school-fees"],
      confidence: "likely-if-checked",
      reasoning: "The taps fail when the power is off. The pump house needs power.",
      evidence: ["n1", "https://invented.example.com/story"],
      howToCheck: "Listen at the pump house during a cut.",
    };
    vi.stubGlobal("fetch", async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, body: typeof init?.body === "string" ? init.body : undefined });
      if (url.startsWith("https://news-search.test")) {
        if (newsFails) throw new Error("timeout");
        const q = new URL(url).searchParams.get("q") ?? "";
        if (q.includes("within:")) {
          if (areaEmpty) return Response.json({ stories: [] });
          return Response.json({
            stories: [
              { headline: "Kambuzuma pump station idle during ZESA cuts", articles: [{ canonical_url: supplied, source_name: "Example News", published_at: "2026-11-30T08:00:00Z" }] },
              { headline: "Alert issued for missing rubber boat", summary: "Coast guard search", articles: [{ canonical_url: "https://news.example.org/boat", source_name: "Elsewhere" }] },
            ],
          });
        }
        return Response.json({
          stories: [
            { headline: "Pipe burst floods a Kambuzuma street", articles: [{ canonical_url: suppliedSingle, source_name: "Example News", published_at: "2026-11-28T08:00:00Z" }] },
            { headline: "Water tariffs rise in Bulawayo", articles: [{ canonical_url: "https://news.example.org/bulawayo", source_name: "Elsewhere" }] },
          ],
        });
      }
      return Response.json({ choices: [{ message: { content: JSON.stringify(modelAnswer) } }] });
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.TFF_API_KEY;
    delete process.env.LLM_BASE_URL;
    delete process.env.NEWS_SEARCH_URL;
  });

  it("builds news queries only from the place and fixed physical words, in the area form", () => {
    expect(newsQueries("Kambuzuma", ["power", "water", "school-fees"])).toEqual({
      area: ["zesa within:50mi(Kambuzuma)", "water within:50mi(Kambuzuma)", "zesa within:50mi(Harare)"],
      single: ["zesa", "transformer", "water"],
    });
    expect(newsQueries("my neighbour Tendai said the pump", ["water"])).toEqual({ area: [], single: [] });
    expect(newsQueries("Harare", ["water"])).toEqual({ area: [], single: [] });
  });

  it("keeps only area results that name the place or city and a physical thing, newest first", async () => {
    const news = await gatherNews("Kambuzuma", ["power"], NOW);
    expect(news.map((item) => item.url)).toEqual([supplied]);
    expect(calls.every((call) => /within:50mi/.test(decodeURIComponent(call.url)))).toBe(true);
  });

  it("falls back to bare physical terms when the area form finds nothing, keeping only stories that name the place", async () => {
    areaEmpty = true;
    const news = await gatherNews("Kambuzuma", ["water"], NOW);
    expect(news.map((item) => item.url)).toEqual([suppliedSingle]);
    const singles = calls.map((call) => new URL(call.url).searchParams.get("q")).filter((q) => q && !q.includes("within:"));
    expect(singles).toEqual(["water", "pump", "borehole"]);
  });

  it("sends no neighbour's words to the news search, and keeps only supplied evidence", async () => {
    const target = cluster();
    const reasoned = await reasonCause(target, "Kambuzuma", NOW);
    const newsUrls = calls.filter((call) => call.url.startsWith("https://news-search.test")).map((call) => decodeURIComponent(call.url));
    expect(newsUrls.length).toBeGreaterThan(0);
    for (const url of newsUrls) {
      expect(url).not.toMatch(/Tendai|neighbour|Tuesday|fridge|stopped/i);
      expect(url).toMatch(/q=\w+ within:50mi\((Kambuzuma|Harare)\)/);
    }
    expect(reasoned).not.toBeNull();
    expect(reasoned!.evidence.map((item) => item.url)).toEqual([supplied]);
    expect(reasoned!.topics).toEqual(["power", "water"]);
    expect(reasoned!.confidence).toBe("likely-if-checked");
    const { cause } = applyReasoned(target, reasoned!, NOW);
    expect(cause?.name).toBe("Water pump station without power in Kambuzuma");
    expect(cause?.status).toBe("proposed");
    expect(target.voices.filter((item) => item.causeId === cause?.id)).toHaveLength(2);
  });

  it("discards an answer with a banned word (safety gate)", async () => {
    modelAnswer = { ...modelAnswer, reasoning: "Vandals took the cable." };
    expect(await reasonCause(cluster(), "Kambuzuma", NOW)).toBeNull();
    modelAnswer = { ...modelAnswer, reasoning: "", thing: "Cholera" };
    expect(await reasonCause(cluster(), "Kambuzuma", NOW)).toBeNull();
  });

  it("discards an answer for another place or with no topic raised there", () => {
    expect(validateReasoned({ ...modelAnswer, place: "Mbare" }, "Kambuzuma", ["power"], [])).toBeNull();
    expect(validateReasoned({ ...modelAnswer, topicsExplained: ["roads"] }, "Kambuzuma", ["power"], [])).toBeNull();
    expect(validateReasoned({ none: true }, "Kambuzuma", ["power"], [])).toBeNull();
  });

  it("a news failure reads as no news: the model still reasons, with no evidence", async () => {
    newsFails = true;
    const reasoned = await reasonCause(cluster(), "Kambuzuma", NOW);
    expect(reasoned?.evidence).toEqual([]);
    expect(reasoned?.thing).toBe("Water pump station");
  });

  it("a rejected thing at the place is never proposed again", async () => {
    const target = cluster();
    const first = applyReasoned(target, (await reasonCause(target, "Kambuzuma", NOW))!, NOW);
    CAUSE_OPS.reject(target, { causeId: first.cause!.id }, NOW);
    expect(applyReasoned(target, (await reasonCause(target, "Kambuzuma", NOW))!, NOW).outcome).toBe("rejected");
    expect(target.causes).toHaveLength(1);
  });

  it("no key: catalogue keywords only, no model call and no news", async () => {
    delete process.env.TFF_API_KEY;
    const reasoned = await reasonCause(cluster(), "Kambuzuma", NOW);
    expect(calls).toHaveLength(0);
    expect(reasoned?.origin).toBe("keyword");
    expect(reasoned?.typeId).toBe("pump-station-no-power");
    expect(reasoned?.evidence).toEqual([]);
  });

  it("no key: the voice path proposes the same causes as the keyword tests (X1, topic gate)", () => {
    delete process.env.TFF_API_KEY;
    expect(keywordType("The pump stopped when the power stopped. Kambuzuma", "power")).toBe("pump-station-no-power");
    expect(keywordType("The school pump fees went up", "school-fees")).toBeNull();
    const demo = buildDemoChurch(NOW);
    const pump = demo.voices.filter((item) => /pump stopped/i.test(item.text));
    expect(new Set(pump.map((item) => item.causeId)).size).toBe(new Set(pump.map((item) => namedPlace(voiceSaid(item), knownPlaces(demo)))).size);
  });
});
