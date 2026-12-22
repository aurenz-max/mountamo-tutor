import { describe, expect, it } from 'vitest';
import { rhymes, rhymingPairs } from './rhymePairs';

describe('rhymes by sound', () => {
  it.each([['sock', 'rock'], ['house', 'mouse'], ['bear', 'chair'], ['balloon', 'moon'], ['cow', 'plow'], ['log', 'frog']])('%s / %s', (a, b) => {
    expect(rhymes(a, b)).toBe(true);
  });
  it.each([['box', 'rock'], ['house', 'couch'], ['cat', 'cap'], ['cat', 'cat'], ['ten', 'tin'], ['car', 'door']])('not %s / %s', (a, b) => {
    expect(rhymes(a, b)).toBe(false);
  });
  it('finds the one rhyming pair of a poem', () => {
    expect(rhymingPairs(['sock', 'box', 'hay', 'rock'])).toEqual([['sock', 'rock']]);
  });
});
