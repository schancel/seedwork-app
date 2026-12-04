#!/usr/bin/env node
/**
 * Writes docs/i18n/review-<code>.md: every safety-critical string, English beside the draft,
 * with a box for the reviewer to tick. Run after changing a dictionary:
 *   node scripts/i18n-review.mjs sn nd
 * The key list lives below, grouped by checklist section (docs/i18n/README.md).
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const NAMES = { sn: "chiShona", nd: "isiNdebele" };

export const SAFETY = {
  "1. Who sees what": [
    "voice.anonymous",
    "voice.areaOnlyPastor",
    "voice.tagline",
  ],
  "2. Rough-area consent": ["voice.addArea", "voice.area.finding", "voice.area.added", "voice.area.failed"],
  "3. Sign-in and handover": ["common.signIn", "common.signOut", "common.passphrase", "common.churchCode", "common.mentorName", "common.tooManyTries"],
  "4. Nostr warning": [],
  "5. Simulated / demo labels": ["demo.title", "demo.line", "demo.use"],
  /* Root causes. The drafts use chikonzero (sn) and imbangela (nd) for "cause": check that neither leans towards "who is to blame". */
  "6. The word for cause (chikonzero / imbangela): NEEDS NATIVE-SPEAKER CHECK": ["receipt.mayShareCause"],
};

/** Keys from the steward and mentor sides, merged in by section. */
export const MORE = {
  "1. Who sees what": [
    "receipt.mayShareCause",
    "mentor.home.causes",
    "mentor.home.line",
    "mentor.link.line",
    "mentor.kept.who",
    "mentor.church.notShared",
    "mentor.church.shared",
    "mentor.question.addedWords",
    "mentor.question.words",
    "mentor.question.factsOnly",
    "mentor.question.inGuide",
    "mentor.question.shareWarning",
    "errors.forbidden",
    "pastor.more.map",
    "pastor.map.line",
    "pastor.map.none",
    "pastor.voices.roughArea",
    "pastor.ask.sees",
    "pastor.ask.include",
    "pastor.mentors.line",
    "pastor.mentors.share",
    "pastor.mentors.code",
    "pastor.mentors.removeQ",
    "pastor.share.churchMessage",
    "pastor.share.seedMessage",
    "pastor.next.share.sentence",
  ],
  "3. Sign-in and handover": [
    "mentor.signIn.title",
    "mentor.signIn.wrong",
    "errors.wrongChurchLogin",
    "errors.wrongMentorLogin",
    "errors.tooManyTries",
    "errors.signIn",
    "errors.passphraseShort",
    "errors.currentPassphraseWrong",
    "errors.passphraseWrong",
    "errors.noKey",
    "errors.badKeyWords",
    "errors.badInviteCode",
    "errors.crossSite",
    "pastor.signIn.title",
    "pastor.signIn.demoLine",
    "pastor.signIn.wrong",
    "pastor.key.title",
    "pastor.key.line",
    "pastor.key.passLabel",
    "pastor.key.show",
    "pastor.key.words",
    "pastor.key.download",
    "pastor.restore.title",
    "pastor.restore.line",
    "pastor.restore.words",
    "pastor.restore.button",
    "pastor.settings.keyNotShown",
    "pastor.settings.restored",
    "pastor.settings.notRestored",
    "pastor.handover.title",
    "pastor.handover.line",
    "pastor.handover.current",
    "pastor.handover.new",
    "pastor.handover.change",
    "pastor.settings.passChanged",
    "pastor.settings.passNotChanged",
    "pastor.settings.signOutLine",
    "pastor.settings.reset",
    "pastor.settings.resetDone",
  ],
  "4. Nostr warning": ["pastor.nostr.title", "pastor.nostr.line", "pastor.nostr.ifOn", "pastor.nostr.offLine", "pastor.nostr.on", "pastor.nostr.off", "errors.publicBlame", "errors.causeBlame"],
  "5. Simulated / demo labels": ["pastor.map.simulated", "pastor.story.simulated", "pastor.causes.simulatedTag", "pastor.causes.simulated", "seed.visitorPlant", "scripture.inEnglish"],
  "6. The word for cause (chikonzero / imbangela): NEEDS NATIVE-SPEAKER CHECK": [
    "mentor.home.causes",
    "pastor.causes.headline",
    "pastor.causes.empty",
    "pastor.causes.possibleTitle",
    "pastor.causes.yes",
    "pastor.causes.warn",
    "pastor.causes.none",
    "pastor.causes.found",
    "pastor.causes.already",
    "pastor.causes.nameFor",
    "pastor.seed.likelyCause",
  ],
};

