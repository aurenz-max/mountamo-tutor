/**
 * One row for every problem of a play game: what it asked, what it is about, and what the child did first. Stored on the
 * attempt as `part_tries`, and read by anything that answers questions about a child. Pure.
 *
 * It holds what happened, not what it means. Many games check themselves and only ever finish right, so a right row also
 * says how that is known: `told` (this game shows a wrong pick, and there was none before the right one), or `moves` beside
 * `needed` (as many taps and drags as the right play takes). `service/tries/savedTries.ts` reads the three together.
 */
import type { TeachingAttempt } from '../../../../components/live-activity/runtime/TeachingSession';
import { aboutProblem, choicesIn } from '../../../../service/tries/about';
import type { PlayStep } from '../../../../service/agent-kit/canvas/stage';
import { movesNeeded, tellsWrongPicks } from './canvasHands';
import { firstAttempt, letterTries, secondsTo, wasHelped, type LetterHands, type LetterTry } from './letterTries';

export interface ProblemTry extends Partial<Pick<LetterTry, 'ask' | 'letter' | 'word' | 'picked'>> {
  challengeId: string;
  /** Ids from `service/tries/about.ts`: `number:give:4`, `game:fuel-the-rocket`. */
  about: string[];
  /** The ask, as the child heard it. */
  asked: string;
  by: 'said' | 'picked';
  right: boolean;
  /** The first wrong pick in words, when it was not a letter or a word. */
  gave?: string;
  helped?: true;
  /** From the problem appearing to the first answer. */
  seconds?: number;
  /** Choices on screen, when one of them was the answer. */
  outOf?: number;
  /** A wrong pick would have been seen. */
  told?: true;
  moves?: number;
  needed?: number;
}

interface Problem { id: string; ask: string; params?: Record<string, unknown>; proof: readonly PlayStep[]; miss: readonly PlayStep[] }

export function problemTries(canvasId: string | undefined, challenges: readonly Problem[], hands: ReadonlyMap<string, LetterHands>,
  attempts: readonly TeachingAttempt[]): ProblemTry[] {
  if (!canvasId) return [];
  const letters = new Map(letterTries(challenges, hands, attempts).map(t => [t.challengeId, t]));
  return challenges.flatMap((c): ProblemTry[] => {
    const h = hands.get(c.id), first = firstAttempt(attempts, c.id), seconds = secondsTo(h), needed = movesNeeded(c.proof);
    const told = tellsWrongPicks(c), outOf = told ? choicesIn(c.params) : undefined;
    const facts = { about: aboutProblem(canvasId, c.params), asked: c.ask, ...(outOf ? { outOf } : {}), ...(told ? { told: true as const } : {}),
      ...(needed && h?.moves ? { moves: h.moves, needed } : {}) };
    const letter = letters.get(c.id);
    if (letter) return [{ ...letter, ...facts }];
    const base = { challengeId: c.id, ...facts, ...(seconds !== undefined ? { seconds } : {}) };
    const helped = wasHelped(first) ? { helped: true as const } : {};
    if (first?.source === 'speech' && !h?.miss) return [{ ...base, by: 'said', right: first.correct, ...helped }];
    if (h?.miss) {
      return [{ ...base, by: 'picked', right: false, gave: h.miss.what, ...(h.miss.helped || first?.source === 'speech' ? { helped: true as const } : {}) }];
    }
    return first ? [{ ...base, by: 'picked', right: first.correct, ...helped }] : [];
  });
}

/** The rows about one letter or word, as the letter tallies read them. */
export const lettersOf = (tries: readonly ProblemTry[]): LetterTry[] =>
  tries.filter((t): t is ProblemTry & LetterTry => !!t.ask && !!(t.letter ?? t.word));
