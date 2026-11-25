import { describe, expect, it } from 'vitest';
import {
  buildMonthRows,
  formatReadableDate,
  groupHistoryByWeek,
  weekStartIsoOf,
} from '../progressHelpers';

describe('progressHelpers', () => {
  it('builds a Monday-first calendar grid with leading and trailing blanks', () => {
    // November 2026 starts on Sunday (offset 6) and has 30 days -> 36 slots -> 6 rows of 7
    const rows = buildMonthRows(2026, 10);
    expect(rows).toHaveLength(6);
    rows.forEach((r) => expect(r).toHaveLength(7));

    // First 6 cells are blank, 7th cell is Sunday Nov 1
    expect(rows[0].slice(0, 6).every((c) => c.dayNumber === null)).toBe(true);
    expect(rows[0][6]).toEqual({
      key: '2026-11-01',
      dayNumber: 1,
      iso: '2026-11-01',
      weekday: 'Sun',
    });

    // Monday Nov 30 is the first slot of the 6th row
    expect(rows[5][0]).toEqual({
      key: '2026-11-30',
      dayNumber: 30,
      iso: '2026-11-30',
      weekday: 'Mon',
    });
  });

  it('handles February days accurately in standard and leap years', () => {
    const feb2026Days = buildMonthRows(2026, 1).flat().filter((c) => c.dayNumber !== null);
    const feb2024Days = buildMonthRows(2024, 1).flat().filter((c) => c.dayNumber !== null);
    expect(feb2026Days).toHaveLength(28);
    expect(feb2024Days).toHaveLength(29);
  });

  it('formats readable dates and Monday week boundaries', () => {
    expect(formatReadableDate('2026-11-25')).toBe('Wednesday, 25 Nov');
    expect(weekStartIsoOf('2026-11-25')).toBe('2026-11-23');
    expect(weekStartIsoOf('2026-11-29')).toBe('2026-11-23');
  });

  it('groups done and protected days by week without exposing health answers', () => {
    const schedule = [
      { weekday: 'Mon', name: 'Full Body A', minutes: 20 },
      { weekday: 'Wed', name: 'Full Body B', minutes: 25 },
    ];
    const log = {
      done: ['2026-11-16', '2026-11-25'],
      // 2026-11-25 is in both done and protected; done should take precedence
      protected: ['2026-11-23', '2026-11-25'],
    };

    const groups = groupHistoryByWeek(log, schedule, 'Gentle', 2, '2026-11-25');
    expect(groups).toHaveLength(2);

    expect(groups[0].weekLabel).toBe('This week');
    expect(groups[0].entries).toEqual([
      {
        iso: '2026-11-25',
        kind: 'done',
        dateLabel: 'Wednesday, 25 Nov',
        sessionTitle: 'Full Body B',
        subtitle: '25 min · Gentle Step 2',
      },
      {
        iso: '2026-11-23',
        kind: 'protected',
        dateLabel: 'Monday, 23 Nov',
        sessionTitle: 'Protected rest day',
        subtitle: 'Rest day for your health · streak kept safe',
      },
    ]);

    expect(groups[1].weekLabel).toBe('Week of 16 Nov');
    expect(groups[1].entries[0].sessionTitle).toBe('Full Body A');
  });
});