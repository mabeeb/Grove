/** The phone's offline copies of the rules must give the same answers as the Python reference
 *  (owner decision, 28 Nov 2026: "API first, offline backup"). The cases come from
 *  `Decision Model/make_parity_cases.py`; regenerate them after changing the Python rules. */
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';
import { evaluate } from '../dailyAdjustments';
import { moveFeedback } from '../weeklyProgression';

const PARITY_DIR = resolve(__dirname, '../../../../Decision Model/parity');
const load = (name: string) => JSON.parse(readFileSync(resolve(PARITY_DIR, name), 'utf-8'));

// JSON round trip, so both sides compare as plain data (no undefined keys).
const plain = (v: unknown) => JSON.parse(JSON.stringify(v));

// Key order doesn't matter.
const canon = (v: unknown): string =>
  JSON.stringify(v, (_k, x) =>
    x && typeof x === 'object' && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)))
      : x);

const isEmpty = (v: unknown) =>
  v === false || v === null || v === undefined || (Array.isArray(v) && v.length === 0);

/** Same decision as Python: every key Python returns has the same value, and any extra key the
 *  phone adds is an empty default. For invalid input only the status must match, not the wording. */
function sameDecision(python: Record<string, unknown>, phone: Record<string, unknown>): boolean {
  if (String(python.status).startsWith('invalid')) return python.status === phone.status;
  for (const [k, v] of Object.entries(python)) {
    if (canon(phone[k]) !== canon(v)) return false;
  }
  return Object.keys(phone).every((k) => k in python || isEmpty(phone[k]));
}

describe('parity with the Python rules', () => {
  const checkin = load('checkin_cases.json');
  it(`daily check-in: ${checkin.cases.length} cases match daily_adjustments.evaluate`, () => {
    const diffs: string[] = [];
    for (const c of checkin.cases) {
      const got = plain(evaluate(c.checkin, c.plan_items, checkin.library, c.options));
      if (!sameDecision(c.expected, got)) {
        diffs.push(`${c.session} ${JSON.stringify(c.checkin)} ${JSON.stringify(c.options)}\n  python: ${JSON.stringify(c.expected)}\n  phone:  ${JSON.stringify(got)}`);
      }
    }
    expect(diffs.slice(0, 5).join('\n'), `${diffs.length} cases differ`).toBe('');
  });

  const moves = load('move_feedback_cases.json');
  it(`rate a move: ${moves.cases.length} cases match weekly_progression.move_feedback`, () => {
    const diffs: string[] = [];
    for (const c of moves.cases) {
      const got = plain(moveFeedback(c.state, c.exercise_id, c.rating, c.dose));
      if (!sameDecision(c.expected, got)) {
        diffs.push(`${JSON.stringify(c.state)} ${c.rating} ${c.dose}\n  python: ${JSON.stringify(c.expected)}\n  phone:  ${JSON.stringify(got)}`);
      }
    }
    expect(diffs.slice(0, 5).join('\n'), `${diffs.length} cases differ`).toBe('');
  });
});
