/**
 * Picture Vocabulary items on the things a lesson's topic is about, from the picture library (backend `docs/PICTURE_LIBRARY.md`).
 * They may be two words long and may have no emoji ("dump truck"), which the noun pool and the word space cannot hold, so the
 * item carries its picture. The library makes what it lacks while the lesson is being written.
 */
import type { PictureVocabChallenge, PictureVocabOption } from '../../primitives/visual-primitives/literacy/PictureVocabulary';
import type { StoredPicture } from '../../utils/pictures';
import { clueLeak } from '../../primitives/visual-primitives/literacy/pictureVocabularyDomain';
import { backend, requestMemo } from '../generation/generationRequest';

export interface LibraryWord {
  word: string;
  alsoCalled: string[];
  category: string;
  clue: string;
  /** Stands in only when the picture cannot load; it may show something close rather than the thing. */
  emoji: string;
  picture: StoredPicture;
}

/** `words`: what the topic is about. `others`: more of the library, for wrong cards. */
export interface LessonPictures { words: LibraryWord[]; others: LibraryWord[] }
const NONE: LessonPictures = { words: [], others: [] };

/** One session's worth, leaving room for a word from the usual pool. */
const MAX_WORDS = 4;
/** Making one takes about 45 seconds. What is late is kept for the next lesson. */
const WAIT_S = 60;

/** The things this topic is about, or none: the topic is a skill, or the backend is away. The lesson then uses its usual words. */
export function lessonPictureWords(topic: string): Promise<LessonPictures> {
  return requestMemo(`pictures:${topic}`, async () => {
    try {
      const found = await backend('/api/pictures/for-lesson', { topic: topic.slice(0, 400), count: MAX_WORDS, wait_seconds: WAIT_S }, (WAIT_S + 15) * 1000);
      return (found as LessonPictures | null) ?? NONE;
    } catch (err) {
      console.warn('[PictureVocabulary] no library pictures for this lesson:', err);
      return NONE;
    }
  });
}

const shuffled = <T,>(list: readonly T[]): T[] => list.map(x => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const cardOf = (w: LibraryWord): PictureVocabOption => ({ word: w.word, emoji: w.emoji, category: w.category, picture: w.picture });

/**
 * One item per word. On receptive_match the wrong cards are the topic's other things: `sameKind` of them, and the rest from
 * `others`. Every card has a stored picture, because one without would turn them all to emoji. An item without three distinct
 * wrong cards is left out.
 */
export function libraryChallenges(
  mode: 'receptive_match' | 'naming',
  words: readonly LibraryWord[],
  others: readonly LibraryWord[] = [],
  tier: 'easy' | 'medium' | 'hard' = 'medium',
): PictureVocabChallenge[] {
  const namesOf = (w: LibraryWord) => [w.word, ...w.alsoCalled];
  const names = new Set(words.flatMap(namesOf));
  return shuffled(words).flatMap((w): PictureVocabChallenge[] => {
    const clue = namesOf(w).some(n => clueLeak(w.clue, n)) ? {} : { clue: w.clue };
    const item = { id: 'pv-pending', type: mode, word: w.word, emoji: w.emoji, category: w.category, ...clue };
    if (mode === 'naming') return [{ ...item, picture: w.picture, alsoCalled: w.alsoCalled }];
    const near = shuffled(words.filter(x => x !== w)).map(cardOf).slice(0, { easy: 0, medium: 1, hard: 3 }[tier]);
    const far = shuffled(others.filter(o => !namesOf(o).some(n => names.has(n)) && o.category !== w.category)).map(cardOf);
    const cards = [cardOf(w)];
    for (const card of [...near, ...far]) if (cards.length < 4 && cards.every(c => c.word !== card.word && c.emoji !== card.emoji)) cards.push(card);
    return cards.length === 4 ? [{ ...item, options: shuffled(cards) }] : [];
  });
}
