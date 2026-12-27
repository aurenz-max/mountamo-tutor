/**
 * Which published subskill a play problem belongs to, written down once instead of guessed from a game's wording (USER
 * 2026-12-25; every play game in one pass, USER 2026-12-26). Two tables:
 *   - by what the problem asks: a label from `about.ts` such as `letter:name:K` or `number:give:4` (here);
 *   - by the whole game, where the match is the game's own and not one number or letter's (`gameLinks.ts`), which wins.
 *
 * Play is early evidence for the subskill. It is shown beside it, and never moves its score, gate or mastery: a play
 * game is sent as `ownSkill`, and the backend credits no subskill for one.
 *
 * A problem with no link belongs to nothing in kindergarten, which is an honest answer.
 */
import type { PartTriesAttempt } from '@/lib/studentAnalyticsAPI';
import { NEW_LETTERS } from '../literacy/letterGroups';
import { PLAY_CANVASES } from '../manifest/preschool-play/playCanvases';
import { isSoundedOut } from '../progressAnswer/tries';
import { GAME_LINKS } from './gameLinks';
import { BUILD_VOWEL, LA, LETTER_GROUP, READ_VOWEL } from './subskillIds';

// The curriculum teaches the sound of q as "qu". A label holds the one letter, for its name, its sound and its shape.
const groupOf = (letter: string): number => [1, 2, 3, 4].findIndex(g => NEW_LETTERS[g].some(l => l[0] === letter.toLowerCase()));

/** A short word with one short vowel, read or built sound by sound: its vowel. */
const shortVowel = (word: string): string | undefined => (word.length === 3 && !'aeiou'.includes(word[0]) && isSoundedOut(word) ? word[1] : undefined);

const upTo = (most: number, id: string) => (exact: string): string | undefined => { const n = Number(exact); return n >= 1 && n <= most ? id : undefined; };
/** By group of label, the subskill of its exact number, letter or word. */
const LABEL_LINKS: Readonly<Record<string, (exact: string) => string | undefined>> = {
  'letter:name': l => LETTER_GROUP.name[groupOf(l)],
  'letter:sound': l => LETTER_GROUP.sound[groupOf(l)],
  'letter:trace': l => LETTER_GROUP.trace[groupOf(l)],
  'letter:pair': () => 'LA001-03-A',
  'letter:starts': () => 'LA001-03-B',
  'word:read': w => READ_VOWEL[shortVowel(w) ?? ''],
  'word:build': w => BUILD_VOWEL[shortVowel(w) ?? ''],
  'sound:first': () => LA.firstSound,
  'sound:middle': () => LA.middleSound,
  'sound:last': () => LA.lastSound,
  'number:count': n => upTo(5, 'COUNT001-02-A')(n) ?? upTo(10, 'COUNT001-02-B')(n),
  'number:how-many': n => upTo(5, 'COUNT001-02-A')(n) ?? upTo(10, 'COUNT001-02-B')(n),
  'number:give': upTo(20, 'COUNT001-02-D'),
  'number:numeral': upTo(10, 'COUNT001-01-A'),
  'number:trace': upTo(10, 'COUNT001-01-B'),
  'number:order': upTo(20, 'COUNT001-01-D'),
  'number:add': upTo(5, 'OPS001-01-A'),
  'number:parts': upTo(5, 'OPS001-01-D'),
  'number:take': upTo(5, 'OPS001-02-A'),
};
const BARE = new Set(['sound:first', 'sound:middle', 'sound:last']);

/** The published subskill a label belongs to: `[]` when it has none. */
export function subskillsOf(label: string): string[] {
  if (label.startsWith('game:')) return GAME_LINKS[label.slice(5)] ? [GAME_LINKS[label.slice(5)]] : [];
  const [kind, group, exact] = label.split(':'), of = `${kind}:${group}`;
  const id = exact || BARE.has(of) ? LABEL_LINKS[of]?.(exact ?? '') : undefined;
  return id ? [id] : [];
}

/** The published subskills of one problem, from all its labels. A game linked as a whole belongs only there. */
export function subskillsFor(about: readonly string[]): string[] {
  const game = about.filter(l => l.startsWith('game:')).flatMap(subskillsOf);
  return game.length ? game : Array.from(new Set(about.flatMap(subskillsOf)));
}

export const LINKED = new Set<string>([
  ...Object.values(GAME_LINKS), ...Object.values(LETTER_GROUP).flat(), ...Object.values(READ_VOWEL), ...Object.values(BUILD_VOWEL),
  ...['letter:pair:a', 'letter:starts:a', 'sound:first', 'sound:middle', 'sound:last', 'number:count:5', 'number:count:10', 'number:give:5', 'number:numeral:5',
    'number:trace:5', 'number:order:5', 'number:add:5', 'number:parts:5', 'number:take:5'].flatMap(subskillsOf),
]);
/** Whether any play is linked to a subskill, so play can say something about it. */
export const isLinked = (subskillId: string): boolean => LINKED.has(subskillId);

export const isPlayGame = (a: Pick<PartTriesAttempt, 'primitive_type' | 'game_id'>): boolean =>
  a.primitive_type === 'agent-canvas' && !!a.game_id && !!PLAY_CANVASES[a.game_id];
