import { describe, expect, it } from 'vitest';
import { MAX_TRIES, applyNext, earlierIdeas, nextProblems, plainNext, possibleMoves } from './next';
import { addTry, currentObjective, recordResult, startObjectives, type ObjectiveRun, type PieceResult } from './pieces';

const objectives = ['o1', 'o2', 'o3'].map(id => ({ id, text: `Idea ${id}`, verb: 'apply', grade: 'K' }));
let n = 0;
const tried = (runs: ObjectiveRun[], id: string, ...ends: (PieceResult | null)[]) => ends.reduce((r, end) => {
  const instanceId = `p${++n}`, next = addTry(r, id, { instanceId, componentId: 'ten-frame', evalMode: 'build' });
  return end ? recordResult(next, instanceId, end) : next;
}, runs);
const start = () => startObjectives(objectives);

describe('after a piece, the tutor chooses and code keeps the record true', () => {
  it('counts an idea as got only when the activity judged a piece right', () => {
    expect(applyNext(tried(start(), 'o1', 'right'), 'o1', { move: 'next' })[0].status).toBe('got');
    expect(applyNext(tried(start(), 'o1', 'miss'), 'o1', { move: 'next' })[0].status).toBe('moved_on');
    expect(applyNext(tried(start(), 'o1', null), 'o1', { move: 'next' })[0].status).toBe('moved_on');
    expect(applyNext(tried(start(), 'o1', 'right', 'miss'), 'o1', { move: 'next' })[0].status).toBe('got');
  });
  it('another go keeps the lesson on the idea, up to a limit', () => {
    const runs = tried(start(), 'o1', 'miss');
    expect(currentObjective(applyNext(runs, 'o1', { move: 'again' }))?.objective.id).toBe('o1');
    const many = tried(start(), 'o1', ...Array<PieceResult>(MAX_TRIES).fill('miss'));
    expect(possibleMoves(many, 'o1')).toEqual(['next']);
    expect(currentObjective(applyNext(many, 'o1', { move: 'again' }))?.objective.id).toBe('o2');
  });
  it('back reopens an earlier idea, then the lesson goes on where it was', () => {
    let runs = applyNext(tried(start(), 'o1', 'miss'), 'o1', { move: 'next' });
    runs = tried(runs, 'o2', 'right');
    expect(earlierIdeas(runs, 'o2').map(r => r.objective.id)).toEqual(['o1']);
    runs = applyNext(runs, 'o2', { move: 'back', objectiveId: 'o1' });
    expect(currentObjective(runs)?.objective.id).toBe('o1');
    runs = applyNext(tried(runs, 'o1', 'right'), 'o1', { move: 'next' });
    expect(currentObjective(runs)?.objective.id).toBe('o3');
  });
  it('refuses a move that is not possible, a go with no plan, and praise after a miss', () => {
    const req = { moves: ['again', 'next'] as ('again' | 'next')[], earlier: [], tries: [{ title: 'T', componentId: 'ten-frame', evalMode: 'build', end: 'miss' as const }] };
    expect(nextProblems({ move: 'back', say: 'We can try that one more time.' }, req)).not.toEqual([]);
    expect(nextProblems({ move: 'again', say: 'Two means one, and one more.' }, req)).not.toEqual([]);
    expect(nextProblems({ move: 'again', how: 'only one and two', say: 'Great job! Two means one, and one more.' }, req)).not.toEqual([]);
    expect(nextProblems({ move: 'again', how: 'only one and two', say: 'Two means one, and one more.' }, req)).toEqual([]);
  });
  it('goes on by itself when the tutor does not answer', () => {
    expect(plainNext(tried(start(), 'o1', 'miss'), 'o1', 'miss').move).toBe('again');
    expect(plainNext(tried(start(), 'o1', 'miss', 'miss'), 'o1', 'miss').move).toBe('next');
    expect(plainNext(tried(start(), 'o1', 'right'), 'o1', 'right').move).toBe('next');
  });
});
