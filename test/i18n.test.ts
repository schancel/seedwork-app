import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  AVAILABLE_LOCALES,
  DICTIONARIES,
  MESSAGE_KEYS,
  coverage,
  cookieLocale,
  formatDate,
  formatMessage,
  fromAcceptLanguage,
  makeT,
  negotiateLocale,
  requestLocale,
  tEn,
  type MessageKey,
} from "@/lib/i18n";
import { en } from "@/lib/i18n/messages/en";
import { entryText, meterLabel, outcomeCopy } from "@/lib/domain";
import { PATH_TEXT, progressLine } from "@/lib/milestones";
import { causeText } from "@/lib/cause-core";
import { loadCauseTypes } from "@/lib/causes";
import { buildDemoChurch } from "@/lib/import-history";
import { LOCAL_LABELS, milestoneLabel } from "@/lib/seed-facts";

const DRAFTS = ["sn", "nd"] as const;

/** Variable names a message uses: `{name}` and `{name, plural|select, …}`. */
function variables(message: string): string[] {
  const names = [...message.matchAll(/\{\s*(\w+)\s*(?:,|\})/g)]
    /* A one-word plural branch ("one {apinda}") is text, not a variable. */
    .filter((match) => !/(?:^|\s)(?:zero|one|two|few|many|other|=\d+)\s*$/.test(message.slice(0, match.index)))
    .map((match) => match[1]);
  return [...new Set(names)].sort();
}

describe("dictionaries", () => {
  it("ships English, chiShona and isiNdebele in the picker, in that order", () => {
    expect(AVAILABLE_LOCALES.slice(0, 3)).toEqual(["en", "sn", "nd"]);
  });

  for (const code of DRAFTS) {
    it(`${code} covers at least 95% of the English keys`, () => {
      const share = coverage(code);
      console.info(`${code} coverage: ${(share * 100).toFixed(1)}% of ${MESSAGE_KEYS.length} keys`);
      expect(share).toBeGreaterThanOrEqual(0.95);
    });

    it(`every English key resolves in ${code}, falling back to English when missing`, () => {
      const t = makeT(code);
      const dictionary = DICTIONARIES[code] ?? {};
      for (const key of MESSAGE_KEYS) {
        const text = t(key, { count: 2, year: 2026 });
        expect(text, key).not.toBe("");
        expect(text, key).not.toBe(key);
        if (!dictionary[key]) expect(text, key).toBe(tEn(key, { count: 2, year: 2026 }));
      }
    });

    it(`${code} has no key that English lacks, and uses the same placeholders`, () => {
      const dictionary = DICTIONARIES[code] ?? {};
      for (const [key, value] of Object.entries(dictionary)) {
        expect(Object.hasOwn(en, key), key).toBe(true);
        expect(variables(value as string), key).toEqual(variables(en[key as MessageKey]));
      }
    });

    it(`${code} never uses the offering words for seed, sow or harvest`, () => {
      const banned = /\b(mbeu|imbewu|dyara|kudyara|hlanyela|goho|kukohwa|isivuno|ukuvuna|chegumi|okweshumi)\b/i;
      for (const [key, value] of Object.entries(DICTIONARIES[code] ?? {})) expect(banned.test(value as string), key).toBe(false);
    });

    it(`${code} files carry the draft header`, () => {
      const dir = join(__dirname, "..", "lib", "i18n", "messages", code);
      for (const file of readdirSync(dir)) {
        expect(readFileSync(join(dir, file), "utf8").startsWith("// DRAFT: machine-drafted, needs native-speaker review before real use"), file).toBe(true);
      }
    });
  }
});

