/**
 * Which published subskill a part belongs to, written down once instead of guessed from a game's wording (USER
 * 2026-12-25). A part is a label from `about.ts`: `letter:name:K` belongs to the kindergarten subskill "Letter Group 2".
 *
 * Play is early evidence for the subskill. It is shown beside it, and never moves its score, gate or mastery: a play
 * game is sent as `ownSkill`, and the backend credits no subskill for one.
 *
 * Only letter names are linked so far. A label with no link belongs to nothing yet, which is an honest answer.
 */
import type { PartTriesAttempt } from '@/lib/studentAnalyticsAPI';
import { NEW_LETTERS } from '../literacy/letterGroups';
import { PLAY_CANVASES } from '../manifest/preschool-play/playCanvases';
import { answerLetters, type Answer } from '../progressAnswer/answer';
import { readTries } from '../progressAnswer/tries';

/** Language Arts, kindergarten, The Alphabet, Letter Recognition: one subskill for each group of new letters. */
const LETTER_RECOGNITION = 'LANGUAGE_ARTS-U1759978911500-uis7sy0k2-1759981508842-oqxxd334r';
const LETTER_NAMES: Readonly<Record<string, readonly string[]>> = {
  [`${LETTER_RECOGNITION}-1760799101964-1722qk9rw`]: NEW_LETTERS[1],
  [`${LETTER_RECOGNITION}-1759981601103-mom86mx2s`]: NEW_LETTERS[2],
  [`${LETTER_RECOGNITION}-1759981636116-uef9lnfjv`]: NEW_LETTERS[3],
  // The curriculum teaches the sound of q as "qu"; its name is the letter's own.
  [`${LETTER_RECOGNITION}-1759981695758-qaft5lhrx`]: NEW_LETTERS[4].map(l => l[0]),
};

/** The published subskills a label belongs to. */
export function subskillsOf(label: string): string[] {
  const letter = /^letter:name:([a-z])$/i.exec(label)?.[1].toLowerCase();
  return letter ? Object.keys(LETTER_NAMES).filter(id => LETTER_NAMES[id].includes(letter)) : [];
}

/** The letters whose names a subskill introduces; undefined when nothing is linked to it. */
export const lettersOf = (subskillId: string): readonly string[] | undefined => LETTER_NAMES[subskillId];

export const isPlayGame = (a: Pick<PartTriesAttempt, 'primitive_type' | 'game_id'>): boolean =>
  a.primitive_type === 'agent-canvas' && !!a.game_id && !!PLAY_CANVASES[a.game_id];

/** What play shows about a subskill, by the same rules as "How is she doing with...?". Null when play has not asked. */
export function playEvidence(subskillId: string, attempts: readonly PartTriesAttempt[]): Answer | null {
  const letters = lettersOf(subskillId);
  if (!letters) return null;
  const answer = answerLetters(letters, ['capital', 'small'], readTries(attempts.filter(isPlayGame)));
  return answer.tries.length ? answer : null;
}
