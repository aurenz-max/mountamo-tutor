import { describe, expect, it } from 'vitest';
import { compareItems, compareMiss, compareAsk, whichOneChecks } from './comparisonPanelWorkspace';

const item1 = { name: 'Excavator', visualPrompt: '', description: 'Its long arm reaches out.', points: ['Long arm', 'Moves on tracks'] };
const item2 = { name: 'Backhoe', visualPrompt: '', description: 'Its back arm digs.', points: ['Wheels on ground', 'Digging arm at back'] };

describe('comparison checks', () => {
  it('asks only about points the other thing does not share', () => {
    expect(whichOneChecks(item1, item2).map(c => [c.feature, c.answer])).toEqual([['Moves on tracks', 1], ['Wheels on ground', 2]]);
  });

  it('builds which-one items, then the statements, and never names the answer in the ask', () => {
    const items = compareItems({ item1, item2, gates: [{ question: 'Both machines have a bucket.', correctAnswer: true, rationale: '', unlocks: 'complete' }] });
    expect(items.map(i => i.id)).toEqual(['which-1', 'which-2', 'statement-1']);
    const ask = compareAsk(items[0], { item1, item2 });
    expect(ask).toContain('Moves on tracks');
    expect(ask.indexOf('Excavator')).toBeGreaterThan(ask.indexOf('which one'));
    expect(compareMiss(items[0], 2)).toBe('other_thing');
    expect(compareMiss(items[2], false)).toBe('said_false');
    expect(compareMiss(items[2], true)).toBeUndefined();
  });
});

describe('the lesson\'s own questions (checks)', () => {
  const apple = { name: 'Apple', visualPrompt: '', description: '', points: ['Red skin', 'Round shape'] };
  const block = { name: 'Toy Block', visualPrompt: '', description: '', points: ['Blue sides', 'Square shape'] };
  const data = {
    title: 'Which Weighs More?', intro: '', item1: apple, item2: block, synthesis: { mainInsight: '', keyDifferences: [], keySimilarities: [] },
    checks: [
      { ask: 'Which one makes its side of the scale go down?', answer: 'apple' },
      { ask: 'Which one is on the side that goes up?', answer: 'Toy Block' },
      { ask: 'Is the apple heavier?', answer: 'Apple' }, // names its own answer: dropped
      { ask: 'Which one is a pear?', answer: 'Pear' }, // no such picture: dropped
    ],
  };

  it('asks them instead of the points, with both names after the question', () => {
    const items = compareItems(data);
    expect(items.map(i => i.kind === 'which' && [i.ask, i.answer])).toEqual([
      ['Which one makes its side of the scale go down?', 1], ['Which one is on the side that goes up?', 2]]);
    expect(compareAsk(items[0], data)).toBe('Which one makes its side of the scale go down? The Apple or the Toy Block? Tap its picture.');
    expect(items.some(i => i.kind === 'which' && /Red skin/.test(i.feature))).toBe(false);
  });

  it('falls back to the points when none hold', () => {
    const items = compareItems({ ...data, checks: [{ ask: 'Is the apple heavier?', answer: 'Apple' }] });
    expect(items[0]).toMatchObject({ kind: 'which', feature: 'Red skin', answer: 1 });
  });

  it('drops a question taken out, and keeps the points', async () => {
    const { withoutChecks } = await import('./comparisonPanelWorkspace');
    const cut = withoutChecks(data as never, ['which-1']);
    expect(compareItems(cut).map(i => i.kind === 'which' && i.ask)).toEqual(['Which one is on the side that goes up?']);
    expect(cut.item1.points).toEqual(apple.points);
  });
});
