import { describe, expect, it, vi } from "vitest";
import type { Church, Seed } from "@/lib/domain";

/*
 * Round-1 steward and mentor fixes. A small in-memory D1 stands in for the Worker binding so the
 * handover route runs for real: passphrase, church key, sessions and the church doc.
 */
type Row = { id: string; doc: string; version: number; steward_hash: string | null; steward_salt: string | null; steward_epoch: number; nostr_enabled: number; nostr_key_enc: string | null };
const rows = new Map<string, Row>();

function statement(sql: string) {
  let args: unknown[] = [];
  const api = {
    bind: (...values: unknown[]) => {
      args = values;
      return api;
    },
    first: async () => {
      const row = rows.get(String(args[args.length - 1] ?? args[0]));
      if (!row) return null;
      if (/SELECT doc, version/.test(sql)) return { doc: row.doc, version: row.version };
      if (/SELECT steward_hash/.test(sql)) return { steward_hash: row.steward_hash, steward_salt: row.steward_salt, steward_epoch: row.steward_epoch };
      if (/SELECT nostr_key_enc, nostr_enabled/.test(sql)) return { nostr_key_enc: row.nostr_key_enc, nostr_enabled: row.nostr_enabled };
      if (/SELECT nostr_enabled/.test(sql)) return { nostr_enabled: row.nostr_enabled };
      throw new Error(`fake D1: ${sql}`);
    },
    run: async () => {
      let changes = 0;
      if (/UPDATE churches SET steward_hash = \?, steward_salt = \?, steward_epoch = \?, nostr_key_enc = \?/.test(sql)) {
        const [hash, salt, epoch, enc, , id, expected] = args as [string, string, number, string, number, string, number];
        const row = rows.get(id);
        if (row && row.steward_epoch === expected) Object.assign(row, { steward_hash: hash, steward_salt: salt, steward_epoch: epoch, nostr_key_enc: enc }, (changes = 1) && {});
      } else if (/UPDATE churches SET steward_hash/.test(sql)) {
        const [hash, salt, epoch, , id, expected] = args as [string, string, number, number, string, number];
        const row = rows.get(id);
        if (row && row.steward_epoch === expected) Object.assign(row, { steward_hash: hash, steward_salt: salt, steward_epoch: epoch }, (changes = 1) && {});
      } else if (/UPDATE churches SET doc/.test(sql)) {
        const [doc, , , id, version] = args as [string, string, number, string, number];
        const row = rows.get(id);
        if (row && row.version === version) Object.assign(row, { doc, version: version + 1 }, (changes = 1) && {});
      } else if (/UPDATE churches SET nostr_key_enc/.test(sql)) {
        const [enc, , id] = args as [string, number, string];
        const row = rows.get(id);
        if (row) Object.assign(row, { nostr_key_enc: enc }, (changes = 1) && {});
      } else {
        throw new Error(`fake D1: ${sql}`);
      }
      return { meta: { changes } };
    },
  };
  return api;
}

const SECRETS: Record<string, string> = { SESSION_SECRET: "test-session-secret", KEY_ENC_SECRET: "test-key-secret" };
vi.mock("@/lib/cf", () => ({
  cf: () => ({ env: { DB: { prepare: statement } }, ctx: { waitUntil: () => undefined } }),
  secret: (name: string) => SECRETS[name],
  background: () => undefined,
}));

const { buildDemoChurch } = await import("@/lib/import-history");
const { OpError, SEED_OPS } = await import("@/lib/seed-ops");
const { looksLikeActivity } = await import("@/lib/harvest-goal");
const { calendarDay, daysFromToday, DAY_ZONE } = await import("@/lib/calendar");
const { formatDate } = await import("@/lib/i18n");
const { VERSES, verseReference } = await import("@/lib/scripture");
const { mentorNeed, mentorSeeds, QUIET_DAYS } = await import("@/lib/mentor");
const { plainWords } = await import("@/lib/milestones");
const auth = await import("@/lib/auth");
const nostr = await import("@/lib/nostr");

const NOW = Date.UTC(2026, 11, 4);

function church(): Church {
  return buildDemoChurch(NOW);
}

/** A growing seed with an approved milestone in progress. */
function seedInProgress(source: Church): Seed {
  const seed = source.seeds.find((item) => item.stage !== "harvest" && !item.closed)!;
  for (const milestone of seed.milestones) if (milestone.status === "now") milestone.status = "next";
  seed.milestones.push({ id: "m-test", n: 99, title: "Gather evidence", status: "now", tasks: [] });
  seed.stage = "sprout";
  return seed;
}

