/**
 * Which published subskill a part belongs to, written down once instead of guessed from a game's wording (USER
 * 2026-12-25). A part is a label from `about.ts`: `letter:name:K` belongs to the kindergarten subskill "Letter Group 2".
 *
 * Play is early evidence for the subskill. It is shown beside it, and never moves its score, gate or mastery: a play
 * game is sent as `ownSkill`, and the backend credits no subskill for one.
 *
 * Letter names and letter sounds are linked so far. A label with no link belongs to nothing yet, which is an honest answer.
 */
import type { PartTriesAttempt } from '@/lib/studentAnalyticsAPI';
import { NEW_LETTERS } from '../literacy/letterGroups';
import { PLAY_CANVASES } from '../manifest/preschool-play/playCanvases';
import { answerLetters, type Answer } from '../progressAnswer/answer';
import { readTries, type Skill } from '../progressAnswer/tries';

/** A subskill's new letters, and what it asks of them. */
interface Link { letters: readonly string[]; asks: 'name' | 'sound'; skills: readonly Skill[] }
// The curriculum teaches the sound of q as "qu". A label holds the one letter, for its name and its sound.
const oneLetter = (group: number): string[] => NEW_LETTERS[group].map(l => l[0]);
const names = (group: number): Link => ({ letters: oneLetter(group), asks: 'name', skills: ['capital', 'small'] });
const sounds = (group: number): Link => ({ letters: oneLetter(group), asks: 'sound', skills: ['sound'] });

/** Language Arts, kindergarten, The Alphabet: one subskill for each group of new letters. */
const LETTER_RECOGNITION = 'LANGUAGE_ARTS-U1759978911500-uis7sy0k2-1759981508842-oqxxd334r';
const LETTER_SOUNDS = 'LANGUAGE_ARTS-U1759978911500-uis7sy0k2-1760799187620-rng2mqi5w';
const LINKS: Readonly<Record<string, Link>> = {
  [`${LETTER_RECOGNITION}-1760799101964-1722qk9rw`]: names(1),
  [`${LETTER_RECOGNITION}-1759981601103-mom86mx2s`]: names(2),
  [`${LETTER_RECOGNITION}-1759981636116-uef9lnfjv`]: names(3),
  [`${LETTER_RECOGNITION}-1759981695758-qaft5lhrx`]: names(4),
  [`${LETTER_SOUNDS}-1760799526213-qiw0u6nh9`]: sounds(1),
  [`${LETTER_SOUNDS}-1760800254700-4p435buil`]: sounds(2),
  [`${LETTER_SOUNDS}-1760800328901-57eoonn7e`]: sounds(3),
  [`${LETTER_SOUNDS}-1760800444663-9kwcg9gy1`]: sounds(4),
};

/** The published subskills a label belongs to. */
export function subskillsOf(label: string): string[] {
  const [, asks, letter] = /^letter:(name|sound):([a-z])$/i.exec(label) ?? [];
  return letter ? Object.keys(LINKS).filter(id => LINKS[id].asks === asks && LINKS[id].letters.includes(letter.toLowerCase())) : [];
}

/** Whether any part is linked to a subskill, so play can say something about it. */
export const isLinked = (subskillId: string): boolean => !!LINKS[subskillId];

export const isPlayGame = (a: Pick<PartTriesAttempt, 'primitive_type' | 'game_id'>): boolean =>
  a.primitive_type === 'agent-canvas' && !!a.game_id && !!PLAY_CANVASES[a.game_id];

/** What play shows about a subskill, by the same rules as "How is she doing with...?". Null when play has not asked. */
export function playEvidence(subskillId: string, attempts: readonly PartTriesAttempt[]): Answer | null {
  const link = LINKS[subskillId];
  if (!link) return null;
  const answer = answerLetters(link.letters, link.skills, readTries(attempts.filter(isPlayGame)));
  return answer.tries.length ? answer : null;
}