/** Catalogue drafts in brain/causes (thing, state, how to check), round 3 G. */
function causeRows(code) {
  const dir = path.join(ROOT, "brain/causes");
  const rows = [];
  for (const file of fs.readdirSync(dir).sort()) {
    if (file === "README.md") continue;
    const text = fs.readFileSync(path.join(dir, file), "utf8");
    const field = (name) => (text.match(new RegExp(`^${name}:\\s*(.*)$`, "m")) ?? [])[1]?.trim() ?? "";
    const section = (heading) => (text.match(new RegExp(`^## ${heading}\\s*\\n([^]*?)(?=^## |$(?![\\s\\S]))`, "m")) ?? [])[1]?.trim() ?? "";
    const id = file.replace(/\.md$/, "");
    rows.push([`${id} name`, `${field("thing")} ${field("state")}`, `${field(`thing_${code}`)} ${field(`state_${code}`)}`.trim()]);
    rows.push([`${id} how to check`, section("How to check"), section(`How to check \\(${code}\\)`)]);
  }
  return rows;
}

/** Milestone and task labels (lib/seed-facts.ts LOCAL_LABELS), round 3 G. */
function labelRows(code) {
  const text = fs.readFileSync(path.join(ROOT, "lib/seed-facts.ts"), "utf8");
  const block = text.slice(text.indexOf("export const LOCAL_LABELS"));
  return [...block.matchAll(/^\s*"((?:[^"\\]|\\.)*)": \{ sn: "((?:[^"\\]|\\.)*)", nd: "((?:[^"\\]|\\.)*)" \},$/gm)].map((m) => [m[1], m[1], code === "sn" ? m[2] : m[3]]);
}

function load(code) {
  const dir = path.join(ROOT, "lib/i18n/messages", code);
  const out = {};
  for (const file of fs.readdirSync(dir)) {
    if (file === "index.ts") continue;
    const text = fs.readFileSync(path.join(dir, file), "utf8");
    for (const m of text.matchAll(/^\s*"([\w.]+)":\s*\n?\s*"((?:[^"\\]|\\.)*)",?$/gm)) out[m[1]] = m[2].replace(/\\"/g, '"').replace(/\\\\/g, "\\");
  }
  return out;
}

const cell = (s) => (s ?? "").replace(/\|/g, "\\|");

const en = load("en");
for (const code of process.argv.slice(2)) {
  const draft = load(code);
  const lines = [
    `# ${NAMES[code] ?? code} review: safety-critical strings`,
    "",
    `Generated by \`node scripts/i18n-review.mjs ${code}\` from \`lib/i18n/messages/\`. Do not edit by hand: fix the dictionary, then regenerate.`,
    "",
    `The ${NAMES[code] ?? code} dictionary is a machine draft. A native speaker ticks each line when the draft says exactly what the English says, no more and no less, in words a neighbour or pastor would use. Check especially: it must not promise more privacy than the English; "rough area" must read as rough and optional; nothing may sound like an offering request (mbeu / imbewu, goho / isivuno) or political organising. See the glossary in \`docs/i18n/README.md\`.`,
    "",
    "Placeholders in `{braces}` must stay as they are; `#` is the number.",
    "",
  ];
  let missing = 0;
  for (const [section, keys] of Object.entries(SAFETY)) {
    const all = [...keys, ...(MORE[section] ?? [])];
    lines.push(`## ${section}`, "");
    if (!all.length) {
      lines.push("(none in this language yet)", "");
      continue;
    }
    lines.push("| OK | Key | English | Draft | Reviewer note |", "| --- | --- | --- | --- | --- |");
    for (const key of all) {
      if (!en[key]) throw new Error(`unknown key ${key}`);
      if (!draft[key]) missing += 1;
      lines.push(`| [ ] | \`${key}\` | ${cell(en[key])} | ${cell(draft[key] ?? "**MISSING: shows English**")} | |`);
    }
    lines.push("");
  }
  for (const [section, rows] of [
    ["7. Cause catalogue (brain/causes): DRAFT, check the register and that nothing names a person or a wrong", causeRows(code)],
    ["8. Milestone and task labels (lib/seed-facts.ts LOCAL_LABELS): DRAFT", labelRows(code)],
  ]) {
    lines.push(`## ${section}`, "", "| OK | Item | English | Draft | Reviewer note |", "| --- | --- | --- | --- | --- |");
    for (const [item, english, local] of rows) {
      if (!local) missing += 1;
      lines.push(`| [ ] | ${cell(item)} | ${cell(english)} | ${cell(local || "**MISSING: shows English**")} | |`);
    }
    lines.push("");
  }
  fs.writeFileSync(path.join(ROOT, "docs/i18n", `review-${code}.md`), lines.join("\n"));
  console.log(`review-${code}.md written${missing ? `, ${missing} missing` : ""}`);
}
