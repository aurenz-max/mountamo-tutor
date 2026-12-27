import { describe, it, expect } from 'vitest';
import { recallChoices, maskTerm } from './flashcardRecall';
import type { FlashcardItem } from '../types';

const card = (id: string, term: string, definition: string, category = 'A'): FlashcardItem => ({ id, term, definition, category });
const deck = [
  card('1', 'Cow', 'A cow says moo.'),
  card('2', 'Pig', 'A pig says oink.'),
  card('3', 'Hen', 'A hen lays eggs.'),
  card('4', 'Tractor', 'A machine that pulls a plough.', 'B'),
  card('5', 'Barn', 'A building for animals.', 'B'),
];

describe('recallChoices', () => {
  it('holds the card and two others, same category first, stable across calls', () => {
    const a = recallChoices(deck, deck[0]);
    expect(a).toHaveLength(3);
    expect(a.map(c => c.id)).toContain('1');
    expect(a.every(c => c.category === 'A')).toBe(true);
    expect(recallChoices(deck, deck[0]).map(c => c.id)).toEqual(a.map(c => c.id));
  });

  it('does not always put the answer in the same place', () => {
    const places = deck.map(c => recallChoices(deck, c).findIndex(x => x.id === c.id));
    expect(new Set(places).size).toBeGreaterThan(1);
  });

  it('leaves out a card whose meaning repeats the answer', () => {
    const d = [...deck, card('6', 'Moo-cow', 'A cow says moo.')];
    expect(recallChoices(d, d[0]).map(c => c.id)).not.toContain('6');
  });
});

describe('maskTerm', () => {
  it('takes the word out of its own meaning', () => {
    expect(maskTerm('A cow says moo.', 'Cow')).toBe('It says moo.');
    expect(maskTerm('Cows eat grass. The cow sleeps in a barn.', 'cow')).toBe('It eat grass. It sleeps in a barn.');
    expect(maskTerm('It digs holes with its bucket.', 'Excavator')).toBe('It digs holes with its bucket.');
  });
});
