/**
 * Date-only values (a rest date) are calendar days, not instants. A day is stored as noon UTC
 * and always shown in UTC, so "28 March" reads as 28 March in Harare, Nairobi and Los Angeles.
 * (Midnight UTC, which `new Date("2027-03-28")` gives, is still 27 March west of UTC.)
 */
export const DAY_ZONE = "UTC";

/** "2027-03-28" (the value of an <input type="date">) to noon UTC that day, or null. */
export function calendarDay(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const at = Date.UTC(year, month - 1, day, 12);
  const check = new Date(at);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return at;
}

/** The reader's own calendar day today, plus `days`, as noon UTC. */
export function daysFromToday(days: number, now: Date = new Date()): number {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + days, 12);
}
