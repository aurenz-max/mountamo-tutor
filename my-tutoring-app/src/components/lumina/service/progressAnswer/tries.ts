/**
 * A child's saved tries, one row for each letter or word asked, from the attempts that carry them
 * (`analyticsApi.getPartTries`). Pure.
 *
 * A game that keeps each first answer gives its tries as they were. An older reading activity kept only counts per
 * letter sound, so each count becomes that many rows, with no more said about them than the count knows.
 */
import type { PartTriesAttempt } from '@/lib/studentAnalyticsAPI';

/** What was asked of the letter. A capital and its small letter are two names to know. */
export type Skill = 'capital' | 'small' | 'sound' | 'word';

export interface Try {
  /** The child's local date, YYYY-MM-DD. */
  on: string;
  at: string;
  game: string;
  skill: Skill;
  /** The letters it says something about, in small letters. A wrong word is about the letters that differ. */
  letters: string[];
  /** The word, when one was read or built. */
  word?: string;
  how: 'said' | 'picked' | 'built' | 'read';
  right: boolean;
  picked?: string;
  helped?: true;
}

const localDay = (iso: string): string => {
  const d = new Date(/Z|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const uniq = (s: string) => Array.from(new Set(s.split('')));

/** The letters of a word that the wrong word has something else in place of; all of them when the two do not line up. */
export function wrongLetters(word: string, picked?: string): string[] {
  if (!picked || picked.length !== word.length) return uniq(word);
  const differ = word.split('').filter((l, i) => picked[i] !== l);
  return differ.length ? Array.from(new Set(differ)) : uniq(word);
}

/** Words whose letters each make their own short sound (cat, at, six). "the" and "is" are known by sight, and say nothing about t or s. */
const SOUNDED_OUT = /^[bcdfghjklmnpqrstvwxyz]?[aeiou][bcdfgklmnpqtxz]$|^[bcdfghjklmnpqrtvwyz][aeiou]s$/;
/** The right shape, but a letter in each says something else: the s in "his", the o in "son". */
const NOT_AS_SPELLED = new Set(['of', 'his', 'has', 'was', 'son', 'won', 'ton', 'put']);
export const isSoundedOut = (word: string): boolean => SOUNDED_OUT.test(word) && !NOT_AS_SPELLED.has(word);

/** Activities that show a letter alone and take its sound; every other reading activity reads words. */
const LETTER_ALONE = new Set(['di-letter-sounds', 'letter-sound-link']);
const ACTIVITY: Record<string, string> = {
  'di-letter-sounds': 'Letter sounds lesson', 'letter-sound-link': 'Letter and sound match', 'di-word-reading': 'Word reading lesson',
  'di-sentence-reading': 'Sentence reading lesson', 'phonics-blender': 'Phonics Blender', 'word-workout': 'Word Workout',
  'decodable-reader': 'Story reading', 'read-aloud-studio': 'Reading out loud', 'cvc-speller': 'Word speller',
};
const plainName = (type?: string | null) => ACTIVITY[type ?? ''] ?? (type ? type.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()) : 'A reading activity');

export function readTries(attempts: readonly PartTriesAttempt[]): Try[] {
  return attempts.flatMap((a): Try[] => {
    const base = { on: localDay(a.at), at: a.at, game: a.game || plainName(a.primitive_type) };
    if (a.tries.length) {
      return a.tries.flatMap((t): Try[] => {
        const rest = { right: t.right, ...(t.picked ? { picked: t.picked } : {}), ...(t.helped ? { helped: true as const } : {}) };
        if (t.word && (t.ask === 'read' || t.ask === 'spell')) {
          const word = t.word.toLowerCase();
          const how = t.ask === 'spell' ? 'built' as const : t.by === 'said' ? 'read' as const : 'picked' as const;
          return [{ ...base, ...rest, skill: 'word', word, how, letters: !isSoundedOut(word) ? [] : t.right ? uniq(word) : wrongLetters(word, t.picked) }];
        }
        if (!t.letter || (t.ask !== 'name' && t.ask !== 'sound')) return [];
        const skill: Skill = t.ask === 'sound' ? 'sound' : t.letter === t.letter.toUpperCase() ? 'capital' : 'small';
        return [{ ...base, ...rest, skill, letters: [t.letter.toLowerCase()], how: t.by === 'said' ? 'said' : 'picked' }];
      });
    }
    return a.evidence.filter(e => e.kind === 'letter_sound').flatMap((e): Try[] => {
      const letter = e.id.split('/')[0];
      if (!/^[a-z]$/.test(letter)) return [];
      const alone = LETTER_ALONE.has(a.primitive_type ?? '');
      return Array.from({ length: Math.min(e.attempts, 20) }, (_, i) => ({ ...base, skill: alone ? 'sound' as const : 'word' as const, letters: [letter], how: alone ? 'said' as const : 'read' as const, right: i < e.correct }));
    });
  });
}
