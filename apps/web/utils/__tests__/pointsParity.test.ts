/** The phone and the server must give the same points (build queue item 6). The cases come from
 *  `Decision Model/make_points_cases.py`; the server runs them in `apps/api/test_leaderboard.py`. */
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: vi.fn(), setItem: vi.fn() } }));

import { applyAward, plannedSeconds, POINTS, PointsKind, PointsLedger, sessionAward, weekStreakBonus, type Award } from '../points';

interface Step { id: string; at: number; days?: number; streak?: number; open?: number; planned?: number; expected: number }

function awardFor(step: Step): Award | null {
  const [kind, ref] = step.id.split(':') as [PointsKind, string];
  if (kind === 'session') return sessionAward(ref, step.days!, { open: step.open!, planned: step.planned! });
  const points =
    kind === 'week_streak' ? weekStreakBonus(step.streak!)
      : kind === 'session_streak' ? POINTS.sessionStreakBonus
        : POINTS[kind as 'checkin' | 'review' | 'lesson' | 'quiz'];
  return { id: step.id, kind, points, streak: step.streak };
}

describe('points: the phone and the server agree', () => {
  const file = resolve(__dirname, '../../../../Decision Model/parity/points_cases.json');
  const cases: Step[][] = JSON.parse(readFileSync(file, 'utf-8')).cases;

  it(`gives the server's answer in all ${cases.length} cases`, () => {
    const diffs: string[] = [];
    for (const steps of cases) {
      let ledger: PointsLedger = { events: [], carried: 0 };
      for (const step of steps) {
        const award = awardFor(step);
        const out = award ? applyAward(ledger, award, new Date(step.at)) : { ledger, added: null };
        ledger = out.ledger;
        if ((out.added?.points ?? 0) !== step.expected) diffs.push(`${JSON.stringify(step)} phone: ${out.added?.points ?? 0}`);
      }
    }
    expect(diffs.slice(0, 5)).toEqual([]);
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
