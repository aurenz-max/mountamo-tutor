import { describe, expect, it } from 'vitest';
import type { ExhibitManifest } from '../../../types';
import { addSpokenPiece, bringNext, buildNext, nameOnDrawing, poolFrom, SPOKEN_PIECE, spokenSpare, type PieceState } from './lessonPlan';
import { nextProblems, offered, plainNext, possibleMoves } from './next';
import { PLAIN_LINES, addTry, answersAloud, recordResult, repairLines, startObjectives } from './pieces';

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
  // "A, hissing snake; B, Big S; C, little s", read to a child who cannot read, then 33 seconds of nothing, three times (2026-12-29).
  it('brings a pre-reader an activity Pip cannot hear only when no other is left', () => {
    const both = poolFrom(manifest(block('o1', item('foundation-explorer'), item('ten-frame', { targetEvalMode: 'build' }))), objectives, 'preschool');
    expect(both.map(p => p.componentId)).toEqual(['foundation-explorer', 'ten-frame']);
    expect(bringNext(both, states({ 'plan-1': 'ready', 'plan-2': 'building' }), 'o1', 'plan-1', false, 'preschool')?.componentId).toBe('ten-frame');
    expect(bringNext(both, states({ 'plan-1': 'ready', 'plan-2': 'failed' }), 'o1', undefined, true, 'preschool')?.componentId).toBe('foundation-explorer');
    // The idea has had an activity: one she cannot hear never follows it, not even as the tutor's choice.
    expect(bringNext(both, states({ 'plan-1': 'ready', 'plan-2': 'used' }), 'o1', 'plan-1', false, 'preschool')).toBeUndefined();
    expect(bringNext(both, states({ 'plan-1': 'ready', 'plan-2': 'building' }), 'o1', undefined, false, 'Grade 3')?.componentId).toBe('foundation-explorer');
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
    const good = { open: '', teach: ['A backhoe has a bucket at each end.'], handOver: 'Your turn! Tap the picture.', right: 'Yes, that one has tracks!', miss: 'Tracks go all the way around.' };
    expect(repairLines({ ...good, right: 'Which one has tracks?' })).toEqual({ ...good, right: PLAIN_LINES.right });
  });
});

describe('the child answers aloud in every lesson (Chris, 12-28: the spoken boss modes are the foundation)', () => {
  it('adds spoken practice to a plan worked only by hand, and leaves one that has a spoken activity alone', () => {
    const hands = manifest(block('o1', item('picture-card', { targetEvalMode: 'find_part' })), block('o2', item('comparison-panel')));
    expect(addSpokenPiece(hands, objectives)?.objectiveBlocks?.[0].components.map(c => c.componentId)).toEqual([SPOKEN_PIECE]);
    const pool = poolFrom(hands, objectives, 'preschool');
    expect(pool.at(-1)).toMatchObject({ componentId: SPOKEN_PIECE, objectiveId: 'o2' });
    expect(answersAloud(pool.at(-1)!.componentId, pool.at(-1)!.evalMode)).toBe(true);
    expect(addSpokenPiece(hands, objectives)).toBeNull();
    expect(addSpokenPiece(manifest(block('o1', item('picture-card', { targetEvalMode: 'name_part' }))), objectives)).toBeNull();
  });
  it('names the parts on the library\'s drawing, beside the card that finds them by hand', () => {
    const hands = manifest(block('o1', item('picture-card', { targetEvalMode: 'find_part' })));
    const added = addSpokenPiece(hands, objectives)!;
    (added.objectiveBlocks![0].components[0].config as Record<string, unknown>).targetEvalMode = 'say_answer';
    nameOnDrawing(added, 'backhoe-loader');
    expect(poolFrom(hands, objectives, 'preschool').map(p => `${p.componentId}/${p.evalMode}`)).toEqual(['picture-card/find_part', 'picture-card/name_part']);
  });
  it('a spoken activity that could not be made is stood in for by the drawing, once', () => {
    const pool = poolFrom(manifest(block('o1', item('comparison-panel'), item(SPOKEN_PIECE, { targetEvalMode: 'say_answer' }))), objectives, 'preschool');
    const failed = (id: string): PieceState => (id === pool[1].id ? 'failed' : 'ready');
    const spare = spokenSpare(pool, failed, pool[1], 'excavator')!;
    expect(spare).toMatchObject({ id: 'plan-3', componentId: 'picture-card', evalMode: 'name_part', objectiveId: 'o1' });
    expect(spokenSpare([...pool, spare], () => 'failed', spare, 'excavator')).toBeUndefined();
    expect(spokenSpare(pool, failed, pool[0], 'excavator')).toBeUndefined();
    expect(spokenSpare(pool, failed, pool[1], undefined)).toBeUndefined();
  });
  it('reads "mixed" as all of an activity\'s ways, the spoken one too', () => {
    expect(poolFrom(manifest(block('o1', item('picture-card', { targetEvalMode: 'mixed' }))), objectives, 'preschool')[0].evalMode).toContain('name_part');
  });
  it('the last activity on an idea is the spoken one when the child has not spoken yet', () => {
    const o = (id: string, aloud: boolean) => ({ id, objective: '', title: id, what: '', ready: true, aloud });
    const options = [o('tap', false), o('say', true)];
    expect(offered(options, 4, 1, false).map(x => x.id)).toEqual(['say']);
    expect(offered(options, 2, 1, false)).toHaveLength(2);
    expect(offered(options, 4, 1, true)).toHaveLength(2);
    expect(offered(options.slice(0, 1), 4, 1, false)).toHaveLength(1);
  });
});
