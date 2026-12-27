/**
 * The annotated example's act (PRINCIPLES.md principle 1: the child acts): a faded worked example. The last step
 * (the last two, one at a time, when the example has five or more steps) stays hidden until the child picks it from
 * three of the example's own steps. Code builds every choice from the steps the generator already wrote; nothing here
 * calls a model.
 */
import type { FlashcardItem } from '../../types';
import { recallChoices } from '../flashcardRecall';
import type { RichExampleStep } from './types';

/** How many choices a faded step offers: the true step and two others. */
const CHOICES = 3;

/**
 * The choices for step `k`, by step index: the step itself and two earlier steps of the same example (steps the child
 * has already seen, so no later step is shown before its turn), in an order that is stable for the step. Steps whose
 * titles repeat are offered once. The choice text is the step title only: a step's notes can carry its result, which
 * may be the answer to that step's own question.
 */
export function stepChoices(steps: RichExampleStep[], k: number): number[] {
  const deck: FlashcardItem[] = steps.slice(0, k + 1).map((s, i) => ({ id: String(i), term: s.title ?? '', definition: s.title ?? '', category: '' }));
  if (!deck[k]?.term.trim()) return [];
  return recallChoices(deck, deck[k], CHOICES).map(c => Number(c.id));
}

/**
 * Which steps are faded, with their choices: the last step of an example of three or more steps, and the last two of
 * an example of five or more. A step is faded only when it has three distinct choices; a two-step example has only
 * one other step, which the child has just done, so it is not a real choice and nothing is faded.
 */
export function fadedSteps(steps: RichExampleStep[]): Map<number, number[]> {
  const n = steps.length;
  const indices = n >= 5 ? [n - 2, n - 1] : n >= 3 ? [n - 1] : [];
  const out = new Map<number, number[]>();
  for (const k of indices) {
    const choices = stepChoices(steps, k);
    if (choices.length >= CHOICES) out.set(k, choices);
  }
  return out;
}

/** One pick of a faded step. */
export interface StepPick {
  stepIndex: number;
  stepTitle: string;
  chosenStepIndex: number;
  correct: boolean;
}

/** True when any step already asks the child something (a step question or a transition's prediction). */
export function hasQuestion(steps: RichExampleStep[]): boolean {
  return steps.some((s) => (s.content.type === 'algebra' ? s.content.transitions.some((t) => !!t.challenge) : !!s.challenge));
}

const squash = (s: string) => s.replace(/\s+/g, '').replace(/[{}\\$]/g, '').toLowerCase();

/**
 * An example with nothing faded and no question (a two-step example whose questions the generator did not write) is
 * watched, not done. Code gives it one act from the work it already shows: the last move of the last algebra step
 * hides its result, and the child works it out before it shows. Nothing is added when the result is already on the
 * screen before that move (in the problem or an earlier step), since the child could copy it.
 */
export function withLastMoveQuestion(steps: RichExampleStep[], problemText = ''): RichExampleStep[] {
  if (fadedSteps(steps).size > 0 || hasQuestion(steps)) return steps;
  for (let k = steps.length - 1; k >= 0; k--) {
    const content = steps[k].content;
    if (content.type !== 'algebra' || content.transitions.length === 0) continue;
    const last = content.transitions.length - 1;
    const move = content.transitions[last];
    const answer = squash(move.to.latex);
    if (!answer || squash(move.from.latex) === answer) return steps;
    const seen = [
      problemText,
      ...steps.slice(0, k).flatMap((s) => (s.content.type === 'algebra' ? [s.content.result, ...s.content.transitions.flatMap((t) => [t.from.latex, t.to.latex])] : [])),
      ...content.transitions.slice(0, last).flatMap((t) => [t.from.latex, t.to.latex]),
    ].map(squash);
    if (seen.some((text) => text === answer || (text.length > 0 && new RegExp(`(^|[^0-9.])${answer.replace(/[.*+?^()|[\]]/g, '\\$&')}(?![0-9]|\\.[0-9])`).test(text)))) return steps;
    const transitions = content.transitions.map((t, i) => (i === last ? {
      ...t,
      challenge: { hide: 'to' as const, prompt: 'Work it out: what does it come to?', acceptableAnswers: [move.to.latex], rationale: move.operation },
    } : t));
    return steps.map((s, i) => (i === k ? { ...s, content: { ...content, transitions } } : s));
  }
  return steps;
}
