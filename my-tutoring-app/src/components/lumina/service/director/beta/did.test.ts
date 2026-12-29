import { describe, expect, it } from 'vitest';
import { claimedFromObjective, newAttempts, spokenDid, type Attempt } from './did';
import { nextProblems } from './next';

const said = (response: string, correct = true, itemId = 'a'): Attempt => ({ itemId, response, source: 'speech', correct });

describe('what the child said out loud reaches the tutor', () => {
  it('finds only the new attempts, also when the oldest have dropped off and an answer repeats', () => {
    const [a, b, c] = [said('orange', false), said('orange', false), said('apple')];
    expect(newAttempts([], [a])).toEqual([a]);
    expect(newAttempts([a], [a, b])).toEqual([b]);
    expect(newAttempts([a, b], [b, c])).toEqual([c]);
    expect(newAttempts([a, b, c], [a, b, c])).toEqual([]);
  });
  it('says what was said, right or wrong, and leaves taps to their own notes', () => {
    expect(spokenDid(said('the orange'), 'Which is heavier?')).toBe('right: said "the orange" when asked: Which is heavier?');
    expect(spokenDid(said('the leaf', false))).toBe('wrong: said "the leaf"');
    expect(spokenDid({ ...said('apple'), source: 'gesture' })).toBeNull();
    // An explanation is never a right answer: the opening reads "right:" as a solved task.
    expect(spokenDid({ ...said('it went down'), explain: true })).toBe('asked how they knew, said "it went down"');
  });
});

describe('a closing line claims only what the child did', () => {
  const objective = 'Use comparison words such as heavier, lighter, and same weight';
  it('refuses the objective read back as done', () => {
    expect(claimedFromObjective('You used heavier, lighter, and same weight words!', objective, ['right: said "orange"'])).toContain('lighter');
    expect(claimedFromObjective('You found the heavier one!', objective, ['right: said "orange"'])).toEqual([]);
    expect(claimedFromObjective('You used heavier and lighter!', objective, ['right: said "heavier"', 'right: said "lighter"'])).toEqual([]);
  });
  it('sends the line back to the agent, and passes one about what was done', () => {
    const req = { moves: ['next'] as 'next'[], earlier: [], tries: [{ title: 'T', componentId: 'compare-objects', evalMode: 'x', end: 'right' as const }], objective, did: ['right: said "orange"'] };
    expect(nextProblems({ move: 'next', say: 'You used heavier, lighter, and same weight words!' }, req).join()).toContain('did does not show');
    expect(nextProblems({ move: 'next', say: 'You told me the orange!' }, req).join()).not.toContain('did does not show');
  });
});
