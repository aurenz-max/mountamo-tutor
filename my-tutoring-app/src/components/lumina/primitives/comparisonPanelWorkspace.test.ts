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
