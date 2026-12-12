import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/authApiClient', () => ({ authApi: { post: vi.fn(async () => ({})) } }));

import { namedEvidence } from './namedMisconception';

const problem = { missId: 'place.digit-face-value', missScene: { tens: 0, ones: 3, number: 38 } };
const first = { earlierTries: 0, helped: false };

describe('namedEvidence', () => {
  it('reads the recorded wrong build as the idea shown, whatever the key order', () => {
    expect(namedEvidence(problem, { ...first, correct: false, scene: { number: 38, ones: 3, tens: 0 } })).toBe('shown');
  });
  it('says nothing for any other wrong build', () => {
    expect(namedEvidence(problem, { ...first, correct: false, scene: { number: 38, ones: 8, tens: 3 } })).toBeNull();
  });
  it('counts a pass only on the first Check with no help', () => {
    const scene = { tens: 3, ones: 0, number: 38 };
    expect(namedEvidence(problem, { ...first, correct: true, scene })).toBe('passed');
    expect(namedEvidence(problem, { correct: true, scene, earlierTries: 1, helped: false })).toBeNull();
    expect(namedEvidence(problem, { correct: true, scene, earlierTries: 0, helped: true })).toBeNull();
  });
  it('ignores a problem with no missId', () => {
    expect(namedEvidence({ missScene: problem.missScene }, { ...first, correct: false, scene: problem.missScene })).toBeNull();
  });
});
