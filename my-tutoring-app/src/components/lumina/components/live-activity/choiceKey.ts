/**
 * The spoken key of a question answered by picking one of a few choices (foundation-explorer, media-player): a learner may
 * say the choice instead of tapping it when every choice is a word or a short phrase. Pure.
 */
import { askLeaks, containsPhrase, type SpokenKey } from './spokenKey';
import type { KnownMiss } from './runtime/spokenMissContract';

/** A choice the learner can say: a word or a short phrase. */
const SAYABLE = /^[A-Za-z0-9À-ÿ][A-Za-z0-9À-ÿ '.,:%()+=/-]*$/;
export const sayableChoice = (o: string) => SAYABLE.test(o.trim()) && o.trim().length <= 30 && o.trim().split(/\s+/).length <= 4;

/** The spoken key, or null when a choice cannot be said (then it is answered only by a tap). */
export function choiceKey(prompt: string, options: readonly string[], correctIndex: number): SpokenKey | null {
  if (!options.every(sayableChoice)) return null;
  const answer = options[correctIndex].trim();
  const menu = options.map(o => o.trim());
  if (menu.every(o => containsPhrase(prompt, o))) return { answer, alsoAccept: [], menu };
  const key: SpokenKey = { answer, alsoAccept: [], signatureError: 'Naming two choices, or hedging between them, is not an answer.' };
  return askLeaks(prompt, key).length ? null : key;
}

/** The known wrong answer of a sayable choice question: another of the choices. */
export function choiceSpokenMisses(prompt: string, options: readonly string[], correctIndex: number): KnownMiss[] {
  if (!choiceKey(prompt, options, correctIndex)) return [];
  const others = options.filter((_, i) => i !== correctIndex).map(o => o.trim());
  return others.length ? [{ id: 'wrong_choice', pattern: `The learner's answer is another of the choices: ${others.join(', ')}.`, examples: others.slice(0, 3) }] : [];
}
