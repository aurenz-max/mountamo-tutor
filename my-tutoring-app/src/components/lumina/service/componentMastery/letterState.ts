/**
 * The "My activity" page's rule for one component (a letter sound, a letter name): the one place it is written. The page
 * colours a cell by it (`ComponentMasteryGrid`), and the learner profile prints only letters this rule calls secure
 * (`service/learner/profile.ts`), so the page and a lesson never disagree about a child. Pure and client-safe.
 */

/** Below this many observations a cell says "seen", not how well. */
export const MIN_OBSERVATIONS = 3;
/** Secure ("9 in 10 or better") and growing ("7 in 10 or better"). */
export const SECURE_SHARE = 0.9;
export const GROWING_SHARE = 0.7;

export type CellState = 'none' | 'seen' | 'secure' | 'growing' | 'shaky';

export function cellState(tally: { attempts: number; correct: number } | undefined): CellState {
  if (!tally || tally.attempts <= 0) return 'none';
  if (tally.attempts < MIN_OBSERVATIONS) return 'seen';
  const rate = tally.correct / tally.attempts;
  return rate >= SECURE_SHARE ? 'secure' : rate >= GROWING_SHARE ? 'growing' : 'shaky';
}
