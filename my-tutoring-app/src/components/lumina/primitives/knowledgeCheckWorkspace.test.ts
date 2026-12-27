import { expect, it } from 'vitest';
import { knowledgeCheckAssignment, knowledgeCheckMiss, knowledgeCheckSpokenMisses, knowledgeCheckStep, onScreenWorkText, tapMenuOf } from './knowledgeCheckWorkspace';
import type { KnowledgeCheckItem } from './knowledgeCheckScript';

const tap = (texts: string[], correct: number) => ({ id: 'p0-mc', kind: 'choice_tap', problemIndex: 0, prompt: '',
  options: texts.map((text, i) => ({ id: String.fromCharCode(65 + i), text })), correctOptionId: String.fromCharCode(65 + correct) }) as KnowledgeCheckItem;
const stars = tap(['4', '5', '6', '9'], 1), words = tap(['a park', 'a lake', 'a school'], 0);
const point = { id: 'p1-pt', kind: 'point_to', problemIndex: 1, prompt: '', targetTokenId: 't4', stimulus: { insetType: 'number-sentence',
  tokens: [{ id: 't0', text: '3', kind: 'number' }, { id: 't1', text: '−', kind: 'operator' }, { id: 't2', text: '1', kind: 'number' },
    { id: 't3', text: '=', kind: 'operator' }, { id: 't4', text: '2', kind: 'number' }] } } as KnowledgeCheckItem;

const tf = { id: 'p2-tf', kind: 'true_false', problemIndex: 2, prompt: 'A factory makes toys.', correctBool: true } as KnowledgeCheckItem;
const blank = { id: 'p3-blank', kind: 'blank', problemIndex: 3, prompt: 'The ___ is hot.', answerWord: 'sun', wordBank: ['rock', 'Sun'] } as KnowledgeCheckItem;

it('every printed menu beside an out-loud answer is a tap menu', () => {
  expect(tapMenuOf(tf)).toEqual({ cards: [{ id: 'true', text: 'True' }, { id: 'false', text: 'False' }], correctId: 'true' });
  expect(tapMenuOf(blank)?.correctId).toBe('bank-1');
  expect(knowledgeCheckStep(tf)).toBe('said_or_touched');
  expect(knowledgeCheckStep(blank)).toBe('said_or_touched');
  // A bank without the answer, or no bank, stays spoken: a touch could never be right.
  expect(knowledgeCheckStep({ ...blank, wordBank: ['rock', 'moon'] })).toBe('said');
  expect(knowledgeCheckStep({ ...blank, wordBank: [] })).toBe('said');
  expect(knowledgeCheckAssignment(tf)).toMatchObject({ id: 'p2-tf' });
});

it.each([
  [stars, 'B', undefined], [stars, 'A', 'one_less'], [stars, 'C', 'one_more'], [stars, 'D', 'other_number'],
  [words, 'A', undefined], [words, 'B', 'other_choice'],
  [point, 't4', undefined], [point, 't1', 'sign_token'], [point, 't3', 'sign_token'], [point, 't0', 'other_number_token'],
  // A spoken menu's cards take a touch too (USER 2026-12-13), so a touched spoken choice names its miss the same way.
  [{ ...stars, kind: 'choice' } as KnowledgeCheckItem, 'A', 'one_less'], [{ ...words, kind: 'match' } as KnowledgeCheckItem, 'B', 'other_choice'],
  [{ ...point, kind: 'say_it' } as KnowledgeCheckItem, 't1', undefined],
  // True or False and a word bank take a touch too (USER 2026-12-27).
  [tf, 'true', undefined], [tf, 'false', 'opposite_verdict'],
  [blank, 'bank-1', undefined], [blank, 'bank-0', 'other_bank_word'],
] as const)('%#', (item, tapped, miss) => {
  expect(knowledgeCheckMiss(item, tapped)).toBe(miss);
});

// A spoken item's known wrong answers (handoff 20 Part B): ids in precedence order, and no example is accepted.
const spoken = (extra: Partial<KnowledgeCheckItem>) => ({ id: 'p', problemIndex: 0, prompt: '', ...extra }) as KnowledgeCheckItem;
it.each([
  ['true_false', spoken({ kind: 'true_false', correctBool: true }), ['opposite_verdict'], ['true', 'yes']],
  ['word choice', spoken({ ...words, kind: 'choice' }), ['other_choice', 'two_choices'], ['a park']],
  ['number choice', spoken({ ...stars, kind: 'choice' }), ['one_less', 'one_more', 'other_number', 'two_choices'], ['5']],
  ['sort', spoken({ ...words, kind: 'sort', focusText: 'a swing' }), ['other_choice', 'two_choices', 'said_card_back'], ['a park']],
  ['blank', spoken({ kind: 'blank', answerWord: 'sun', wordBank: ['sun', 'rock'] }), ['other_bank_word'], ['sun']],
  ['how_many', spoken({ kind: 'how_many', expectedAnswer: 'four', alternates: ['4'], stimulus: { insetType: 'arrangement', count: 6, removed: 2 } as never }),
    ['said_start', 'one_short', 'one_over', 'short_by_more', 'over_by_more'], ['four', '4']],
  ['tap', stars, [], []],
] as const)('%s: spoken misses', (_name, item, ids, accepted) => {
  const misses = knowledgeCheckSpokenMisses(item);
  expect(misses.map(m => m.id)).toEqual(ids);
  const ok = accepted.map(a => a.toLowerCase());
  for (const m of misses) for (const e of m.examples ?? []) expect(ok).not.toContain(e.toLowerCase());
});

it.each([
  [{ studentWork: { selectedOptionId: 'b', options: [{ id: 'a', text: 'red' }, { id: 'b', text: 'green' }] } }, 'picked "green"'],
  [{ studentWork: { selectedAnswer: false, statement: 's' } }, 'picked "false"'],
  [{ studentWork: { orderedItems: ['dig', 'load'] } }, 'put them in this order: dig, then load'],
  [{ studentWork: { answer: 'it sinks', question: 'q' } }, 'wrote "it sinks"'],
  [{ studentWork: { itemCategories: { rock: 'sinks' } } }, 'sorted: rock → sinks'],
  [{ studentWork: { matches: { l1: ['r2'] }, leftItems: [{ id: 'l1', text: 'cow' }], rightItems: [{ id: 'r2', text: 'milk' }] } }, 'matched: cow → milk'],
  [undefined, ''],
] as const)('on-screen work %#', (work, text) => {
  expect(onScreenWorkText(work)).toBe(text);
});