describe("what happened", () => {
  for (const outcome of ["partly", "didnt"] as const) {
    it(`${outcome} keeps the milestone open and the stage where it was`, () => {
      const source = church();
      const seed = seedInProgress(source);
      const done = seed.milestones.filter((item) => item.status === "done").length;
      SEED_OPS.happened(source, { seedId: seed.id, outcome, note: "The office was closed." });
      const milestone = seed.milestones.find((item) => item.id === "m-test")!;
      expect(milestone.status).toBe("now");
      expect(milestone.outcome).toBe(outcome);
      expect(seed.stage).toBe("sprout");
      expect(seed.milestones.filter((item) => item.status === "done").length).toBe(done);
      expect(seed.history.at(-1)).toMatchObject({ kind: "step", outcome });
    });
  }

  it("worked marks the milestone done and grows the seed one stage, never to harvest", () => {
    const source = church();
    const seed = seedInProgress(source);
    SEED_OPS.happened(source, { seedId: seed.id, outcome: "worked" });
    expect(seed.milestones.find((item) => item.id === "m-test")!.status).toBe("done");
    expect(seed.stage).toBe("plant");
  });

  it("refuses when no milestone is approved (a proposal is never marked done)", () => {
    const source = church();
    const seed = source.seeds.find((item) => item.stage !== "harvest" && !item.closed)!;
    seed.milestones = seed.milestones.map((item) => (item.status === "now" ? { ...item, status: "proposed" as const } : item));
    expect(() => SEED_OPS.happened(source, { seedId: seed.id, outcome: "didnt" })).toThrow(OpError);
    expect(seed.milestones.some((item) => item.status === "proposed")).toBe(true);
  });

  it("a harvested seed proposes nothing more", () => {
    const source = church();
    const seed = seedInProgress(source);
    seed.milestones.push({ id: "m-prop", n: 100, title: "No reply yet — ask again", status: "proposed", tasks: [] });
    SEED_OPS.harvest(source, { seedId: seed.id, story: "Fixed." });
    expect(seed.milestones.some((item) => item.status === "proposed")).toBe(false);
  });
});

describe("harvest goal", () => {
  it("flags activities, not outcomes", () => {
    for (const line of ["Meet the headmaster about the levy", "Write a letter to the council", "The council promises a crew", "A meeting with the ward office"]) {
      expect(looksLikeActivity(line), line).toBe(true);
    }
    for (const line of ["The broken sewer line is repaired and stays dry", "The learner stays in class", "Taps run clear for 4 weeks", "The meeting hall roof is fixed", ""]) {
      expect(looksLikeActivity(line), line).toBe(false);
    }
  });

  it("can be changed after planting, and every change is kept", () => {
    const source = church();
    const seed = seedInProgress(source);
    const before = seed.goal?.line || seed.winLine;
    SEED_OPS.goal(source, { seedId: seed.id, winLine: "The burst stays dry for a month" });
    expect(seed.winLine).toBe("The burst stays dry for a month");
    expect(seed.goal?.line).toBe("The burst stays dry for a month");
    expect(seed.goalChanges).toEqual([{ at: expect.any(Number), from: before, to: "The burst stays dry for a month" }]);
    expect(mentorSeeds(source, NOW).find((item) => item.id === seed.id)?.goalChanges).toHaveLength(1);
  });

  it("a seed planted outside the list names no office and takes the pastor's words as its subtitle", () => {
    const source = church();
    SEED_OPS.plant(source, { topicId: "other", name: "Church roof", winLine: "The roof no longer leaks in the rain", need: "hands" });
    const seed = source.seeds[0];
    expect(seed.topicId).toBe("other");
    expect(seed.goal?.who).toBe("");
    expect(seed.summary).toBe("The roof no longer leaks in the rain");
  });
});

describe("handover", () => {
  async function setUp(passphrase: string) {
    const doc = church();
    const key = await nostr.newChurchKey();
    doc.pubkey = key.pubkey;
    const { hash, salt } = await auth.hashPassphrase(passphrase);
    rows.set("test-church", { id: "test-church", doc: JSON.stringify({ ...doc, id: "test-church" }), version: 1, steward_hash: hash, steward_salt: salt, steward_epoch: 0, nostr_enabled: 0, nostr_key_enc: key.enc });
  }

  async function cookie(epoch: number) {
    return (await auth.sessionCookie("test-church", epoch)).split(";")[0];
  }

  function post(url: string, body: unknown, cookieHeader: string) {
    return new Request(`http://127.0.0.1${url}`, { method: "POST", headers: { "Content-Type": "application/json", cookie: cookieHeader }, body: JSON.stringify(body) });
  }

  it("rotates the church key with the passphrase; the old 24 words no longer belong to the church and cannot be restored", async () => {
    await setUp("old-passphrase-1");
    const passphraseRoute = await import("@/app/api/steward/passphrase/route");
    const keyRoute = await import("@/app/api/steward/key/route");
    const oldWords = await nostr.exportMnemonic("test-church");
    expect(oldWords?.split(" ")).toHaveLength(24);

    const handed = await passphraseRoute.POST(post("/api/steward/passphrase", { current: "old-passphrase-1", next: "new-passphrase-2", handover: true }, await cookie(0)));
    expect(handed.status).toBe(200);
    expect(await handed.json()).toMatchObject({ ok: true, rotated: true });

    const newWords = await nostr.exportMnemonic("test-church");
    expect(newWords).not.toBe(oldWords);
    const doc = JSON.parse(rows.get("test-church")!.doc) as Church;
    const oldPub = nostr.keyFromMnemonic(oldWords!)!.pubkey;
    expect(doc.pubkey).toBe(nostr.keyFromMnemonic(newWords!)!.pubkey);
    expect(doc.retiredKeys).toContain(oldPub);

    /* The outgoing pastor's session is over, and the new pastor cannot be talked into restoring the old words. */
    expect((await keyRoute.POST(post("/api/steward/key", { op: "reveal", passphrase: "old-passphrase-1" }, await cookie(0)))).status).toBe(401);
    const restored = await keyRoute.POST(post("/api/steward/key", { op: "restore", mnemonic: oldWords, passphrase: "new-passphrase-2" }, await cookie(1)));
    expect(restored.status).toBe(403);
    expect(await restored.json()).toMatchObject({ code: "retiredKey" });
    expect(await nostr.exportMnemonic("test-church")).toBe(newWords);
  });

  it("a plain passphrase change keeps the key", async () => {
    await setUp("old-passphrase-1");
    const passphraseRoute = await import("@/app/api/steward/passphrase/route");
    const before = await nostr.exportMnemonic("test-church");
    const changed = await passphraseRoute.POST(post("/api/steward/passphrase", { current: "old-passphrase-1", next: "new-passphrase-2" }, await cookie(0)));
    expect(changed.status).toBe(200);
    expect(await nostr.exportMnemonic("test-church")).toBe(before);
  });
});

