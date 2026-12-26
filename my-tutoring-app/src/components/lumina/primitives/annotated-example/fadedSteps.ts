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
