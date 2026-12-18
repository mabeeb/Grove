/** The phone and the server must give the same points (build queue item 6). The cases come from
 *  `Decision Model/make_points_cases.py`; the server runs them in `apps/api/test_leaderboard.py`. */
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: vi.fn(), setItem: vi.fn() } }));

import { applyAward, plannedSeconds, POINTS, pointsWeekKey, PointsKind, PointsLedger, rulesFor, sessionAward, setPointsVersions, weekStreakBonus, type Award, type PointsRules } from '../points';

interface Step { id: string; at: number; days?: number; streak?: number; open?: number; planned?: number; expected: number }

function awardFor(step: Step): Award | null {
  const [kind, ref] = step.id.split(':') as [PointsKind, string];
  if (kind === 'session') return sessionAward(ref, step.days!, { open: step.open!, planned: step.planned! });
  const points =
    kind === 'week_streak' ? weekStreakBonus(step.streak!)
      : kind === 'session_streak' ? POINTS.sessionStreakBonus
        : rulesFor()[kind as 'checkin' | 'review' | 'lesson' | 'quiz'];
  return { id: step.id, kind, points, streak: step.streak };
}

describe('points: the phone and the server agree', () => {
  const file = resolve(__dirname, '../../../../Decision Model/parity/points_cases.json');
  const { cases, rules }: { cases: Step[][]; rules: (PointsRules | null)[] } = JSON.parse(readFileSync(file, 'utf-8'));
  afterEach(() => setPointsVersions([]));

  it(`gives the server's answer in all ${cases.length} cases`, () => {
    const diffs: string[] = [];
    cases.forEach((steps, n) => {
      const own = rules[n];
      setPointsVersions(own ? [{ from: '2026-01-05', rules: own }] : []);
      let ledger: PointsLedger = { events: [], carried: 0 };
      for (const step of steps) {
        const award = awardFor(step);
        const out = award ? applyAward(ledger, award, new Date(step.at)) : { ledger, added: null };
        ledger = out.ledger;
        if ((out.added?.points ?? 0) !== step.expected) diffs.push(`${JSON.stringify(step)} phone: ${out.added?.points ?? 0}`);
      }
    });
    expect(diffs.slice(0, 5)).toEqual([]);
  });

  it('changes values on the Monday they start from, not before', () => {
    setPointsVersions([{ from: '2026-12-21', rules: { ...rulesFor(), checkin: 4, session_week: 90 } }]);
    const sunday = new Date('2026-12-20T22:59:00Z'); // 23:59 in Nigeria
    const monday = new Date('2026-12-20T23:00:00Z');
    expect([rulesFor(pointsWeekKey(sunday)).checkin, rulesFor(pointsWeekKey(monday)).checkin]).toEqual([1, 4]);
    expect(sessionAward('2026-12-21', 3, undefined, rulesFor('2026-12-21'))!.points).toBe(30);
  });

  it('sends what the server needs to check a session', () => {
    const award = sessionAward('2026-12-16', 3, { open: 700, planned: 1200 })!;
    const now = new Date(Date.UTC(2026, 11, 16, 12));
    expect(applyAward({ events: [], carried: 0 }, award, now).added).toMatchObject({
      id: 'session:2026-12-16', points: 20, at: now.getTime(), days: 3, open: 700, planned: 1200,
    });
  });

  it('never holds someone who eased off for their health to the planned time', () => {
    expect(sessionAward('2026-12-16', 3, { open: 60, planned: plannedSeconds(20, false) })).toBeNull();
    expect(sessionAward('2026-12-16', 3, { open: 60, planned: plannedSeconds(20, true) })).not.toBeNull();
  });
});
