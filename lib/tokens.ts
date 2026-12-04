/**
 * Word matching shared by search and sign-in names (round 3, L7 and L8): a query matches by its
 * words, not as one exact phrase, so "wetland developers" finds the wetland seed and "Bishop Ndlovu"
 * finds "Bishop S. Ndlovu".
 */

const STOP = new Set(["the", "and", "for", "with", "our", "who", "what", "are", "was", "his", "her", "a", "an", "of", "in", "on", "at", "to"]);

/** Lower-case words of two or more letters, a plural "s" dropped, function words left out. */
export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((word) => word.length >= 2 && !STOP.has(word))
    .map((word) => (word.length > 4 && word.endsWith("s") ? word.slice(0, -1) : word));
}

/** How many of the query's words the text holds (as the start of one of its words). 0 when none. */
export function tokenScore(text: string, query: string): number {
  const words = tokens(text);
  return tokens(query).filter((token) => words.some((word) => word.startsWith(token))).length;
}

/** Text matches a query when it holds at least half of the query's words (at least one). */
export function tokenMatch(text: string, query: string): boolean {
  const wanted = tokens(query).length;
  return wanted > 0 && tokenScore(text, query) >= Math.max(1, Math.ceil(wanted / 2));
}

/** Every word of the query is in the name, in order or not: "Bishop Ndlovu" names "Bishop S. Ndlovu". */
export function namesAll(name: string, query: string): boolean {
  const wanted = tokens(query);
  return wanted.length > 0 && tokenScore(name, query) === wanted.length;
}
