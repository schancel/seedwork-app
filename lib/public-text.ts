import { accuses, lintName } from "./cause-core";
import { OpError } from "./op-error";
import { namesPlace } from "./voice-receipt";

/**
 * The one gate for text that can reach a public surface: the neighbour pages, the WhatsApp share
 * text, Nostr notes and the shared guide (round 3, root cause A). Every write op runs its body
 * through `screenBody` before it changes anything (lib/seed-ops.ts and lib/cause-ops.ts build their
 * op maps with `gateOps`), and the guide route builds its lesson with `publicLesson` (every field). A new op, or a
 * new free-text field on an old one, is screened by default: only the id-like fields below skip it.
 * test/public-text.test.ts sends a refusal corpus through every op in both maps.
 */

export const PUBLIC_KINDS = [
  "causeName",
  "place",
  "seedName",
  "milestoneTitle",
  "taskTitle",
  "goalLine",
  "harvestNote",
  "stepNote",
  "restNote",
  "actionText",
  "shareText",
  "nickname",
  "guideTitle",
  "guideBody",
  "storyLine",
  "publicText",
] as const;

export type PublicKind = (typeof PUBLIC_KINDS)[number];

/** The errors.<key> each refusal is shown with. */
export type PublicRefusal = "causeBlame" | "publicBlame" | "titleQuotes" | "titlePlace";

/** Party names never appear in any public text the church writes, whatever the kind. */
const PARTY_RE = /(^|[^\p{L}])(zanu|mdc|ccc)(?![\p{L}])/iu;

/** Kinds that name a problem: the catalogue naming rule (thing + state + suburb) applies in full. */
const NAMING: ReadonlySet<PublicKind> = new Set(["causeName", "seedName", "place"]);

export type PublicContext = {
  /** guideTitle: the pastor's question, which the title must not quote. */
  question?: string;
  /** guideTitle: place names the title must leave out. */
  places?: readonly string[];
};

/** Four words in a row from the question, two or more of them not function words, are a quote. */
export const TITLE_QUOTE_WORDS = 4;
const FUNCTION = new Set(["the", "a", "an", "to", "of", "in", "on", "at", "by", "for", "and", "or", "with", "we", "our", "it", "is", "be", "go", "going", "do", "what", "should", "next", "this", "that", "together", "again", "us", "them"]);

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s']/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Why a title for the shared guide cannot be used, or null. The guide promises that the pastor's
 * question and the church's place stay out (round 2, H2): no run of four of the question's words
 * (at least two of them content words, so "going to the office" alone is not a quote), and no known place.
 */
export function guideTitleProblem(title: string, question: string, places: readonly string[]): "titleQuotes" | "titlePlace" | null {
  const said = words(question);
  const runs = new Set<string>();
  for (let i = 0; i + TITLE_QUOTE_WORDS <= said.length; i += 1) runs.add(said.slice(i, i + TITLE_QUOTE_WORDS).join(" "));
  const mine = words(title);
  for (let i = 0; i + TITLE_QUOTE_WORDS <= mine.length; i += 1) {
    const run = mine.slice(i, i + TITLE_QUOTE_WORDS);
    if (runs.has(run.join(" ")) && run.filter((word) => !FUNCTION.has(word)).length >= 2) return "titleQuotes";
  }
  if (places.some((place) => namesPlace(title, place))) return "titlePlace";
  return null;
}

/** Why this text may not be made public as this kind, or null when it may. */
export function publicTextProblem(kind: PublicKind, text: string, context: PublicContext = {}): PublicRefusal | null {
  const blame: PublicRefusal = NAMING.has(kind) ? "causeBlame" : "publicBlame";
  if (accuses(text) || PARTY_RE.test(text)) return blame;
  if (NAMING.has(kind) && !lintName(text)) return blame;
  if (kind === "guideTitle") return guideTitleProblem(text, context.question ?? "", context.places ?? []);
  return null;
}

/** The text, or an OpError(400) the API sends translated (errors.<key>). */
export function publicText(kind: PublicKind, text: string, context?: PublicContext): string {
  const problem = publicTextProblem(kind, text, context);
  if (problem) throw new OpError(400, kind, problem);
  return text;
}

/**
 * What a shared-guide lesson publishes to every church's companion: one entry per text column of
 * shared_lessons (migrations/0003). test/r4-guards.test.ts holds this list to the table, so a new
 * column cannot be published unscreened (round 4, H2: only the title was screened, not the answer).
 */
export const GUIDE_FIELDS = { title: "guideTitle", body: "guideBody" } as const satisfies Record<string, PublicKind>;
export type GuideField = keyof typeof GUIDE_FIELDS;

declare const screenedLesson: unique symbol;
/** A lesson whose every field passed the gate. Only `publicLesson` makes one, so `shareLesson` cannot take raw text. */
export type PublicLesson = Readonly<Record<GuideField, string>> & { readonly [screenedLesson]: true };

/** Screen every field of a lesson for the shared guide, each as its own kind. Throws OpError(400) on the first refusal. */
export function publicLesson(fields: Record<GuideField, string>, context: PublicContext): PublicLesson {
  const out = {} as Record<GuideField, string>;
  for (const field of Object.keys(GUIDE_FIELDS) as GuideField[]) out[field] = publicText(GUIDE_FIELDS[field], fields[field], context);
  return out as PublicLesson;
}

/** Body fields that are ids, enums or numbers: never shown as words, so never screened. */
export const ID_FIELDS: ReadonlySet<string> = new Set(["churchId", "op", "topicId", "seedId", "tacticId", "taskId", "causeId", "voiceId", "need", "outcome", "kind", "until"]);

/** Screen every string in a body (nested objects included) except the id fields. Throws on the first refusal. */
export function screenBody(body: unknown, kinds: Readonly<Record<string, PublicKind>>, path = ""): void {
  if (!body || typeof body !== "object") return;
  for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
    const field = path ? `${path}.${key}` : key;
    if (!path && ID_FIELDS.has(key)) continue;
    if (typeof value === "string") publicText(kinds[field] ?? kinds[key] ?? "publicText", value);
    else if (value && typeof value === "object") screenBody(value, kinds, field);
  }
}

/**
 * An op map whose every handler screens its body first. The op maps are built only through this,
 * so no op can write public text without the gate.
 */
export function gateOps<B, H extends (church: never, body: B, ...rest: never[]) => unknown>(kinds: Readonly<Record<string, PublicKind>>, ops: Record<string, H>): Record<string, H> {
  const gated: Record<string, H> = {};
  for (const [name, handler] of Object.entries(ops)) {
    gated[name] = ((church: never, body: B, ...rest: never[]) => {
      screenBody(body, kinds);
      return handler(church, body, ...rest);
    }) as H;
  }
  return gated;
}
