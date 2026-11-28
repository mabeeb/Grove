import { describe, expect, it } from 'vitest';
import { daysInMonth, fromIso, keepDay, toIso, yearOptions } from '../datePicker';

describe('datePicker helpers', () => {
  it('counts days per month, with leap years', () => {
    expect(daysInMonth(1, 2001)).toBe(31);
    expect(daysInMonth(4, 2001)).toBe(30);
    expect(daysInMonth(2, 2001)).toBe(28);
    expect(daysInMonth(2, 2000)).toBe(29);
    expect(daysInMonth(2, 1900)).toBe(28);
    expect(daysInMonth(2, null)).toBe(29);
    expect(daysInMonth(null, null)).toBe(31);
  });

  it('makes an ISO date only for a full, real day', () => {
    expect(toIso(1995, 5, 7)).toBe('1995-05-07');
    expect(toIso(1995, 2, 29)).toBe('');
    expect(toIso(1996, 2, 29)).toBe('1996-02-29');
    expect(toIso(null, 5, 7)).toBe('');
    expect(toIso(1995, null, 7)).toBe('');
    expect(toIso(1995, 5, null)).toBe('');
  });

  it('reads an ISO date back, and ignores bad input', () => {
    expect(fromIso('2027-03-01')).toEqual({ year: 2027, month: 3, day: 1 });
    expect(fromIso('')).toEqual({ year: null, month: null, day: null });
    expect(fromIso('1/3/2027')).toEqual({ year: null, month: null, day: null });
  });

  it('lists years newest first by default', () => {
    expect(yearOptions(2024, 2026)).toEqual([2026, 2025, 2024]);
    expect(yearOptions(2026, 2027, false)).toEqual([2026, 2027]);
    expect(yearOptions(1920, 2026)).toHaveLength(107);
  });

  it('clears a day that no longer exists after a month or year change', () => {
    expect(keepDay(31, 2, 2001)).toBeNull();
    expect(keepDay(29, 2, 2001)).toBeNull();
    expect(keepDay(29, 2, 2000)).toBe(29);
    expect(keepDay(15, 2, 2001)).toBe(15);
    expect(keepDay(null, 2, 2001)).toBeNull();
  });
});
