import { describe, expect, it } from 'vitest';
import { CALM_MS, STOPPED_MS, claimsWork, leaveProblems, mayConsiderLeaving, plainLeave, pointsOn } from './leave';
import { nextProblems } from './next';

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

describe('Pip never says the child did what they did not (pretend-child lesson, 2026-12-29)', () => {
  it('whatever the verb, when nothing was done', () => {
    for (const say of ['You practiced naming S and saying its sound. Now let’s try another!', 'You looked at the tall ribbon.', 'You counted all five!', 'You\'ve really listened well.'])
      expect(leaveProblems({ move: 'go', say }, [], [])).toContain('the child did nothing here: do not say they did');
    for (const say of ['Let\'s try another one together!', 'Do you need a new one? Here it comes.']) expect(claimsWork(say)).toBe(false);
    expect(leaveProblems({ move: 'go', say: 'You practiced naming S!' }, [], ['right: s'])).toEqual([]);
  });
  it('nor talks about the lesson\'s own pieces', () => {
    expect(leaveProblems({ move: 'go', say: 'This piece is finished; we listened for the first sound.' }, [], ['right: m'])).toHaveLength(1);
    expect(leaveProblems({ move: 'go', say: 'That puzzle piece fits! Now let\'s build a tower.' }, [], ['right: m'])).toEqual([]);
  });
  it('says once where the lesson goes', () => {
    expect(pointsOn('You made a wiggly S; now let’s find S among other letters.')).toBe(true);
    expect(pointsOn('S makes the sss sound, like the start of sun.')).toBe(false);
    expect(pointsOn('Now you know S. It hisses!')).toBe(false);
  });
  it('nor when it closes a piece that was left untouched', () => {
    const choice = { move: 'next', say: 'You practiced the letter S and its sound.' };
    const req = { moves: ['next' as const], earlier: [], tries: [{ title: 'Name S', componentId: 'letter-spotter', evalMode: 'name_it', end: 'left' as const }] };
    expect(nextProblems(choice, { ...req, did: [] })).toContain('the child did nothing in this piece: do not say they did');
    expect(nextProblems(choice, { ...req, did: ['right: s'] })).toEqual([]);
  });
});
