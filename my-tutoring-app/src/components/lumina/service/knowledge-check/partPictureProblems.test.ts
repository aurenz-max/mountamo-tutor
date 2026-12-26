import { describe, expect, it, vi, beforeEach } from 'vitest';

const { generateContent } = vi.hoisted(() => ({ generateContent: vi.fn() }));
vi.mock('../aiClient', () => ({ ai: { models: { generateContent } } }));

import { askableThings, partSpots, partQuestions } from '../../things/partQuestions';
import { knowledgeCheckOracle } from '../qa/oracles/knowledge-check';
import { knowledgeCheckItems, knowledgeCheckKey, knowledgeCheckScene, knowledgeCheckAsk } from '../../primitives/knowledgeCheckWorkspace';
import type { MultipleChoiceProblemData } from '../../types';
import { labelsOfPixel } from '../../primitives/problem-primitives/PartPicture';
import { viewedThing } from '../../things/views';
import { partPictureProblem, partPicturesFor } from './partPictureProblems';

const all = partQuestions('excavator');
const everyThing = askableThings().flatMap(partQuestions);
const opts = { topic: 'How excavators work', gradeLevel: 'elementary' };

beforeEach(() => { generateContent.mockReset(); });

describe('the excavator questions', () => {
  it('has seven, each about a part on the drawing, with room for a stuck child to rule one out', () => {
    expect(all).toHaveLength(7);
    for (const q of all) {
      expect(partSpots(q.thing, q.view, q.parts)).toHaveLength(q.parts.length);
      expect(q.parts).toContain(q.answer);
      expect(q.far).toHaveLength(2);
      expect(q.parts).toEqual(expect.arrayContaining([...q.far]));
      expect(q.far).not.toContain(q.answer);
      expect(q.parts.length).toBeLessThanOrEqual(5);
    }
  });

  it.each(all)('$answer: touched, never said, and nothing the tutor is told points at it', (q) => {
    const p = partPictureProblem(q, 'elementary', 'x');
    const [item, ...rest] = knowledgeCheckItems({ problems: [p] }).items;
    expect(rest).toEqual([]);
    expect(item.kind).toBe('choice_tap');
    expect(item.options!.find(o => o.id === item.correctOptionId)!.text).toBe(q.answer);
    expect(knowledgeCheckKey(item)).toBeNull();
    expect(knowledgeCheckAsk(item).toLowerCase()).not.toMatch(new RegExp(`\\b${q.answer.toLowerCase()}\\b(?!es)`));
    expect(knowledgeCheckScene(item, false).facts!.choices).toMatch(/^Lettered parts: A is the /);
    expect(knowledgeCheckOracle.verify({ problems: [p] }, { gradeLevel: 'Grade 2' } as never).violations).toEqual([]);
  });

  it('two questions about one part both stay pictures', () => {
    const p = partPictureProblem(all[0], 'elementary', 'x');
    expect(knowledgeCheckItems({ problems: [p, { ...p, id: 'y' }] }).items.map(i => i.kind)).toEqual(['choice_tap', 'choice_tap']);
  });
});

it("reads a part from its colour on the drawing: a shaded boom may be the engine cover's yellow, a bucket is only a bucket, a grey ram is nobody's", () => {
  const { labels } = viewedThing('excavator')!.views.parts!;
  const names = (rgba: number[]) => labelsOfPixel(rgba, labels).map(l => l.name);
  expect(names([185, 113, 26, 255])).toEqual(['Engine cover', 'Boom']);
  expect(names([133, 60, 169, 255])).toEqual(['Bucket']);
  expect(names([200, 205, 212, 255])).toEqual([]);
  expect(names([133, 60, 169, 20])).toEqual([]);
});

