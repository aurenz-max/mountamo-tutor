import { describe, expect, it } from 'vitest';
import { deepDiveWalk } from './walk';
import { validateDeepDiveData, deepDiveBoss } from '../../../primitives/visual-primitives/core/deep-dive/deepDive.boss';
import { deepDiveItems } from '../../../primitives/visual-primitives/core/deep-dive/deepDiveWorkspace';
import { blockTools, buildBlock, type BlockContext } from './blocks';
import type { WalkStepBlockData } from '../../../primitives/visual-primitives/core/deep-dive/types';

const walk = (topic: string, title = '') => deepDiveWalk({ topic, title, intent: '', gradeLevel: 'grade K student' });
const steps = (topic: string, title = '') => (walk(topic, title)?.blocks ?? []) as WalkStepBlockData[];

describe('deep dive walk on the drawing library', () => {
  it('teaches an excavator part by part, then asks a part by its job', () => {
    const d = walk('Excavators', 'How an excavator digs with its bucket')!;
    expect(d.walk?.things).toEqual(['excavator']);
    validateDeepDiveData(d);
    const s = d.blocks as WalkStepBlockData[];
    expect(s.length).toBeLessThanOrEqual(6);
    expect(s[0]).toMatchObject({ step: 'teach', lit: 'Bucket', answer: 'Bucket', ask: 'Tap the bucket.' });
    expect(s[0].teach).toBe('This is the bucket. It scoops up the dirt.');
    expect(s.find(x => x.lit === 'Tracks')?.teach).toMatch(/^These are the tracks\./);
    const job = s[s.length - 1];
    expect(job.step).toBe('job');
    expect(job.lit).toBeNull();
    expect(s.filter(x => x.step === 'teach').map(x => x.answer)).toContain(job.answer);
  });

  it('tells two machines apart by the part only one has', () => {
    const s = steps('Excavators and backhoes');
    expect(new Set(s.flatMap(x => x.things))).toEqual(new Set(['excavator', 'backhoe']));
    const which = s.find(x => x.step === 'which')!;
    expect(which.things).toHaveLength(2);
    expect(which.others).toEqual(which.things.filter(t => t !== which.answer));
    // The part asked about is on the answer's drawing only.
    expect(s.find(x => x.step === 'teach' && x.answer.toLowerCase() === which.label.replace(/^Which one has (.+)\?$/, '$1'))?.things[0]).toBe(which.answer);
    expect(s.some(x => x.teach.startsWith('Now the '))).toBe(true);
    validateDeepDiveData(walk('Excavators and backhoes'));
  });

  it('is Pip\'s whole line as the task, and taps the part on the drawing', () => {
    const d = walk('Excavators')!;
    const [first] = deepDiveItems(d);
    expect(deepDiveBoss.assignment(first).task).toBe(`${(first.block as WalkStepBlockData).teach} ${(first.block as WalkStepBlockData).ask}`);
  });

  it('makes no walk when the library has no drawing for the lesson', () => {
    expect(walk('Feelings and friendship')).toBeNull();
  });

  it('refuses a step whose part is not on the drawing', () => {
    const d = walk('Excavators')!;
    (d.blocks[0] as WalkStepBlockData).answer = 'Wheels';
    expect(() => validateDeepDiveData(d)).toThrow(/not on the drawing/);
  });
});

describe('a pre-reader deep dive written by the agent shows no made-up picture', () => {
  const ctx = { preReader: true, evalMode: 'explore', grade: 0, drawers: false } as BlockContext;
  it('refuses a painted picture, a diagram and a drawing of its own', () => {
    expect(buildBlock('hero-image', { label: 'Look', imagePrompt: 'an excavator', caption: 'x', altText: 'x' }, ctx)).toMatchObject({ error: expect.stringMatching(/library/) });
    expect(buildBlock('diagram', { label: 'Parts', svg: '<svg viewBox="0 0 400 300"></svg>' }, ctx)).toMatchObject({ error: expect.stringMatching(/library/) });
    expect(buildBlock('figure', { label: 'Parts', svg: '<svg viewBox="0 0 400 300"><rect/></svg>', caption: 'x', altText: 'x' }, ctx)).toMatchObject({ error: expect.stringMatching(/library/) });
    expect(buildBlock('prose', { label: 'Dig', paragraphs: ['It digs.'], figurePrompt: 'a digger' }, ctx)).toMatchObject({ error: expect.stringMatching(/library/) });
    expect(blockTools(ctx).map(t => t.name)).not.toContain('write_diagram');
  });
});
