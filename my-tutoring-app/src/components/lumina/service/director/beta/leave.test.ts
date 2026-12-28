import { describe, expect, it } from 'vitest';
import { CALM_MS, STOPPED_MS, leaveProblems, mayConsiderLeaving, plainLeave } from './leave';

const still = { sinceAct: CALM_MS + 1, sinceMove: CALM_MS + 1, asking: false, unanswered: false };
describe('when the board may change', () => {
  it('never while the child is in the middle of something', () => {
    expect(mayConsiderLeaving(still)).toBe(true);
    // Chris's run: the canvas took the drawing 0.1 s after his tap, before Pip had answered it.
    expect(mayConsiderLeaving({ ...still, sinceAct: 100, unanswered: true })).toBe(false);
    expect(mayConsiderLeaving({ ...still, sinceAct: 100 })).toBe(false);
    expect(mayConsiderLeaving({ ...still, sinceMove: 200 })).toBe(false);
    expect(mayConsiderLeaving({ ...still, asking: true })).toBe(false);
    expect(mayConsiderLeaving({ sinceAct: STOPPED_MS, sinceMove: 0, asking: true, unanswered: false })).toBe(true);
  });
  it('is always said out loud', () => {
    expect(leaveProblems({ move: 'go', say: '' })).not.toEqual([]);
    expect(leaveProblems({ move: 'go', say: 'You found the tracks! Now let\'s do something new.' })).toEqual([]);
    expect(leaveProblems({ move: 'go', say: 'You found the tracks and the boom!' }, ['Tracks'])).toEqual(['the child did not find: Tracks']);
    expect(leaveProblems({ move: 'go', say: 'You spotted the tracks and cab, now the next one.' }, ['Tracks', 'Cab'])).toEqual(['the child did not find: Tracks, Cab']);
    expect(leaveProblems({ move: 'stay', say: '' })).toEqual([]);
    expect(leaveProblems({ move: 'stay', say: 'Which part scoops the dirt?', find: 'Bucket' }, ['Bucket', 'Boom'])).toEqual([]);
    expect(leaveProblems({ move: 'stay', say: 'Tap the wheels!', find: 'Wheels' }, ['Bucket'])).not.toEqual([]);
    expect(leaveProblems({ move: 'go', say: 'You counted all five strawberries!' }, [], [])).not.toEqual([]);
    expect(leaveProblems({ move: 'go', say: 'You counted all five strawberries!' }, [], ['tapped a strawberry'])).toEqual([]);
    expect(leaveProblems({ move: 'swap', say: 'x' })).not.toEqual([]);
  });
  it('stays by itself when the tutor does not answer, unless the child has had a real look or stopped', () => {
    expect(plainLeave(['tapped the Tracks'], 3000).move).toBe('stay');
    for (const c of [plainLeave(['a', 'b', 'c', 'd'], 3000), plainLeave([], STOPPED_MS)]) { expect(c.move).toBe('go'); expect(leaveProblems(c)).toEqual([]); }
  });
});
