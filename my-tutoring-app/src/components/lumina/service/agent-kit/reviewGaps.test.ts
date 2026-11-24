/**
 * The 11-08 `/review-agent-primitive practice-studio` queue, items 1-5, as kit rules (qa/eval-reports/practice-studio-birth.md):
 * a help that states the answer or only adds words, levers that never reach the author, a tier code scores off the aim,
 * a false fact or an unchecked key that ships, and keys on a data display that code never worked out.
 */
import { describe, expect, it, vi } from 'vitest';

const generateContent = vi.hoisted(() => vi.fn());
vi.mock('../geminiClient', () => ({ ai: { models: { generateContent } } }));

import { buildSurfaceLevers, draftNotes, readDraft } from './itemLoop';
import { lookAt, type Looker } from './look';
import { askedAnswer, difficultyOf, shortcutChecks, statesAnswer } from './surfaces';

const graph = { kind: 'bar_graph', title: 'Pets', labels: ['Cat', 'Dog', 'Fish'], values: [4, 7, 2] };
const LINE = { kind: 'number_line', min: 0, max: 10, step: 1, marks: [{ value: 4, label: 'Cat' }, { value: 7, label: 'Dog' }] };
const raw = (extra: Record<string, unknown> = {}) => ({
  tier: 'medium', surface: 'choose', prompt: 'How many more chose Dog than Cat?', stimulus: [graph],
  options: [{ id: 'a', label: '3' }, { id: 'b', label: '11' }, { id: 'c', label: '7' }, { id: 'd', label: '2' }], key: 'a',
  asks: { op: 'difference', of: ['Dog', 'Cat'] },
  misconceptions: { b: 'You added the two bars. "How many more" asks for the difference.', c: 'That is the Dog bar alone.' },
  help: { says: 'Look at the two bars side by side.', add_stimulus: [LINE] },
  simplify: { says: 'Two cards are gone.', remove_options: ['c', 'd'] },
  why: 'compare two bars', ...extra,
});
const draft = (extra: Record<string, unknown> = {}) => readDraft(raw(extra), 'g-1', 5);

describe('help levers (item 1)', () => {
  it('refuses a help whose words or text display state the answer', () => {
    expect(buildSurfaceLevers(draft({ help: { says: 'Dog is 7 and Cat is 4, so it is 3.', add_stimulus: [LINE] } }), 1).refused.join())
      .toMatch(/help: it says "3", the answer/);
    expect(buildSurfaceLevers(draft({ help: { says: 'Look here.', add_stimulus: [{ kind: 'text', text: '7 - 4 = 3' }] } }), 1).refused.join())
      .toMatch(/help: it says "3"/);
  });
  it('refuses a help that only adds words, and passes one that draws', () => {
    expect(buildSurfaceLevers(draft({ help: { says: 'Subtract.', add_stimulus: [{ kind: 'text', text: 'Dog bar minus Cat bar' }] } }), 1).refused.join())
      .toMatch(/only adds words/);
    expect(buildSurfaceLevers(draft(), 1).refused).toEqual([]);
  });
  it('refuses a missing help or simplify, and a simplify that says the answer', () => {
    expect(buildSurfaceLevers(draft({ help: undefined, simplify: undefined }), 1).refused).toEqual([
      expect.stringMatching(/^help: none written/), expect.stringMatching(/^simplify: none written/)]);
    expect(buildSurfaceLevers(draft({ simplify: { says: 'It is 3 or 11.', remove_options: ['c', 'd'] } }), 1).refused.join()).toMatch(/simplify: what the tutor says/);
  });
  it('flags a miss hint that names the right answer, and an order help that gives the whole order', () => {
    expect(shortcutChecks(draft({ misconceptions: { b: 'No, the answer is 3.' } }).item).join()).toMatch(/hint for a wrong "b"/);
    const order = readDraft({ surface: 'order', prompt: 'Put the life cycle in order.', options: [{ id: 'e', label: 'egg' }, { id: 't', label: 'tadpole' }, { id: 'f', label: 'frog' }], key: ['e', 't', 'f'] }, 'o-1', 2).item;
    expect(statesAnswer(order, 'An egg hatches into a tadpole, which grows into a frog.')).toMatch(/every card in the right order/);
    expect(statesAnswer(order, 'Which one comes out of the water last?')).toBeNull();
  });
});

