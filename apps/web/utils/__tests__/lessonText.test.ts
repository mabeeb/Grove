import { describe, expect, it } from 'vitest';
import { exerciseGuide } from '../exerciseGuide';
import { lessonText } from '../lessonText';
import guides from '../../data/exerciseGuides.json';

describe('what readers see', () => {
  it('keeps checkers\' notes out of lessons and turns sources into links', () => {
    expect(lessonText('Rest helps. `[CHECK: approve this.]` Sleep too. [^https://www.who.int/a] [^https://www.who.int/a]')).toEqual({ text: 'Rest helps. Sleep too.', sources: ['https://www.who.int/a'] });
  });

  it('has steps for most moves and no notes between ourselves', () => {
    expect(Object.keys(guides).length).toBeGreaterThan(50);
    expect(JSON.stringify(guides)).not.toMatch(/reviewer|\[CHECK|draft/i);
    expect(exerciseGuide('squat')?.steps.length).toBeGreaterThan(3);
    expect(exerciseGuide('hollow-hold')).toBeNull();
  });
});
