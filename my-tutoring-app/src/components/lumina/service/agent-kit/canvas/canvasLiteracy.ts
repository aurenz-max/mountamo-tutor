/**
 * The three spoken answers of early reading, written once for every canvas (2026-12-22): the SOUND a letter makes (or
 * the first sound of a word the child hears), the NAME of a letter, and a printed word READ aloud. A canvas passes
 * `lumina.answer({ sound: 'm' })`, `{ sound: 'm', of: 'moon' }` (its first sound; `at: 'last'` or `'middle'` for another), `{ name: 'm' }` or `{ read: 'cat' }`; code writes the
 * tutor's key and the wrong answers children give, the same ones the native spoken families use, and the learner's
 * clip is heard blind by the decisions model (`spoken_hear`) among every letter or every word one sound away.
 *
 * Pure and client-safe, like `canvasSpoken.ts`, which is its only reader.
 */
import type { SpokenKey } from '../../../components/live-activity/spokenKey';
import type { KnownMiss } from '../../../components/live-activity/runtime/spokenMissContract';
import { LETTER_SOUND_MENU } from '../../../primitives/visual-primitives/direct-instruction/diLetterSoundsMenu';
import { childSound, LETTER_NAME, wordReadingMisses } from '../../../primitives/visual-primitives/literacy/spokenReadingMisses';
import { letterMisses } from '../../typesafe/blindWordCandidates';

export type SoundAt = 'first' | 'middle' | 'last';
export type CanvasLiteracy =
  | { type: 'sound'; letter: string; /** The word the child hears: the answer is one of its sounds, and no letter is named. */ of?: string; /** Which sound of that word. Absent: the first. */ at?: SoundAt }
  | { type: 'name'; letter: string }
  | { type: 'read'; word: string };

const letterOf = (v: unknown) => (typeof v === 'string' && /^[a-z]$/i.test(v.trim()) ? v.trim().toLowerCase() : null);
const wordOf = (v: unknown) => (typeof v === 'string' && /^[a-z]{1,12}$/i.test(v.trim()) ? v.trim().toLowerCase() : null);

/** What a page reported, or what a stored problem holds, or null. */
export function readLiteracy(v: unknown): CanvasLiteracy | null {
  const o = v as Record<string, unknown> | null;
  if (!o || typeof o !== 'object') return null;
  const letter = letterOf(o.type ? o.letter : o.sound ?? o.name);
  const type = o.type ?? ('sound' in o ? 'sound' : 'name' in o ? 'name' : 'read' in o ? 'read' : null);
  if (type === 'sound' && letter) { const of = wordOf(o.of), at = o.at === 'last' || o.at === 'middle' ? o.at : undefined; return { type, letter, ...(of ? { of, ...(at ? { at } : {}) } : {}) }; }
  if (type === 'name' && letter) return { type, letter };
  const word = wordOf(o.type ? o.word : o.read);
  return type === 'read' && word ? { type, word } : null;
}

/** The sound as the tutor says it: "mmm", or "/t/" for a sound that cannot be held. */
export const spokenSound = (letter: string): string => LETTER_SOUND_MENU[letter]?.spoken ?? (letter === 'x' ? '/ks/' : letter === 'q' ? '/kw/' : `/${letter}/`);
/** Letters whose written sound a voice can read two ways. */
const AS_IN: Record<string, string> = { j: ', the sound at the start of "jam"', w: ', the sound at the start of "web"', y: ', the sound at the start of "yes"', x: ', the sound at the end of "fox"', q: ', the sound at the start of "queen"', g: ', the sound at the start of "goat"' };
/** Which short vowel is meant: "eee" and "ooo" on paper can be read as the long one. */
const shortVowel = (letter: string) => ('aeiou'.includes(letter) ? `, the short sound at the start of "${LETTER_SOUND_MENU[letter].keyword}"` : null);
const HELD = new Set(['s', 'n', 'm', 'f', 'l', 'r', 'v', 'z']);
const NASAL = new Set(['m', 'n']);

export const literacyAnswer = (l: CanvasLiteracy): string =>
  (l.type === 'sound' ? spokenSound(l.letter) : l.type === 'name' ? l.letter.toUpperCase() : l.word);

