import { secret } from "./cf";
import { CITY_NAMES, placeShapeOk } from "./cause-core";
import type { CauseEvidence } from "./domain";

/**
 * Local news as evidence for a reasoned cause (FairGazette public search, no key).
 * A query is built ONLY from a place and fixed topic words: never a neighbour's words, a name
 * or a rough area. Results go to the model and to the pastor as links; never to neighbours,
 * mentors or a relay. A timeout or failure reads as "no news found".
 */

const DEFAULT_URL = "https://api.fairgazette.com/v1/stories";
const TIMEOUT_MS = 5000;
const CACHE_MS = 30 * 60 * 1000;
const MAX_QUERIES = 4;

/** Fixed physical search words per topic. School fees have no physical fault, so no query. */
export const NEWS_TERMS: Record<string, string> = {
  water: "water",
  power: "ZESA",
  sewage: "sewer burst",
  refuse: "refuse collection",
  roads: "road",
  medicine: "clinic",
  wetlands: "wetland",
  ambulance: "ambulance",
};

export type NewsItem = CauseEvidence & { id: string };

/**
 * The search queries for a place and the topics raised there: "{place} {term}" for each topic,
 * then "Harare {term}" for the most raised one. An unsafe place (not the suburb shape) gives none.
 */
export function newsQueries(place: string, topicIds: string[]): string[] {
  if (!placeShapeOk(place) || CITY_NAMES.has(place.toLowerCase())) return [];
  const terms = [...new Set(topicIds.map((id) => NEWS_TERMS[id]).filter((term): term is string => Boolean(term)))];
  const queries = terms.map((term) => `${place} ${term}`);
  if (terms[0]) queries.push(`Harare ${terms[0]}`);
  return [...new Set(queries)].slice(0, MAX_QUERIES);
}

const cache = new Map<string, { at: number; items: CauseEvidence[] }>();

type Story = {
  headline?: unknown;
  fairgazette_url?: unknown;
  first_seen_at?: unknown;
  last_updated_at?: unknown;
  articles?: { source_name?: unknown; canonical_url?: unknown; published_at?: unknown }[];
};

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

function toEvidence(story: Story): CauseEvidence | null {
  const article = Array.isArray(story.articles) ? story.articles[0] : undefined;
  const url = text(article?.canonical_url) || text(story.fairgazette_url);
  const headline = text(story.headline).slice(0, 200);
  if (!/^https:\/\//.test(url) || !headline) return null;
  const date = (text(article?.published_at) || text(story.first_seen_at) || text(story.last_updated_at)).slice(0, 10);
  return { url, headline, date, source: text(article?.source_name).slice(0, 80) || "FairGazette" };
}

/** One search, cached per query in this isolate. Never throws: a failure is an empty list. */
export async function searchNews(query: string, now = Date.now()): Promise<CauseEvidence[]> {
  const hit = cache.get(query);
  if (hit && now - hit.at < CACHE_MS) return hit.items;
  const base = (secret("NEWS_SEARCH_URL") || DEFAULT_URL).replace(/\/$/, "");
  let items: CauseEvidence[] = [];
  try {
    const response = await fetch(`${base}?q=${encodeURIComponent(query)}&limit=8&sort=latest`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) {
      const data = (await response.json()) as { stories?: Story[] };
      items = (Array.isArray(data.stories) ? data.stories : []).map(toEvidence).filter((item): item is CauseEvidence => Boolean(item));
    }
  } catch {
    items = [];
  }
  cache.set(query, { at: now, items });
  return items;
}

/** Every query's results, deduplicated by URL, each with a short id the model cites. */
export async function gatherNews(queries: string[], now = Date.now()): Promise<NewsItem[]> {
  const results = await Promise.all(queries.map((query) => searchNews(query, now)));
  const seen = new Set<string>();
  const out: NewsItem[] = [];
  for (const item of results.flat()) {
    if (seen.has(item.url)) continue;
    seen.add(item.url);
    out.push({ ...item, id: `n${out.length + 1}` });
    if (out.length >= 12) break;
  }
  return out;
}

/** Forget cached searches (tests). */
export function clearNewsCache() {
  cache.clear();
}
