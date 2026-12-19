import { describe, expect, it, vi } from 'vitest';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: vi.fn(), setItem: vi.fn() } }));
vi.mock('../offlineQueue', () => ({ triggerSync: vi.fn() }));
vi.mock('../appConfig', () => ({ useAppConfig: () => ({ community: true }) }));
vi.mock('../UserContext', () => ({ useUser: () => ({}) }));

import { afterReaction, ago, cardLines, type Post } from '../community';

const post: Post = {
  id: 'p_1', author: { id: 'c_1', nickname: 'Ada', you: false }, at: 0, card: null, text: 'hi', comments_on: true,
  reactions: { well_done: 2, strong: 0, keep_going: 0 }, mine: null, comments: 0, checking: false, new_comments: false,
};

describe('community', () => {
  it('counts a reaction, changes it and takes it back', () => {
    const one = afterReaction(post, 'well_done');
    expect([one.mine, one.reactions.well_done]).toEqual(['well_done', 3]);
    const two = afterReaction(one, 'strong');
    expect([two.mine, two.reactions]).toEqual(['strong', { well_done: 2, strong: 1, keep_going: 0 }]);
    const none = afterReaction(two, 'strong');
    expect([none.mine, none.reactions.strong]).toEqual([null, 0]);
    expect(post.reactions.well_done).toBe(2);
  });

  it('writes cards, with only what is known', () => {
    expect(cardLines({ kind: 'workout', name: 'Full body B', minutes: 19, moves: 6 })).toEqual({ title: 'Workout done', line: 'Full body B · 19 min · 6 moves' });
    expect(cardLines({ kind: 'workout', name: null, minutes: null, moves: 1 }).line).toBe('1 move');
    expect(cardLines({ kind: 'week', done: 2, planned: 3 })).toEqual({ title: 'This week', line: '2 of 3 sessions done' });
  });

  it('says how long ago', () => {
    const now = new Date(2026, 11, 19, 1, 30);
    const before = (minutes: number) => now.getTime() / 1000 - minutes * 60;
    expect([0.2, 5, 70, 120, 24 * 60, 3 * 24 * 60].map((m) => ago(before(m), now))).toEqual(['Now', '5 min', '1 h', 'Yesterday', 'Yesterday', '16 Dec']);
  });
});
