import { describe, expect, it } from 'vitest';
import { ILL_ANSWER, ILL_REST_MESSAGE } from '../illnessWording';

// Doctor's review, 29 Nov 2026 (the owner filled it in): having malaria doesn't by itself mean rest, so the
// rest answer and its message name fever and feeling ill, not malaria. Both screens read these constants.
describe('illness wording', () => {
  it('does not name malaria in the rest answer or its message', () => {
    expect(ILL_ANSWER).toBe('Fever or feeling ill · rest today');
    expect(`${ILL_ANSWER} ${ILL_REST_MESSAGE}`.toLowerCase()).not.toContain('malaria');
  });

  it('still says a fever means rest today', () => {
    expect(ILL_REST_MESSAGE).toContain('fever');
    expect(ILL_REST_MESSAGE).toContain('Rest today');
  });
});
