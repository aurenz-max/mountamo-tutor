import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { clueLeak, itemsFromChallenges, pictureVocabKey, pictureVocabSpokenMisses } from '../../primitives/visual-primitives/literacy/pictureVocabularyDomain';
import { libraryChallenges, type LibraryWord } from './pictureLibraryWords';

interface Kept { id: string; words: string[]; forms: LibraryWord['picture']; lesson?: { category: string; clue: string; stand_in: string } }
const kept = (JSON.parse(readFileSync(resolve(process.cwd(), '../backend/assets/pictures/index.json'), 'utf8')) as { pictures: Kept[] }).pictures;
const all: LibraryWord[] = kept.flatMap(p => (p.lesson ? [{ word: p.words[0], alsoCalled: p.words.slice(1), category: p.lesson.category,
  clue: p.lesson.clue, emoji: p.lesson.stand_in, picture: { ...p.forms, id: p.id } }] : []));
const machines = ['excavator', 'dump-truck', 'trash-truck', 'freight-train'].map(id => all.find(w => w.picture.id === id)!);
const others = all.filter(w => w.category !== 'vehicle');

describe('picture library words in Picture Vocabulary', () => {
  it('keeps every shipped clue free of the names a child could say', () => {
    for (const w of all) for (const name of [w.word, ...w.alsoCalled]) expect(clueLeak(w.clue, name), `${name}: ${w.clue}`).toBe(false);
  });

  it('drops a clue that says a name', () => {
    expect(libraryChallenges('naming', [{ ...machines[0], clue: `the ${machines[0].word} digs a hole` }])[0].clue).toBeUndefined();
  });

  it.each([['easy', 0], ['medium', 1], ['hard', 3]] as const)('puts %s wrong pictures of the topic beside the word', (tier, same) => {
    const items = itemsFromChallenges(libraryChallenges('receptive_match', machines, others, tier));
    expect(items).toHaveLength(4);
    for (const item of items) {
      const cards = item.options!;
      expect(new Set(cards.map(c => c.emoji)).size).toBe(4);
      expect(cards.filter(c => c.word === item.word)).toHaveLength(1);
      expect(cards.every(c => c.picture)).toBe(true); // one card without a picture would turn them all to emoji
      expect(cards.filter(c => c.word !== item.word && c.category === item.category)).toHaveLength(same);
    }
  });

  it('leaves out an item that cannot have three wrong cards', () => {
    expect(libraryChallenges('receptive_match', machines.slice(0, 2), [], 'hard')).toEqual([]);
  });

  it('accepts the other names, and asks for more than the group word', () => {
    const items = itemsFromChallenges(libraryChallenges('naming', machines));
    const key = (word: string) => pictureVocabKey(items.find(i => i.word === word)!)!;
    expect(items.every(i => i.picture)).toBe(true);
    expect(key('trash truck').alsoAccept).toEqual(['garbage truck']);
    expect(key('dump truck').signatureError).toContain('which kind of truck');
    expect(key('freight train').alsoAccept).toContain('train');
    expect(key('freight train').signatureError).not.toContain('which kind');
    expect(pictureVocabSpokenMisses(items.find(i => i.word === 'dump truck')!)[0].examples).toContain('truck');
  });
});
