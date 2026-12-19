import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it, vi } from 'vitest';
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: vi.fn(), setItem: vi.fn() } }));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
import { buildApprovedLibraryMap } from '../../data/exercisesData';
import { dayWithoutPaused, planHasPaused, withoutPaused } from '../pausedMoves';

const raw = JSON.parse(readFileSync(resolve(__dirname, '../../../../Exercise library/exercises.json'), 'utf-8')).exercises;
const library = buildApprovedLibraryMap(raw.map((e: any) => ({ ...e, review: 'approved' }))) as any;
const answers: any = {"gender": "male", "date_of_birth": "1995-05-10", "red_flags": [], "cleared_by_doctor": false, "pregnancy_status": "no", "pregnancy": null, "after_birth": null, "days": 4, "activity": "moderate", "tried_before": "on_and_off", "start_intensity": "moderate", "stairs_ok": true, "floor_ok": true, "one_leg_ok": true, "fall_last_year": false, "where": "anywhere", "quiet": false, "equipment": ["sturdy_chair", "backpack", "wall", "doorway"], "injury_areas": [], "minutes": 10, "quit_reasons": [], "other_condition": false, "mostly_sitting": false, "sleep_hours": "6-8", "sleep_quality": "good", "preferred_time": "morning", "sick_today": false, "goals": ["health"], "focus_area": null};
const move = (id: string) => ({ id, name: library[id].name, dose: '2x10', caution: '' });

describe('exercises paused for safety', () => {
  const session = [move('push-up'), move('squat')];

  it('leaves other sessions alone', () => {
    expect(withoutPaused(session, ['plank'], library, answers, 'm')).toEqual({ moves: session, notes: [] });
  });

  it('swaps a paused move for another allowed one and says so', () => {
    const { moves, notes } = withoutPaused(session, ['push-up', 'knee-push-up'], library, answers, 'm');
    const ids = moves.map((m) => m.id);
    expect(ids).not.toContain('push-up');
    expect(ids).not.toContain('knee-push-up');
    expect(ids).toContain('squat');
    expect(new Set(ids).size).toBe(ids.length);
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatch(/^Our team is checking Push-up, so today you do .+\.$/);
    expect(moves).toHaveLength(2);
  });

  it('leaves it out when nothing is known about it', () => {
    const { ['push-up']: _gone, ...rest } = library;
    expect(withoutPaused(session, ['push-up'], rest, answers, 'm').moves.map((m) => m.id)).toEqual(['squat']);
  });

  it('does the same for a day of the plan, keeping everything else about the day', () => {
    const item = (id: string) => ({ id, name: library[id].name, dose: '2x10', dose_text: '2 × 10 reps', cautions: [] as string[] });
    const day = { weekday: 'Fri', name: 'Upper', minutes: 20, items: [item('push-up'), item('squat')] };
    const out = dayWithoutPaused(day, ['push-up'], library, answers, 'm');
    expect([out.day.weekday, out.day.items.length, out.notes.length]).toEqual(['Fri', 2, 1]);
    expect(out.day.items.some((i) => i.id === 'push-up')).toBe(false);
    expect(out.day.items[0].dose).toMatch(/^\d+x\d+/);
    expect(dayWithoutPaused(day, [], library, answers, 'm').day).toBe(day);
  });

  it('knows when a saved plan needs replacing', () => {
    const schedule = [{ items: [{ id: 'squat' }] }, { items: [{ id: 'push-up' }] }];
    expect([planHasPaused(schedule, ['push-up']), planHasPaused(schedule, []), planHasPaused(schedule, ['plank']), planHasPaused(null, ['plank'])]).toEqual([true, false, false, false]);
  });
});
