import { describe, expect, it } from 'vitest';
import type { ExhibitManifest } from '../../../types';
import { bringNext, buildNext, poolFrom, type PieceState } from './lessonPlan';
import { nextProblems, plainNext, possibleMoves } from './next';
import { PLAIN_LINES, addTry, recordResult, repairLines, startObjectives } from './pieces';

const objectives = [{ id: 'o1', text: 'Name the digging parts', verb: 'identify' }, { id: 'o2', text: 'Compare how they dig', verb: 'compare' }];
const block = (objectiveId: string, ...components: object[]) => ({ objectiveId, objectiveText: '', objectiveVerb: '', components });
const item = (componentId: string, config: object = {}) => ({ componentId, instanceId: componentId, title: componentId, intent: `Teach with ${componentId}`, config });
const manifest = (...objectiveBlocks: object[]) => ({ topic: 'Diggers', objectiveBlocks } as unknown as ExhibitManifest);

describe('the lesson plan is a pool the tutor picks from', () => {
  const pool = poolFrom(manifest(
    block('o1', item('picture-card', { targetEvalMode: 'find_part' }), item('picture-card', { targetEvalMode: 'part_job' }), item('agent-canvas', { canvasId: 'digger-scoops', maxProblems: 3 })),
    block('renamed', item('comparison-panel'), item('construction-site-diorama'), item('ten-frame', { targetEvalMode: 'build|no-such-mode' })),
  ), objectives, 'preschool');

  it('keeps what this child can work, each activity once, under its objective', () => {
    expect(pool.map(p => [p.objectiveId, p.componentId, p.evalMode])).toEqual([
      ['o1', 'picture-card', 'find_part'], ['o1', 'canvas:digger-scoops', 'default'], ['o2', 'comparison-panel', 'compare'], ['o2', 'ten-frame', 'build']]);
    expect(pool[1].config).toMatchObject({ canvasId: 'digger-scoops', maxProblems: 3 });
  });

  const states = (over: Record<string, PieceState>) => (id: string): PieceState => over[id] ?? 'waiting';
  it('builds the idea being taught first, and the next idea before its third activity', () => {
    expect(buildNext(pool, states({}), ['o1', 'o2'])?.id).toBe('plan-1');
    expect(buildNext(pool, states({ 'plan-1': 'building', 'plan-2': 'ready' }), ['o1', 'o2'])?.id).toBe('plan-3');
    expect(buildNext(pool, states({}), ['o2'])?.id).toBe('plan-3');
  });
  it('brings the tutor\'s choice when it is ready, else one that is, and never one already used', () => {
    expect(bringNext(pool, states({ 'plan-1': 'ready', 'plan-2': 'ready' }), 'o1', 'plan-2')?.id).toBe('plan-2');
    expect(bringNext(pool, states({ 'plan-1': 'ready', 'plan-2': 'building' }), 'o1', 'plan-2')?.id).toBe('plan-1');
    expect(bringNext(pool, states({ 'plan-1': 'used', 'plan-2': 'failed' }), 'o1')).toBeUndefined();
  });
});

describe('one right answer does not end a lesson (Chris, 12-28: two activities, two minutes)', () => {
  const one = objectives.slice(0, 1);
  const played = (n: number) => { let runs = startObjectives(one); for (let i = 0; i < n; i++) runs = recordResult(addTry(runs, 'o1', { instanceId: `p${i}`, componentId: 'c', evalMode: 'm' }), `p${i}`, 'right'); return runs; };
  it('a lesson of one idea gets about five activities while the plan has them', () => {
    expect(possibleMoves(played(1), 'o1', 4)).toEqual(['again']);
    expect(plainNext(played(1), 'o1', 'right', 4).move).toBe('again');
    expect(possibleMoves(played(5), 'o1', 1)).toEqual(['again', 'next']);
    expect(possibleMoves(played(1), 'o1', 0)).toContain('next');
  });
  it('but a child who asks to move on, or has stopped, is never held', () => {
    expect(possibleMoves(played(1), 'o1', 4, true)).toContain('next');
  });
  it('the tutor names an activity the plan holds for that move', () => {
    const option = { id: 'plan-2', objective: 'x', title: 'Dig', what: 'dig', ready: true };
    const req = { moves: ['again' as const], earlier: [], tries: [{ title: 'T', componentId: 'c', evalMode: 'm', end: 'right' as const }], planned: { again: [option], next: [] } };
    expect(nextProblems({ move: 'again', piece: 'plan-2', say: 'You know your digger parts.' }, req)).toEqual([]);
    expect(nextProblems({ move: 'again', piece: 'plan-9', say: 'You know your digger parts.' }, req)).toHaveLength(1);
  });
});

describe('one bad line does not cost Pip the others', () => {
  it('keeps the good lines and says the plain one for the bad', () => {
    const good = { bring: 'Now let\'s look at two diggers.', open: '', teach: ['A backhoe has a bucket at each end.'], handOver: 'Your turn! Tap the picture.', right: 'Yes, that one has tracks!', miss: 'Tracks go all the way around.' };
    expect(repairLines({ ...good, right: 'Which one has tracks?' })).toEqual({ ...good, right: PLAIN_LINES.right });
  });
});
