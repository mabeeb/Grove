import { describe, it, expect, vi, beforeEach } from 'vitest';

const store = new Map<string, string>();
vi.mock('../storage', () => ({
  getData: vi.fn(async (key: string) => (store.has(key) ? JSON.parse(store.get(key)!) : null)),
  saveData: vi.fn(async (key: string, val: unknown) => { store.set(key, JSON.stringify(val)); }),
  removeData: vi.fn(async (key: string) => { store.delete(key); }),
  STORAGE_KEYS: {
    USER_ANSWERS: 'a',
    CURRENT_PLAN: 'p',
    PLAN_METADATA: 'm',
    AVATAR: 'v',
    ACTIVITY: 'act',
    STREAKS_CACHE: 'sc',
    TODAY_OVERRIDE: 'to',
  },
}));

import {
  applyOverrideToSchedule,
  availableMoveTargetDays,
  clearTodayOverride,
  getTodayOverride,
  saveTodayOverride,
  TodayOverride,
  TodayPlanResponse,
  toEffectiveScheduleDay,
} from '../todaySession';
import { FormattedScheduleDay } from '../planEngine';

const baseSchedule: FormattedScheduleDay[] = [
  {
    weekday: 'Mon',
    name: 'Full Body A',
    circuit: false,
    minutes: 20,
    items: [{ id: 'squat_chair', name: 'Chair squat', dose: '2x8', dose_text: '2 sets of 8', cautions: [] }],
  },
  {
    weekday: 'Wed',
    name: 'Full Body B',
    circuit: false,
    minutes: 20,
    items: [
      { id: 'pushup_wall', name: 'Wall push-up', dose: '2x8', dose_text: '2 sets of 8', cautions: [] },
      { id: 'bridge_glute', name: 'Glute bridge', dose: '2x10', dose_text: '2 sets of 10', cautions: [] },
    ],
  },
  {
    weekday: 'Fri',
    name: 'Full Body C',
    circuit: false,
    minutes: 20,
    items: [{ id: 'march_place', name: 'March in place', dose: '2min', dose_text: '2 min', cautions: [] }],
  },
];

const sampleResult: TodayPlanResponse = {
  status: 'plan',
  weekday: 'Wed',
  level: 'g',
  plan_id: 'std-3-gentle',
  day_name: 'Full Body B',
  circuit: true,
  chosen_minutes: 20,
  minutes: 10,
  items: [{ id: 'pushup_wall', name: 'Wall push-up', dose: '1x8', dose_text: '1 set of 8', cautions: [] }],
  parts: null,
  changes: ['shorter'],
  feeling_strong_applied: false,
  today_only: true,
  notes: ["Short on time: today's session is about 10 minutes. Your weekly plan doesn't change."],
};

