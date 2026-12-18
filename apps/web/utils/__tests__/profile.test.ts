import { describe, expect, it, vi } from 'vitest';
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: vi.fn(), setItem: vi.fn() } }));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
import { findStates } from '../profile';

describe('finding a state', () => {
  it('finds it from the first letters of any word', () => {
    expect(findStates('lag')).toEqual(['Lagos']);
    expect(findStates('ibo')).toEqual(['Akwa Ibom']);
    expect(findStates('abu')).toEqual(['FCT (Abuja)']);
    expect(findStates('o')).toEqual(['Ogun', 'Ondo', 'Osun', 'Oyo']);
    expect(findStates('  ')).toEqual([]);
    expect(findStates('texas')).toEqual([]);
  });
});