describe('notes sent back while rounds last (items 2 and 3)', () => {
  it('sends refused levers and a tier code scores off the aim', () => {
    const band = draft().item.difficulty.band, aim = band === 'easy' ? 'hard' : 'easy';
    const notes = draftNotes(draft({ help: undefined }), aim, 1);
    expect(notes.some(n => n.startsWith('lever: help: none written'))).toBe(true);
    expect(notes.find(n => n.startsWith('tier:'))).toMatch(new RegExp(`asked for ${aim}; code scores this item ${band}`));
    const d = draft();
    expect(draftNotes(d, d.item.difficulty.band, 1)).toEqual([]);
  });
  it('holds the item to the tier asked for, not the label it wrote', () => {
    expect(readDraft(raw({ tier: 'easy' }), 'g-1', 5).item.tier).toBe('easy'); // readDraft keeps the label; the loop passes the aim
  });
});

describe('keys worked out from a data display (item 5)', () => {
  it('works out difference, sum, value, most and least, and refuses a tie or an unknown bar', () => {
    const item = (asks: unknown) => draft({ asks }).item;
    expect(askedAnswer(item({ op: 'difference', of: ['Dog', 'Cat'] }))).toEqual({ value: 3 });
    expect(askedAnswer(item({ op: 'sum', of: [] }))).toEqual({ value: 13 });
    expect(askedAnswer(item({ op: 'value', of: ['fish'] }))).toEqual({ value: 2 });
    expect(askedAnswer(item({ op: 'most', of: [] }))).toEqual({ part: 'Dog' });
    expect(askedAnswer(item({ op: 'least', of: ['Cat', 'Dog'] }))).toEqual({ part: 'Cat' });
    expect(askedAnswer(item({ op: 'value', of: ['Bird'] }))).toMatchObject({ error: expect.stringMatching(/"Bird"/) });
    expect(askedAnswer(readDraft(raw({ stimulus: [{ ...graph, values: [7, 7, 2] }], asks: { op: 'most', of: [] } }), 'g', 1).item)).toMatchObject({ error: expect.stringMatching(/tie/) });
  });
  it('blocks a key card that does not say the worked-out answer, and a worked-out prompt with no asks', () => {
    expect(shortcutChecks(draft().item)).toEqual([]);
    expect(shortcutChecks(draft({ key: 'b' }).item).join()).toMatch(/the graph gives 3.*key card does not say 3/);
    expect(shortcutChecks(draft({ asks: undefined }).item).join()).toMatch(/give asks/);
    expect(shortcutChecks(draft({ asks: undefined, prompt: 'Look at the pets graph. Which card is a pet count on it?' }).item).join()).not.toMatch(/give asks/);
  });
  it('scores a worked-out step above reading one bar', () => {
    const reading = difficultyOf(draft({ asks: { op: 'value', of: ['Dog'] }, key: 'c', prompt: 'How many chose Dog?' }).item).score;
    expect(difficultyOf(draft().item).score).toBeGreaterThan(reading);
  });
});

describe('the blind reader (item 4)', () => {
  const looker = {} as Looker;
  const plan = { shot: false, solver: true, tierNotes: false };
  const item = () => draft().item;
  const solve = (extra: Record<string, unknown>) => ({ text: JSON.stringify({ answer: item().options.findIndex(o => o.id === 'a') + 1, difficulty_for_grade: 'medium', shortcut: null, issues: null, false_fact: null, ...extra }), usageMetadata: {} });

  it('blocks a false fact', async () => {
    generateContent.mockReset().mockResolvedValue(solve({ false_fact: '"Fish are mammals" is not true' }));
    expect((await lookAt(item(), { grade: 'grade 2', looker, plan })).blocking.join()).toMatch(/not true: "Fish are mammals"/);
  });
  it('retries a failed solve once, and blocks a key no reader checked', async () => {
    generateContent.mockReset().mockRejectedValueOnce(new Error('timeout')).mockResolvedValue(solve({}));
    const ok = await lookAt(item(), { grade: 'grade 2', looker, plan });
    expect(ok.blocking).toEqual([]);
    expect(ok.agree).toBe(true);
    generateContent.mockReset().mockRejectedValue(new Error('timeout'));
    expect((await lookAt(item(), { grade: 'grade 2', looker, plan })).blocking.join()).toMatch(/no independent check/);
  });
});
