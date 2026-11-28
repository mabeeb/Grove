// Helpers for the scroll-list date picker (components/DatePicker.tsx).
// Dates are ISO strings (YYYY-MM-DD), the format the plan engine and the API expect.

export const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Days in a month (month 1 to 12). Without a year, February counts 29 so the 29th can be picked first. */
export function daysInMonth(month: number | null, year: number | null): number {
  if (!month) return 31;
  if (month === 2) {
    if (!year) return 29;
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return leap ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** The ISO date for a full, real day, or '' if any part is missing or the day doesn't exist. */
export function toIso(year: number | null, month: number | null, day: number | null): string {
  if (!year || !month || !day) return '';
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(month, year)) return '';
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Splits an ISO date into numbers; missing or malformed parts come back as null. */
export function fromIso(iso: string): { year: number | null; month: number | null; day: number | null } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return { year: null, month: null, day: null };
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
}

/** The years to offer, newest first (so a birth year is a short scroll away). */
export function yearOptions(minYear: number, maxYear: number, newestFirst = true): number[] {
  const out: number[] = [];
  for (let y = minYear; y <= maxYear; y++) out.push(y);
  return newestFirst ? out.reverse() : out;
}

// Typing rules for the day / month / year boxes (components/DatePicker.tsx).

/** A typed day (1 to 31), or null. Leading zeros are fine ("07"). */
export function parseDay(text: string): number | null {
  const t = text.trim();
  if (!/^\d{1,2}$/.test(t)) return null;
  const n = Number(t);
  return n >= 1 && n <= 31 ? n : null;
}

/** A typed month: a number ("2", "02") or a name ("feb", "February"). Null if it doesn't match exactly one month. */
export function parseMonth(text: string): number | null {
  const t = text.trim().toLowerCase();
  if (!t) return null;
  if (/^\d{1,2}$/.test(t)) {
    const n = Number(t);
    return n >= 1 && n <= 12 ? n : null;
  }
  const hits = MONTH_NAMES.map((name, i) => (name.toLowerCase().startsWith(t) ? i + 1 : 0)).filter(Boolean);
  return hits.length === 1 ? hits[0] : null;
}

/** A typed four-digit year inside the allowed range, or null. */
export function parseYear(text: string, minYear: number, maxYear: number): number | null {
  const t = text.trim();
  if (!/^\d{4}$/.test(t)) return null;
  const n = Number(t);
  return n >= minYear && n <= maxYear ? n : null;
}

export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** What the dropdown shows while typing: the options whose label starts with the text (all of them when it's empty). */
export function filterOptions<T extends { label: string; search?: string[] }>(options: T[], text: string): T[] {
  const t = text.trim().toLowerCase();
  if (!t) return options;
  const hits = options.filter((o) => [o.label, ...(o.search ?? [])].some((s) => s.toLowerCase().startsWith(t)));
  return hits.length ? hits : options;
}