describe('todaySession helpers', () => {
  beforeEach(() => {
    store.clear();
  });

  it('lists remaining rest days in the week for moving a session', () => {
    expect(availableMoveTargetDays(baseSchedule, 'Wed')).toEqual(['Thu', 'Sat', 'Sun']);
    expect(availableMoveTargetDays(baseSchedule, 'Fri')).toEqual(['Sat', 'Sun']);
  });

  it('applies today-only adjustments without mutating the base schedule', () => {
    const override: TodayOverride = {
      date: '2026-11-25',
      minutes: 10,
      result: sampleResult,
    };
    const { schedule, todaySession, movedAwayTo } = applyOverrideToSchedule(baseSchedule, override, 'Wed');
    expect(movedAwayTo).toBeNull();
    expect(todaySession?.minutes).toBe(10);
    expect(todaySession?.items).toHaveLength(1);
    expect(schedule.find((d) => d.weekday === 'Wed')?.minutes).toBe(10);
    expect(baseSchedule.find((d) => d.weekday === 'Wed')?.minutes).toBe(20);
    expect(baseSchedule.find((d) => d.weekday === 'Wed')?.items).toHaveLength(2);
  });

  it('handles moving today to another day in the same week', async () => {
    const movedResult: TodayPlanResponse = {
      ...sampleResult,
      weekday: 'Thu',
      minutes: 20,
      changes: [],
      notes: ["This week only: Wed's session to Thu."],
    };
    const override: TodayOverride = {
      date: '2026-11-25',
      movedSession: { from: 'Wed', to: 'Thu' },
      result: movedResult,
    };
    await saveTodayOverride(override);

    const wedView = applyOverrideToSchedule(baseSchedule, override, 'Wed');
    expect(wedView.todaySession).toBeNull();
    expect(wedView.movedAwayTo).toBe('Thu');
    expect(wedView.schedule.map((d) => d.weekday)).toEqual(['Mon', 'Thu', 'Fri']);

    const thursSaved = await getTodayOverride('2026-11-26');
    expect(thursSaved?.movedSession).toEqual({ from: 'Wed', to: 'Thu' });
    const thursView = applyOverrideToSchedule(baseSchedule, thursSaved, 'Thu');
    expect(thursView.todaySession?.weekday).toBe('Thu');
    expect(thursView.todaySession?.name).toBe('Full Body B');

    expect(await getTodayOverride('2026-11-30')).toBeNull();
  });

  it('selects Part 1 or Part 2 when a session is split in two', () => {
    const splitResult: TodayPlanResponse = {
      ...sampleResult,
      parts: [
        { name: 'Part 1', minutes: 10, items: [sampleResult.items[0]] },
        {
          name: 'Part 2',
          minutes: 10,
          items: [{ id: 'bridge_glute', name: 'Glute bridge', dose: '2x10', dose_text: '2 sets of 10', cautions: [] }],
        },
      ],
      changes: ['split'],
    };
    const part1 = toEffectiveScheduleDay(splitResult, 1);
    const part2 = toEffectiveScheduleDay(splitResult, 2);
    expect(part1.name).toBe('Full Body B (Part 1)');
    expect(part1.items[0].id).toBe('pushup_wall');
    expect(part2.name).toBe('Full Body B (Part 2)');
    expect(part2.items[0].id).toBe('bridge_glute');
  });

  it('clears overrides cleanly', async () => {
    await saveTodayOverride({ date: '2026-11-25', result: sampleResult });
    expect(await getTodayOverride('2026-11-25')).not.toBeNull();
    await clearTodayOverride();
    expect(await getTodayOverride('2026-11-25')).toBeNull();
  });
});
import { resolveWorkoutScreenSession } from '../checkinHelpers';

describe('resolveWorkoutScreenSession with todayOverride', () => {
  it('uses todayOverride exercises and splitPart on WorkoutScreen when no checkinSession exists', () => {
    const splitOverride: TodayOverride = {
      date: '2026-11-25',
      split: true,
      selectedPart: 2,
      result: {
        ...sampleResult,
        parts: [
          { name: 'Part 1', minutes: 10, items: [sampleResult.items[0]] },
          {
            name: 'Part 2',
            minutes: 10,
            items: [{ id: 'bridge_glute', name: 'Glute bridge', dose: '2x10', dose_text: '2 sets of 10', cautions: [] }],
          },
        ],
        changes: ['split'],
        notes: ['Split in two: do part 2 later today.'],
      },
    };

    const resolved = resolveWorkoutScreenSession({
      todayIso: '2026-11-25',
      todayWeekday: 'Wed',
      checkinSession: null,
      cachedPlan: { status: 'plan', schedule: baseSchedule },
      lastCheckin: null,
      library: [],
      todayOverride: splitOverride,
    });

    expect(resolved.restDay).toBe(false);
    expect(resolved.sessionTitle).toBe('Wed: Full Body B (Part 2)');
    expect(resolved.splitPart).toBe(2);
    expect(resolved.exercises.map((e) => e.id)).toEqual(['bridge_glute']);
    expect(resolved.todayNotes[0]).toContain('Split in two');
  });
});
