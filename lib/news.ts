import { secret } from "./cf";
import { CITY_NAMES, placeShapeOk } from "./cause-core";
import type { CauseEvidence } from "./domain";

/**
 * Local news as evidence for a reasoned cause (FairGazette public search, no key).
 * A query is built ONLY from a place and fixed physical words: never a neighbour's words, a name
 * or a rough area. Results go to the model and to the pastor as links; never to neighbours,
 * mentors or a relay. A timeout or failure reads as "no news found".
 *
 * The search ORs plain words, so "Harare water" returns any Harare story. Queries use the area
 * form "<term> within:50mi(<Place>)", and every result is filtered here as well: it must name the
 * place (or the city, for the area form) and a physical term.
 */

const DEFAULT_URL = "https://api.fairgazette.com/v1/stories";
const TIMEOUT_MS = 5000;
const CACHE_MS = 30 * 60 * 1000;
const MAX_QUERIES = 4;
const MAX_ITEMS = 8;
const CITY = "Harare";

/** Fixed physical search words per topic, most telling first. School fees have no physical fault, so none. */
export const NEWS_TERMS: Record<string, string[]> = {
  water: ["water", "pump", "borehole", "burst"],
  power: ["zesa", "transformer"],
  sewage: ["sewer", "burst"],
  refuse: ["refuse"],
  roads: ["road"],
  medicine: ["clinic"],
  wetlands: ["wetland"],
  ambulance: ["ambulance"],
};

/** A result must carry one of these to count as being about a physical thing. */
const PHYSICAL = ["water", "pump", "borehole", "burst", "pipe", "zesa", "transformer", "power cut", "outage", "electricity", "sewer", "sewage", "refuse", "rubbish", "road", "pothole", "clinic", "wetland", "ambulance", "drain", "flood"];

export type NewsItem = CauseEvidence & { id: string };
export type NewsPlan = { area: string[]; single: string[] };

function termsFor(topicIds: string[]): string[] {
  return [...new Set(topicIds.flatMap((id) => NEWS_TERMS[id] ?? []))];
}

/**
 * The searches for a place and the topics raised there (most raised first). `area`: the first term
 * of each topic near the place, then the first near the city. `single`: bare physical terms, used
 * only when the area form finds nothing (their results must name the place). An unsafe place gives none.
 */
export function newsQueries(place: string, topicIds: string[]): NewsPlan {
  if (!placeShapeOk(place) || CITY_NAMES.has(place.toLowerCase())) return { area: [], single: [] };
  const leads = [...new Set(topicIds.map((id) => NEWS_TERMS[id]?.[0]).filter((term): term is string => Boolean(term)))];
  const area = leads.map((term) => `${term} within:50mi(${place})`);
  if (leads[0]) area.push(`${leads[0]} within:50mi(${CITY})`);
  return { area: [...new Set(area)].slice(0, MAX_QUERIES), single: termsFor(topicIds).slice(0, 3) };
}

type Story = {
  headline?: unknown;
  summary?: unknown;
  fairgazette_url?: unknown;
  first_seen_at?: unknown;
  last_updated_at?: unknown;
  articles?: { source_name?: unknown; canonical_url?: unknown; published_at?: unknown }[];
};

type Found = CauseEvidence & { text: string };

const str = (value: unknown) => (typeof value === "string" ? value.trim() : "");

function toFound(story: Story): Found | null {
  const article = Array.isArray(story.articles) ? story.articles[0] : undefined;
  const url = str(article?.canonical_url) || str(story.fairgazette_url);
  const headline = str(story.headline).slice(0, 200);
  if (!/^https:\/\//.test(url) || !headline) return null;
  const date = (str(article?.published_at) || str(story.first_seen_at) || str(story.last_updated_at)).slice(0, 10);
  return { url, headline, date, source: str(article?.source_name).slice(0, 80) || "FairGazette", text: `${headline} ${str(story.summary)}`.toLowerCase() };
}

const cache = new Map<string, { at: number; items: Found[] }>();

/** One search, cached per query in this isolate. Never throws: a failure is an empty list. */
async function search(query: string, now: number): Promise<Found[]> {
  const hit = cache.get(query);
  if (hit && now - hit.at < CACHE_MS) return hit.items;
  const base = (secret("NEWS_SEARCH_URL") || DEFAULT_URL).replace(/\/$/, "");
  let items: Found[] = [];
  try {
    const response = await fetch(`${base}?q=${encodeURIComponent(query)}&limit=8&sort=latest`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) {
      const data = (await response.json()) as { stories?: Story[] };
      items = (Array.isArray(data.stories) ? data.stories : []).map(toFound).filter((item): item is Found => Boolean(item));
    }
  } catch {
    items = [];
  }
  cache.set(query, { at: now, items });
  return items;
}

const names = (text: string, word: string) => new RegExp(`(^|[^\\p{L}])${word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+")}(?![\\p{L}])`, "u").test(text);
const physical = (text: string) => PHYSICAL.some((term) => names(text, term));

/** Deduplicated by URL, newest first, at most eight, each with a short id the model cites. */
function finish(found: Found[]): NewsItem[] {
  const seen = new Set<string>();
  const kept = found.filter((item) => (seen.has(item.url) ? false : (seen.add(item.url), true)));
  kept.sort((a, b) => b.date.localeCompare(a.date));
  return kept.slice(0, MAX_ITEMS).map(({ text: _text, ...item }, index) => ({ ...item, id: `n${index + 1}` }));
}

/**
 * News for a place: the area searches, kept only when a story names the place or the city and a
 * physical term. If that finds nothing, the bare physical terms, kept only when a story names the place.
 */
export async function gatherNews(place: string, topicIds: string[], now = Date.now()): Promise<NewsItem[]> {
  const plan = newsQueries(place, topicIds);
  if (!plan.area.length) return [];
  const area = (await Promise.all(plan.area.map((query) => search(query, now)))).flat();
  const near = area.filter((item) => (names(item.text, place) || names(item.text, CITY)) && physical(item.text));
  if (near.length) return finish(near);
  const single = (await Promise.all(plan.single.map((query) => search(query, now)))).flat();
  return finish(single.filter((item) => names(item.text, place) && physical(item.text)));
}

/** Forget cached searches (tests). */
export function clearNewsCache() {
  cache.clear();
}
