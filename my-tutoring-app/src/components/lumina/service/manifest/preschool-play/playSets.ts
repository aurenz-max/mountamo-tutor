/**
 * How a play day branches on how the child played (USER 2026-12-16, the number ladder pilot). Pure: the session
 * builder reads the child's results and asks this module for today's canvases and the run of each.
 *
 *   - A canvas with easy, normal and stretch runs (`pickSet`) is played on the run its own last result earned: a hard
 *     time moves it down a run, a clean one (every problem right first time) moves it up.
 *   - A canvas the child has not played yet starts on the normal run, or on the easy run when the child found the step
 *     below it hard. A first meeting never starts on stretch.
 *   - A hard time on a Number step in the last few days brings that step's review canvas back as the day's warm-up,
 *     on its easy run, so the child practises the step below before the day's new idea.
 */
import type { CanvasSet } from '../../core/agent-canvas/canvasLesson';
import type { PlayDay } from './playDays';
import { PLAY_CANVASES } from './playCanvases';
import { MOTOR_LADDER } from './playMotor';
import { CANVAS_NUMBER, NUMBER_LADDER } from './playSteps';

/** One canvas's last result, as the evaluation recorded it. Dates are the child's local YYYY-MM-DD. */
export interface PlayCanvasResult {
  on: string;
  /** The run that was played, when the canvas has runs. */
  set?: CanvasSet;
  /** Problems shown, problems solved, problems solved on the first try. */
  of: number;
  solved: number;
  firstTry: number;
}
export type PlayResults = Record<string, PlayCanvasResult>;

export type HowItWent = 'hard' | 'fine' | 'easy';

/** Every problem right first time is easy; half or fewer right first time, or one not finished, is hard. */
export function howItWent(r: PlayCanvasResult): HowItWent {
  if (!r.of) return 'fine';
  if (r.solved < r.of || r.firstTry * 2 <= r.of) return 'hard';
  return r.firstTry >= r.of ? 'easy' : 'fine';
}

const RUNS: readonly CanvasSet[] = ['easy', 'normal', 'stretch'];
const step = (set: CanvasSet, by: number): CanvasSet => RUNS[Math.max(0, Math.min(2, RUNS.indexOf(set) + by))];

/** The latest result among these canvases. */
const latest = (results: PlayResults, ids: readonly string[]): PlayCanvasResult | undefined =>
  ids.map(id => results[id]).filter((r): r is PlayCanvasResult => !!r).sort((a, b) => b.on.localeCompare(a.on))[0];

const onStep = (s: string) => Object.keys(CANVAS_NUMBER).filter(id => CANVAS_NUMBER[id] === s);

/** The run a canvas is played on today. */
export function setFor(canvasId: string, results: PlayResults): CanvasSet {
  const own = results[canvasId];
  if (own) {
    const went = howItWent(own);
    return step(own.set ?? 'normal', went === 'hard' ? -1 : went === 'easy' ? 1 : 0);
  }
  const s = CANVAS_NUMBER[canvasId];
  const below = s ? NUMBER_LADDER[s].after : undefined;
  const before = below ? latest(results, onStep(below)) : undefined;
  return before && howItWent(before) === 'hard' ? 'easy' : 'normal';
}

/** How many days a hard time stays fresh enough to bring a review back. */
export const REVIEW_WITHIN_DAYS = 3;

const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00`) - Date.parse(`${a}T12:00:00`)) / 86_400_000);

/**
 * The canvas to bring back today, when the child's latest Number result was hard and recent, its step has a review
 * canvas the child has met, and that canvas is not already in today's day.
 */
export function reviewFor(day: PlayDay, results: PlayResults, today: string): string | undefined {
  const numbers = Object.keys(results).filter(id => CANVAS_NUMBER[id]);
  const last = numbers.sort((a, b) => results[b].on.localeCompare(results[a].on))[0];
  if (!last || results[last].on >= today || daysBetween(results[last].on, today) > REVIEW_WITHIN_DAYS) return undefined;
  if (howItWent(results[last]) !== 'hard') return undefined;
  const review = NUMBER_LADDER[CANVAS_NUMBER[last]].review;
  if (!review || !PLAY_CANVASES[review] || !results[review] || day.canvases.includes(review)) return undefined;
  // A warm-up that brings in a new hand skill keeps its place: the hand-skill ladder counts on it.
  if (Object.values(MOTOR_LADDER).some(r => r.intro === day.canvases[0])) return undefined;
  return review;
}

export interface PlayPlan {
  /** Today's canvases: the day's own, or with its warm-up swapped for a review. */
  canvases: string[];
  /** The run of each canvas. */
  sets: Record<string, CanvasSet>;
  /** The canvas brought back for review, when there is one. */
  review?: string;
}

/** Today's canvases and runs for a play day, from the child's results. With no results it is the day as written. */
export function planPlayDay(day: PlayDay, results: PlayResults, today: string): PlayPlan {
  // Only a whole day, or its Numbers session, swaps its warm-up for a Number review.
  const review = day.canvases.length === 3 && (!day.track || day.track === 'numbers') ? reviewFor(day, results, today) : undefined;
  const canvases = review ? [review, ...day.canvases.slice(1)] : [...day.canvases];
  const sets = Object.fromEntries(canvases.map(id => [id, id === review ? 'easy' as const : setFor(id, results)]));
  return { canvases, sets, ...(review ? { review } : {}) };
}
