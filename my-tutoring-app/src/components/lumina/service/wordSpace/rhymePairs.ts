/**
 * Which of a few words rhyme, by sound. For checking words a model wrote (a poem's line endings), where the words are
 * not drawn from the word library: `rhymeSpaces.ts` builds items from the library and also asks for a shared spelling.
 */
import { lexWord, rimeOf, type LexWord } from './lexicon';

/** Words said two ways: which one is meant cannot be read from the word. */
const TWO_SOUNDS = new Set(['wind', 'read', 'lead', 'tear', 'bass', 'close', 'row', 'sow', 'bow', 'dove', 'live']);

const spelledEnding = (w: string): string => /[aeiouy].*$/.exec(w.replace(/^(?:qu|y)/, ''))?.[0] ?? w;

/** log and frog, dog and hog: the dictionary writes the vowel two ways (AO, AA) but a child hears a rhyme. Not before R (car, door). */
const merged = (x: LexWord): LexWord =>
  ({ ...x, phones: x.phones.map((p, i) => (p === 'AO' && x.phones[i + 1] !== 'R' ? 'AA' : p)) });

/** The library has no stress marks, so a longer word is compared by its end: balloon rhymes with moon. */
const sameEnd = (a: LexWord, b: LexWord): boolean => {
  const [x, y] = [merged(a), merged(b)];
  const [long, short] = x.phones.length >= y.phones.length ? [x, y] : [y, x];
  return rimeOf(long) === rimeOf(short) || (short.syllables === 1 && ` ${long.phones.join(' ')}`.endsWith(` ${rimeOf(short)}`));
};

/** Whether two different words rhyme. */
export function rhymes(a: string, b: string): boolean {
  if (a === b || TWO_SOUNDS.has(a) || TWO_SOUNDS.has(b)) return false;
  const [x, y] = [lexWord(a), lexWord(b)];
  // A word the library does not have is compared by spelling alone.
  return x && y ? sameEnd(x, y) : spelledEnding(a) === spelledEnding(b);
}

/** Every pair of the words that rhymes. */
export const rhymingPairs = (words: readonly string[]): [string, string][] =>
  words.flatMap((a, i) => words.slice(i + 1).filter((b) => rhymes(a, b)).map((b): [string, string] => [a, b]));
