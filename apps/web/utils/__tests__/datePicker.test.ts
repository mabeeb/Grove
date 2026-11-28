import { describe, expect, it } from 'vitest';
import { daysInMonth, fromIso, toIso, yearOptions } from '../datePicker';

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
});

import { filterOptions, parseDay, parseMonth, parseYear } from '../datePicker';

describe('typing into the date boxes', () => {
  it('reads a day', () => {
    expect(parseDay('7')).toBe(7);
    expect(parseDay('07')).toBe(7);
    expect(parseDay(' 31 ')).toBe(31);
    expect(parseDay('0')).toBeNull();
    expect(parseDay('32')).toBeNull();
    expect(parseDay('x')).toBeNull();
  });

  it('reads a month as a number or a name', () => {
    expect(parseMonth('2')).toBe(2);
    expect(parseMonth('02')).toBe(2);
    expect(parseMonth('feb')).toBe(2);
    expect(parseMonth('February')).toBe(2);
    expect(parseMonth('Ju')).toBeNull(); // June or July
    expect(parseMonth('Jul')).toBe(7);
    expect(parseMonth('13')).toBeNull();
    expect(parseMonth('')).toBeNull();
  });

  it('reads a year only inside the range', () => {
    expect(parseYear('1995', 1920, 2026)).toBe(1995);
    expect(parseYear('199', 1920, 2026)).toBeNull();
    expect(parseYear('1900', 1920, 2026)).toBeNull();
    expect(parseYear('2030', 1920, 2026)).toBeNull();
  });

  it('filters the dropdown by what was typed', () => {
    const years = [{ label: '1995' }, { label: '1996' }, { label: '2001' }];
    expect(filterOptions(years, '199').map((o) => o.label)).toEqual(['1995', '1996']);
    expect(filterOptions(years, '').length).toBe(3);
    expect(filterOptions(years, '18').length).toBe(3); // no match: show everything
    const months = [{ label: 'Jan', search: ['January', '1', '01'] }, { label: 'Feb', search: ['February', '2', '02'] }];
    expect(filterOptions(months, 'febr').map((o) => o.label)).toEqual(['Feb']);
    expect(filterOptions(months, '02').map((o) => o.label)).toEqual(['Feb']);
  });
});