describe("calendar days", () => {
  it("a picked date reads as the same day in every time zone", () => {
    const at = calendarDay("2027-03-28")!;
    for (const zone of ["America/Los_Angeles", "Africa/Harare", "Africa/Nairobi", "Pacific/Honolulu", "Asia/Tokyo"]) {
      expect(new Intl.DateTimeFormat("en-GB", { day: "numeric", timeZone: zone }).format(at), zone).toBe("28");
    }
    expect(formatDate(at, "en", "dayMonthLong", DAY_ZONE)).toBe("28 March");
    expect(formatDate(at, "sn", "dayMonthLong", DAY_ZONE)).toMatch(/^28 /);
    /* The old way: midnight UTC is the 27th in Los Angeles. */
    expect(new Intl.DateTimeFormat("en-GB", { day: "numeric", timeZone: "America/Los_Angeles" }).format(new Date("2027-03-28"))).toBe("27");
  });

  it("refuses impossible dates and counts days from the reader's own today", () => {
    expect(calendarDay("2027-02-30")).toBeNull();
    expect(calendarDay("soon")).toBeNull();
    const today = new Date(2027, 0, 31, 23, 30);
    expect(new Date(daysFromToday(14, today)).toISOString().slice(0, 10)).toBe("2027-02-14");
  });
});

describe("scripture", () => {
  it("every verse has KJV text and a reference in English, chiShona and isiNdebele", () => {
    for (const id of Object.keys(VERSES) as (keyof typeof VERSES)[]) {
      expect(VERSES[id].kjv.length).toBeGreaterThan(10);
      const en = verseReference(id, "en");
      expect(en).toMatch(/^[1-3]? ?[A-Z][a-z]+ \d+:\d+(–\d+)?$/);
      for (const locale of ["sn", "nd"] as const) {
        const ref = verseReference(id, locale);
        expect(ref, `${id} ${locale}`).toMatch(/\d+:\d+$/);
        expect(ref.split(" ").slice(-1)[0]).toBe(en.split(" ").slice(-1)[0]);
      }
    }
  });

  it("keeps away from sowing, reaping and rising up", () => {
    for (const verse of Object.values(VERSES)) expect(verse.kjv).not.toMatch(/\b(sow|soweth|reap|rise|oppressed|captives|poor)\b/i);
  });
});

describe("mentor", () => {
  it("a resting seed is never quiet; names only when the seed list is shared", () => {
    const source = church();
    const seed = seedInProgress(source);
    seed.history = [{ id: "old", at: NOW - (QUIET_DAYS + 5) * 86400000, kind: "planted", text: "Planted." }];
    seed.createdAt = NOW - 100 * 86400000;
    const shared = mentorNeed(source, true, NOW);
    expect(shared.quietSeeds?.some((item) => item.name === seed.name)).toBe(true);
    const totals = mentorNeed(source, false, NOW);
    expect(totals.quietSeeds).toBeUndefined();
    expect(totals.quiet).toBe(shared.quiet);
    seed.fallowUntil = NOW + 86400000;
    expect(mentorNeed(source, true, NOW).quietSeeds?.some((item) => item.name === seed.name)).toBeFalsy();
  });

  it("lists growing seeds first", () => {
    const statuses = mentorSeeds(church(), NOW).map((seed) => seed.status);
    const order = ["growing", "resting", "harvested", "closed"];
    expect([...statuses].sort((a, b) => order.indexOf(a) - order.indexOf(b))).toEqual(statuses);
  });
});

describe("plain words", () => {
  it("no campaign or register words reach the pastor's or mentor's screens from the simulated history", () => {
    const json = JSON.stringify(church());
    expect(json).not.toMatch(/escalat|delegation|media note|named and dated|louder demand|Cultivators checked/i);
    expect(plainWords("No reply — escalate")).toBe("No reply yet — ask again");
  });
});