describe('every thing with part questions', () => {
  it('has them for machines, animals, plants and places, and every one of its things has some', () => {
    expect(askableThings().length).toBeGreaterThanOrEqual(25);
    for (const thing of askableThings()) expect(partQuestions(thing).length, thing).toBeGreaterThanOrEqual(2);
  });
  it.each(everyThing.map(q => [`${q.thing} ${q.view} ${q.answer}`, q] as const))('%s: on the drawing, two to rule out, and the ask never says it', (_, q) => {
    expect(partSpots(q.thing, q.view, q.parts)).toHaveLength(q.parts.length);
    expect(q.parts).toContain(q.answer);
    expect(q.far).toHaveLength(2);
    expect(q.parts).toEqual(expect.arrayContaining([...q.far]));
    expect(q.far).not.toContain(q.answer);
    expect(q.parts.length).toBeLessThanOrEqual(5);
    expect(q.ask.toLowerCase()).not.toMatch(new RegExp(`\\b${q.answer.toLowerCase()}\\b`));
    const p = partPictureProblem(q, 'elementary', 'x');
    expect(knowledgeCheckOracle.verify({ problems: [p] }, { gradeLevel: 'Grade 2' } as never).violations).toEqual([]);
  });
  it('no two questions of one view ask the same thing', () => {
    const keys = everyThing.map(q => `${q.thing}|${q.view}|${q.ask}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it.each([['The parts of a bulldozer', 'bulldozer'], ['How a frog swims and jumps', 'frog'], ['Fire trucks', 'fire-truck'], ['Parts of a tree', 'tree']])('%s gets a %s picture', (topic, thing) => {
    const [p] = partPicturesFor([topic], { ...opts, topic });
    expect((p?.visual as { data: { thing: string } } | undefined)?.data.thing).toBe(thing);
  });
});

describe('which lessons get one', () => {
  const gets = (text: string, o: Partial<typeof opts> & Record<string, unknown> = {}) => partPicturesFor([text], { ...opts, ...o })[0];
  it.each(['How excavators work', 'Name the parts of an excavator', 'Excavators'])('%s', (t) => { expect(gets(t, { topic: t })).not.toBeNull(); });
  it.each(['Count the excavators', 'Compare how two excavators dig', 'Sequence the steps an excavator works through', 'Dump trucks and excavators at work'])('not: %s',
    (t) => { expect(gets(t, { topic: t })).toBeNull(); });
  it('not in kindergarten, for analysis, or at a harder tier', () => {
    expect(gets(opts.topic, { gradeLevel: 'kindergarten' })).toBeNull();
    expect(gets(opts.topic, { bloomsTier: 'analyze' })).toBeNull();
    expect(gets(opts.topic, { tier: 'hard' })).toBeNull();
    expect(gets(opts.topic, { tier: 'easy' })).not.toBeNull();
  });
  it('one per objective, two at most, never the same', () => {
    const got = partPicturesFor(['Name the parts', 'Explain how the parts work', 'Find the bucket'], opts);
    expect(got.map(Boolean)).toEqual([true, true, false]);
    expect(got[0]!.question).not.toBe(got[1]!.question);
  });
});

it('takes the place of one written question, and carries its objective', async () => {
  const { generateKnowledgeCheck } = await import('./generate-knowledge-check');
  generateContent.mockImplementation(async (req: { contents: unknown }) => {
    const planning = generateContent.mock.calls.length === 1;
    return { text: JSON.stringify(planning
      ? { topic: 't', gradeLevel: 'elementary', assessmentArc: 'x', subject: 'science', problems: [{ index: 0, problemType: 'true_false', difficulty: 'easy', insetType: null, visualType: null, brief: 'b', cognitiveNote: 'c', objectiveId: 'o1' }] }
      : { problems: [{ id: 'tf_1', difficulty: 'easy', statement: 'An excavator digs holes.', correct: true, rationale: 'r', teachingNote: '', successCriteria: [] }] }), req };
  });
  const problems = await generateKnowledgeCheck('How excavators work', 'elementary', { useOrchestrator: true, count: 2, preciseGrade: '2',
    objectives: [{ id: 'o1', text: 'Name the parts of an excavator and what they do', subskillId: 'S1', skillId: 'K1' }] as never });
  expect(problems).toHaveLength(2);
  expect(problems[0]).toMatchObject({ type: 'multiple_choice', visual: { type: 'part-picture' }, objectiveId: 'o1', subskillId: 'S1', skillId: 'K1' });
  expect((problems[0] as MultipleChoiceProblemData).options).toHaveLength(5);
  expect(problems[1].type).toBe('true_false');
});