describe("formatMessage", () => {
  it("substitutes names and leaves unknown ones visible", () => {
    expect(formatMessage("Hello {name}", { name: "Hills" })).toBe("Hello Hills");
    expect(formatMessage("Hello {name}")).toBe("Hello {name}");
  });

  it("picks the plural branch and replaces #", () => {
    const text = "{count, plural, =0 {Nobody yet.} one {Neighbours raised this once.} other {Neighbours raised this # times.}}";
    expect(formatMessage(text, { count: 0 })).toBe("Nobody yet.");
    expect(formatMessage(text, { count: 1 })).toBe("Neighbours raised this once.");
    expect(formatMessage(text, { count: 25 })).toBe("Neighbours raised this 25 times.");
  });

  it("nests variables inside a plural branch", () => {
    expect(formatMessage("{count, plural, one {# win since {year}} other {# wins since {year}}}", { count: 3, year: 2025 })).toBe("3 wins since 2025");
  });

  it("uses the locale's plural rules, and English when the engine lacks them", () => {
    expect(formatMessage("{count, plural, one {izwi #} other {manzwi #}}", { count: 1 }, "sn")).toBe("izwi 1");
    expect(formatMessage("{count, plural, one {izwi #} other {manzwi #}}", { count: 4 }, "sn")).toBe("manzwi 4");
    expect(formatMessage("{count, plural, one {a} other {b}}", { count: 1 }, "zz-not-a-locale")).toBe("a");
  });

  it("selects on a value", () => {
    expect(formatMessage("{kind, select, help {Lend a hand} other {Keep me posted}}", { kind: "help" })).toBe("Lend a hand");
    expect(formatMessage("{kind, select, help {Lend a hand} other {Keep me posted}}", { kind: "posted" })).toBe("Keep me posted");
  });

  it("translates the plurals the neighbour sees", () => {
    expect(tEn("story.raised", { count: 1 })).toBe("Neighbours raised this once.");
    expect(tEn("story.raised", { count: 25 })).toBe("Neighbours raised this 25 times.");
    expect(tEn("receipt.youAndOthers", { count: 25 })).toBe("You and 25 others raised this.");
    expect(makeT("sn")("story.raised", { count: 25 })).toContain("25");
  });
});

describe("locale negotiation", () => {
  it("reads Accept-Language by weight and primary subtag", () => {
    expect(fromAcceptLanguage("sn-ZW,sn;q=0.9,en;q=0.8")).toBe("sn");
    expect(fromAcceptLanguage("en-ZW,en;q=0.9,nd;q=0.8")).toBe("en");
    expect(fromAcceptLanguage("fr;q=0.9,nd;q=0.95")).toBe("nd");
    expect(fromAcceptLanguage("fr,de")).toBeNull();
    expect(fromAcceptLanguage("")).toBeNull();
    expect(fromAcceptLanguage("sn;q=0")).toBeNull();
  });

  it("prefers the cookie, then Accept-Language, then English", () => {
    expect(negotiateLocale({ cookie: "nd", acceptLanguage: "sn" })).toBe("nd");
    expect(negotiateLocale({ cookie: "xh", acceptLanguage: "sn" })).toBe("sn");
    expect(negotiateLocale({ cookie: "garbage", acceptLanguage: "fr" })).toBe("en");
    expect(negotiateLocale({})).toBe("en");
  });

  it("reads the seedwork_lang cookie from a request", () => {
    expect(cookieLocale("a=1; seedwork_lang=sn; b=2")).toBe("sn");
    expect(cookieLocale("seedwork_steward=x")).toBeNull();
    const request = new Request("http://localhost/api/x", { headers: { cookie: "seedwork_lang=nd", "accept-language": "sn" } });
    expect(requestLocale(request)).toBe("nd");
    expect(requestLocale(new Request("http://localhost/api/x", { headers: { "accept-language": "sn-ZW" } }))).toBe("sn");
  });
});

describe("dates", () => {
  const at = Date.UTC(2026, 11, 4, 12);
  it("keeps the English form", () => {
    expect(formatDate(at, "en", "dayMonthYear", "UTC")).toBe("4 Dec 2026");
    expect(formatDate(at, "en", "monthYearLong", "UTC")).toBe("December 2026");
  });
  it("uses the dictionaries' month names for sn and nd", () => {
    expect(formatDate(at, "sn", "dayMonthYear", "UTC")).toBe("4 Zvita 2026");
    expect(formatDate(at, "nd", "dayMonthYear", "UTC")).toBe("4 Mpalakazi 2026");
    expect(formatDate(at, "sn", "monthYear", "UTC")).toBe("Zvita 2026");
    expect(formatDate(at, "nd", "dayMonth", "UTC")).toBe("4 Mpalakazi");
  });
});