export function literacyKey(l: CanvasLiteracy): SpokenKey {
  if (l.type === 'read') return { answer: l.word, alsoAccept: [],
    acceptRule: 'The word must be said as one word; sounding it out first and then saying it counts.',
    signatureError: 'Its letters or sounds said one at a time, with no whole word after, is a step toward the answer and is not it.' };
  const name = LETTER_NAME[l.letter], sound = spokenSound(l.letter);
  if (l.type === 'name') return { answer: l.letter.toUpperCase(), alsoAccept: [name], letterName: l.letter,
    acceptRule: 'A small child\'s way of saying the letter\'s name counts.',
    signatureError: `Its SOUND, "${childSound(l.letter)}", is true but is not its name: credit only the name.` };
  const vowel = shortVowel(l.letter);
  const accept = vowel ? `It is the SHORT vowel${vowel}: judge the sound, whatever its spelling here.`
    : HELD.has(l.letter)
    ? `Judge whether the learner has the right sound, not how long they hold it: a short sound counts exactly like a long "${sound}". Never ask for a longer one. A small "uh" after it counts.`
      + (NASAL.has(l.letter) ? ' A hum that sounds like "mhm", "hmm" or "mm" is this sound said briefly, not a yes or a filler: credit it.' : '')
    : 'A small "uh" after the sound counts.';
  return { answer: sound, alsoAccept: [], letterSound: l.letter, acceptRule: accept,
    signatureError: `The letter's NAME, "${name}"${vowel ? ' (its long sound)' : ''}, is not the answer${l.of ? `, and neither is the whole word "${l.of}" said back` : ''}.` };
}

/** The wrong answers children give, most specific first, with the ids the native spoken families use. */
export function literacyMisses(l: CanvasLiteracy): KnownMiss[] {
  if (l.type === 'read') return wordReadingMisses(l.word, /^[^aeiou][aeiou][^aeiouwyr]$/.test(l.word) ? { sounds: l.word.split('') } : {});
  if (l.type === 'name') return letterMisses(l.letter, 'name');
  return [...otherSoundOfWord(l), ...letterMisses(l.letter, 'sound')];
}

/** The word's other end said back: its last sound when the first is asked, its first when the last or middle is. */
function otherSoundOfWord({ of, at = 'first', letter }: Extract<CanvasLiteracy, { type: 'sound' }>): KnownMiss[] {
  const other = at === 'first' ? of?.at(-1) : of?.[0];
  // A letter that ends a word can be silent or half a sound ("cake", "fish"); a held consonant is safe to name.
  if (!of || !other || other === letter || (at === 'first' && !HELD.has(other)) || !LETTER_SOUND_MENU[other]) return [];
  const id = at === 'first' ? 'last_sound' : 'first_sound';
  return [{ id, examples: [childSound(other)],
    pattern: `The word is "${of}". The learner says its ${id === 'last_sound' ? 'LAST' : 'FIRST'} sound, "${childSound(other)}", instead of the ${at}.` }];
}

/**
 * A letter's sound or name, or a short word said slowly, that a canvas asks to hear (`lumina.say({ sound: 't' })`,
 * `{ name: 't' }`, `{ slow: 'sun' }`), as the words of the request to the tutor, or null. Only a single letter or one
 * word is read from the page, so a post can carry no other words.
 */
export function heardLetter(v: unknown): string | null {
  const slow = v && typeof v === 'object' ? wordOf((v as { slow?: unknown }).slow) : null;
  if (slow) return `Say the word "${slow}" once, very slowly: stretch it so that each of its sounds is heard, joined and in order, with the vowel exactly as it sounds in "${slow}". Do not spell it or say it again fast.`;
  const l = readLiteracy(v);
  if (l?.type === 'name') return `Say only the name of the letter ${l.letter.toUpperCase()}, once, and not its sound.`;
  if (l?.type !== 'sound') return null;
  const where = shortVowel(l.letter) ?? AS_IN[l.letter] ?? '';
  return `Say only the sound "${spokenSound(l.letter)}"${where}, once, and not a letter name or a word.`;
}

/** The harness's answers. */
export function literacySay(l: CanvasLiteracy): { correct: string; plainWrong: string } {
  if (l.type === 'read') return { correct: l.word, plainWrong: l.word === 'banana' ? 'tiger' : 'banana' };
  if (l.type === 'name') return { correct: LETTER_NAME[l.letter], plainWrong: LETTER_NAME[l.letter === 'z' ? 'b' : 'z'] };
  return { correct: spokenSound(l.letter), plainWrong: l.letter === 's' ? 'mmm' : 'sss' };
}
