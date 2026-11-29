import { describe, expect, it } from 'vitest';
import { withoutRetiredAnswers } from '../retiredAnswers';

// Owner decision, 29 Nov 2026: "unwell right now" left sign-up; an old saved answer is dropped on load.
describe('withoutRetiredAnswers', () => {
  it('drops an old sick_today answer and says it changed', () => {
    const { answers, changed } = withoutRetiredAnswers({ nickname: 'Example', sick_today: true, days: 3 });
    expect(changed).toBe(true);
    expect(answers).toEqual({ nickname: 'Example', days: 3 });
  });

  it('drops it when it was false too', () => {
    expect(withoutRetiredAnswers({ sick_today: false }).answers).toEqual({});
  });

  it('leaves answers without it untouched', () => {
    const original = { nickname: 'Example', days: 3 };
    const { answers, changed } = withoutRetiredAnswers(original);
    expect(changed).toBe(false);
    expect(answers).toBe(original);
  });
});