describe("domain copy", () => {
  it("translates fixed history lines and leaves the steward's words alone", () => {
    const sn = makeT("sn");
    expect(entryText({ text: "Resting for now." }, sn)).toBe(sn("history.fallow"));
    expect(entryText({ text: "Planted. Harvest when: Taps run clear." }, sn)).toBe(sn("history.plantedWhen", { goal: "Taps run clear" }));
    expect(entryText({ text: "Met the ward councillor at the hall." }, sn)).toBe("Met the ward councillor at the hall.");
    expect(entryText({ text: "worked", outcome: "worked" })).toBe("This step worked.");
    expect(outcomeCopy("partly").sentence).toBe("It helped, but it's not done.");
  });

  it("keeps the English helper output", () => {
    expect(meterLabel({ count: 3, weeks: 1, ready: false })).toBe("3 of 10 voices");
    expect(progressLine({ milestones: [{ status: "done", title: "Gather evidence" }, { status: "now", title: "Meet" }] })).toBe("1 of 2 done. Next: Meet");
    expect(progressLine({ milestones: [{ status: "done", title: "Gather evidence" }] })).toBe("Milestone 1 of 1 done. Gather the facts");
  });
});

/*
 * Round 3, root cause G: translation covered UI strings but not catalogue or stored text, so the cause
 * card and milestone names stayed English in sn and nd. These fail when a cause type, a built-in path
 * title or a demo milestone or task label lacks a chiShona or isiNdebele draft.
 */
describe("catalogue and stored text (round 3, G)", () => {
  it("every cause type has sn and nd thing, state and how-to-check", () => {
    const types = loadCauseTypes();
    expect(types.length).toBeGreaterThan(0);
    for (const type of types) {
      for (const code of DRAFTS) {
        expect(type.local[code].thing, `${type.id} ${code} thing`).toBeTruthy();
        expect(type.local[code].state, `${type.id} ${code} state`).toBeTruthy();
        expect(type.local[code].howToCheck, `${type.id} ${code} howToCheck`).toBeTruthy();
        expect(type.local[code].howToCheck, `${type.id} ${code} howToCheck is not the English`).not.toBe(type.howToCheck);
      }
    }
  });

  it("every catalogue cause in the demo renders in sn and nd, never the English name", () => {
    const church = buildDemoChurch(Date.UTC(2026, 11, 4));
    expect((church.causes ?? []).length).toBeGreaterThan(0);
    for (const cause of church.causes ?? []) {
      for (const code of DRAFTS) {
        const t = makeT(code);
        const shown = causeText(cause, code, (vars) => t("pastor.causes.nameFor", vars));
        expect(shown.name, `${cause.name} in ${code}`).not.toBe(cause.name);
        expect(shown.name).toContain(cause.place);
      }
    }
  });

  it("every built-in path title and every demo milestone and task label has sn and nd", () => {
    const church = buildDemoChurch(Date.UTC(2026, 11, 4));
    const titles = new Set<string>(PATH_TEXT);
    for (const seed of church.seeds) for (const milestone of seed.milestones) [milestone.title, ...milestone.tasks.map((task) => task.title)].forEach((title) => titles.add(title));
    for (const title of titles) {
      const label = milestoneLabel(title);
      for (const code of DRAFTS) {
        expect(LOCAL_LABELS[label]?.[code], `${code}: "${label}"`).toBeTruthy();
        expect(milestoneLabel(title, code)).not.toBe(label);
      }
    }
    /* Labelling an already-made label again, in any language, gives the same text (the /c pages label the view's labels). */
    expect(milestoneLabel(milestoneLabel("Voices reach the steward"), "sn")).toBe(milestoneLabel("Voices reach the steward", "sn"));
  });

  it("progress lines label milestones in the reader's language", () => {
    expect(progressLine({ milestones: [{ status: "done", title: "Gather evidence" }] }, makeT("sn"))).toContain(LOCAL_LABELS["Gather the facts"].sn);
  });
});
