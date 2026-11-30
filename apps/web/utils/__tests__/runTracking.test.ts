import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockStorage = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (key: string) => (mockStorage.has(key) ? mockStorage.get(key)! : null)),
    setItem: vi.fn(async (key: string, value: string) => { mockStorage.set(key, value); }),
    removeItem: vi.fn(async (key: string) => { mockStorage.delete(key); }),
  },
}));

import {
  autoPauseUpdate,
  cuesForPlan,
  currentInterval,
  formatDistance,
  formatDuration,
  formatPace,
  haversineMeters,
  intervalsCompleted,
  makeRunPlan,
  parseRunMinutes,
  routeDistanceMeters,
  saveRunSummary,
} from '../runTracking';

beforeEach(() => {
  mockStorage.clear();
});

describe('run plans', () => {
  it('reads minutes from the dose text', () => {
    expect(parseRunMinutes('15min', 20)).toBe(15);
    expect(parseRunMinutes('20 min', 15)).toBe(20);
    expect(parseRunMinutes('', 10)).toBe(10);
  });

  it('builds a single walk from brisk walk', () => {
    const plan = makeRunPlan({ itemId: 'brisk-walk', itemName: 'Brisk walk', doseText: '15min', planLevel: 'm' });
    expect(plan.kind).toBe('walk');
    expect(plan.totalSeconds).toBe(900);
    expect(plan.intervals).toEqual([{ mode: 'walk', seconds: 900 }]);
  });

  it('builds matching walk and jog blocks', () => {
    const moderate = makeRunPlan({ itemId: 'walk-jog-intervals', itemName: 'Walk-jog intervals', doseText: '15min', planLevel: 'm' });
    expect(moderate.note).toBe('1 min jog, 2 min walk');
    expect(moderate.intervals.slice(0, 3)).toEqual([
      { mode: 'jog', seconds: 60 },
      { mode: 'walk', seconds: 120 },
      { mode: 'jog', seconds: 60 },
    ]);
    const challenging = makeRunPlan({ itemId: 'walk-jog-intervals', itemName: 'Walk-jog intervals', doseText: '20min', planLevel: 'c' });
    expect(challenging.note).toBe('2 min jog, 1 min walk');
    expect(challenging.intervals[0]).toEqual({ mode: 'jog', seconds: 120 });
    expect(challenging.intervals[1]).toEqual({ mode: 'walk', seconds: 60 });
  });

  it('trims the last block to the planned time', () => {
    const plan = makeRunPlan({ itemId: 'walk-jog-intervals', itemName: 'Walk-jog intervals', doseText: '5min', planLevel: 'm' });
    expect(plan.intervals.reduce((sum, item) => sum + item.seconds, 0)).toBe(300);
  });
});

describe('run timing and cues', () => {
  const plan = makeRunPlan({ itemId: 'walk-jog-intervals', itemName: 'Walk-jog intervals', doseText: '15min', planLevel: 'm' });

  it('reports the current interval, remaining time and next interval', () => {
    expect(currentInterval(plan, 0)).toMatchObject({ index: 0, remaining: 60, next: { mode: 'walk', seconds: 120 } });
    expect(currentInterval(plan, 60)).toMatchObject({ index: 1, remaining: 120 });
    expect(currentInterval(plan, 900)?.remaining).toBe(0);
  });

  it('counts completed intervals', () => {
    expect(intervalsCompleted(plan, 59)).toBe(0);
    expect(intervalsCompleted(plan, 60)).toBe(1);
    expect(intervalsCompleted(plan, 900)).toBe(plan.intervals.length);
  });

  it('speaks the interval changes, halfway and finish', () => {
    const cues = cuesForPlan(plan);
    expect(cues[0]).toEqual({ at: 0, text: 'Jog for 1 minute' });
    expect(cues.some((cue) => cue.text.includes('Halfway. Slow down so you can still talk.'))).toBe(true);
    expect(cues.some((cue) => cue.text.includes('Last interval.'))).toBe(true);
    expect(cues[cues.length - 1]).toEqual({ at: 900, text: 'Done. Walk slowly to cool down.' });
  });

  it('keeps one spoken cue per second when times collide', () => {
    const walk = makeRunPlan({ itemId: 'brisk-walk', itemName: 'Brisk walk', doseText: '10min' });
    const cues = cuesForPlan(walk);
    expect(new Set(cues.map((cue) => cue.at)).size).toBe(cues.length);
  });
});

describe('distance and auto-pause', () => {
  it('formats time, distance and pace', () => {
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(3665)).toBe('1:01:05');
    expect(formatDistance(540)).toBe('540 m');
    expect(formatDistance(1234)).toBe('1.23 km');
    expect(formatPace(600, 1000)).toBe('10:00 /km');
    expect(formatPace(0, 0)).toBe('--');
  });

  it('measures haversine distance and a route', () => {
    const a = { latitude: 6.5244, longitude: 3.3792 };
    const b = { latitude: 6.5254, longitude: 3.3792 };
    expect(haversineMeters(a, b)).toBeGreaterThan(100);
    expect(routeDistanceMeters([a, b, b])).toBeCloseTo(haversineMeters(a, b), 5);
  });

  it('pauses after ten slow seconds and resumes when moving', () => {
    let state = { slowSince: null as number | null, autoPaused: false };
    let result = autoPauseUpdate(state, { nowMs: 1000, speedMps: 0.1, running: true });
    state = result.state;
    expect(result.change).toBeNull();
    result = autoPauseUpdate(state, { nowMs: 10999, speedMps: 0.1, running: true });
    expect(result.change).toBeNull();
    result = autoPauseUpdate(result.state, { nowMs: 11000, speedMps: 0.1, running: true });
    expect(result.change).toBe('paused');
    expect(result.state.autoPaused).toBe(true);
    result = autoPauseUpdate(result.state, { nowMs: 12000, speedMps: 1.2, running: true });
    expect(result.change).toBe('resumed');
    expect(result.state.autoPaused).toBe(false);
  });
});

describe('run summary', () => {
  it('saves the run and keeps only its route on the phone', async () => {
    const summary = await saveRunSummary({
      title: 'Walk-jog intervals',
      seconds: 900,
      meters: 1500,
      intervalsDone: 5,
      rating: 'just_right',
      route: [{ latitude: 6.5, longitude: 3.3 }],
      now: new Date('2026-11-30T09:00:00'),
    });
    expect(summary.date).toBe('2026-11-30');
    expect(summary.route).toHaveLength(1);
    expect(mockStorage.has('@workout_app_runs')).toBe(true);
  });
});
