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

/** After a month or year change, a day that no longer exists (31 Feb) is cleared rather than moved. */
export function keepDay(day: number | null, month: number | null, year: number | null): number | null {
  if (!day) return null;
  return day <= daysInMonth(month, year) ? day : null;
}
