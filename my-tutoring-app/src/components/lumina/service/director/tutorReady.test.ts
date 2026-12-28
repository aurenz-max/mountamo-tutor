import { describe, expect, it } from 'vitest';
import { fitLine, whichOneChecks } from './tutorReady';

describe('tutor-ready lines', () => {
  it('fitLine keeps whole sentences up to the word limit', () => {
    expect(fitLine('This is the excavator.', 'It digs big holes.', 'Tap it!')).toBe('This is the excavator. It digs big holes. Tap it!');
    const long = fitLine('One two three four five six seven eight nine ten.', 'One two three four five six seven eight nine ten.', 'One two three four five six seven eight nine ten.');
    expect(long.split(/\s+/).length).toBeLessThanOrEqual(25);
  });

  it('whichOneChecks asks only about points the other machine does not share', () => {
    const checks = whichOneChecks(
      { points: ['Moves on tracks', 'Has an arm and bucket'] },
      { points: ['Wheels on ground', 'Has an arm and bucket'] },
    );
    expect(checks.map(c => [c.feature, c.answer])).toEqual([['Moves on tracks', 1], ['Wheels on ground', 2]]);
    for (const c of checks) expect(c.ask).toMatch(/Which one is that\? Tap it!$/);
  });
});
