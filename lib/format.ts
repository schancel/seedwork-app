import type { MessageKey, T } from "./i18n";
import type { Lesson, Outcome } from "./types";
import { KNOWN_PLACES } from "./demo-areas";

export function ago(ts: number, now = Date.now()): string {
  const seconds = Math.max(1, Math.floor((now - ts) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return minutes === 1 ? "1 minute ago" : `${minutes} minutes ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  return weeks === 1 ? "1 week ago" : `${weeks} weeks ago`;
}

export function whatsAppLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** A preview of free text: at most `max` characters, cut at a word, with "…" (round 4, L9: the clamp alone left a 2159 px page). */
export function preview(text: string, max = 200): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ") > max * 0.6 ? cut.lastIndexOf(" ") : max).trimEnd()}…`;
}

export function shortChurchId(churchId: string): string {
  if (churchId.length < 16) return churchId;
  return `${churchId.slice(0, 10)}…${churchId.slice(-6)}`;
}

export function tacticStats(lessons: Lesson[], tacticId: string): { worked: number; total: number } {
  const rows = lessons.filter((lesson) => lesson.tacticId === tacticId);
  return {
    worked: rows.filter((lesson) => lesson.outcome === "worked").length,
    total: rows.length,
  };
}

export function outcomeLabel(outcome: Outcome): string {
  if (outcome === "worked") return "It worked";
  if (outcome === "partly") return "It partly worked";
  return "It did not work";
}

export function visibilityLabel(value: string): string {
  if (value === "quiet") return "Quiet";
  if (value === "neighbourhood") return "Neighbourhood";
  if (value === "public") return "Public";
  return value;
}

export function riskLabel(value: string): string {
  if (value === "low") return "Low risk";
  if (value === "medium") return "Needs more care";
  if (value === "high") return "High care";
  return value;
}

export function stageLabel(value: string): string {
  if (value === "listen") return "Listening";
  if (value === "ask") return "Asking";
  if (value === "gather") return "Gathering";
  if (value === "review") return "Telling the church";
  return value;
}

export const ISSUE_COLORS: Record<string, { ink: string; soft: string }> = {
  "clinic-medicines": { ink: "#1E6B45", soft: "#E5F2E8" },
  water: { ink: "#2C6E86", soft: "#E3F1F6" },
  "school-fees": { ink: "#8C6A2F", soft: "#F8EFDA" },
  roads: { ink: "#A15A38", soft: "#F8E6DC" },
};

export function issueColor(issueId?: string): { ink: string; soft: string } {
  if (!issueId) return { ink: "#1E6B45", soft: "#E5F2E8" };
  return ISSUE_COLORS[issueId] ?? { ink: "#1E6B45", soft: "#E5F2E8" };
}

export function peopleLabel(value: string): string {
  const n = value.trim();
  if (!n) return "A few people";
  if (n === "1") return "1 person";
  return `${n} people`;
}

/**
 * A harvest goal as it reads after "harvest when": "The pump runs." -> "the pump runs",
 * "No learner is sent home" -> "no learner is sent home". The first word is lowercased unless it
 * is a name: a known place ("Budiriro", "Glen View"), an acronym ("ZESA"), or a word followed by
 * another capitalised word ("Harare City Council"). Trailing full stops are dropped so the
 * sentence's own full stop is not doubled. Every "harvest when" line uses this, in every language.
 */
export function goalClause(line: string): string {
  const text = line.trim().replace(/\.+$/, "");
  const [first = "", second = "", ...rest] = text.split(" ");
  /* "The Glen View taps…" reads "when the Glen View taps…": an article is never part of the name (round 3, L5). */
  if (/^(The|A|An)$/.test(first)) return [first.toLowerCase(), second, ...rest].filter((word, index) => index === 0 || word !== "").join(" ");
  const name =
    KNOWN_PLACES.some((place) => text.startsWith(place)) ||
    /^\p{Lu}{2,}\b/u.test(first) ||
    /\p{Lu}/u.test(first.slice(1)) ||
    (/^\p{Lu}/u.test(second) && !/^I\b/.test(second));
  const head = name ? first : first.charAt(0).toLowerCase() + first.slice(1);
  return [head, second, ...rest].filter((word, index) => index === 0 || word !== "").join(" ");
}

/** A built-in topic's title in the reader's language; a topic the record added itself keeps its own title. */
export function topicTitle(topic: { id: string; title: string }, t: T): string {
  const key = `pastor.topic.${topic.id}` as MessageKey;
  const text = t(key);
  return text === key ? topic.title : text;
}
