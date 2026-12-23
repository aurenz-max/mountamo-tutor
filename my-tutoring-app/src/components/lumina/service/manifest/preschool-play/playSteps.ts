/**
 * The small steps of the Number strand, in the order young children learn them (USER 2026-12-16: the hand-skill
 * ladder showed that a canvas can quietly ask for a step nothing taught; give the thinking strands the same small
 * rungs). Every Number canvas of a play day names the step it practises, and `playDays.test.ts` holds the days to it:
 * a step comes in only after the step it builds on has been played.
 *
 * `review` is the canvas a play day brings back as its warm-up after a child found a canvas on this step hard
 * (`playSets.ts`): the easiest canvas of the step below, played on its easy run.
 */

export type NumberStep =
  | 'see-small' | 'one-for-each' | 'count-things' | 'how-many' | 'give-n'
  | 'none-and-one' | 'compare' | 'count-out' | 'same-as' | 'in-and-out';

export interface NumberRung {
  /** What the child can do, in plain words. */
  does: string;
  /** The step this one builds on. */
  after?: NumberStep;
  /** The canvas a hard day on this step brings back. */
  review?: string;
}

export const NUMBER_LADDER: Record<NumberStep, NumberRung> = {
  'see-small': { does: 'see one, two or three at a glance' },
  'one-for-each': { does: 'give one to each, up to three, with no counting needed', after: 'see-small' },
  'count-things': { does: 'touch each thing once while saying the counting words, up to three', after: 'see-small', review: 'count-the-chicks' },
  'how-many': { does: 'know the last number counted is how many there are', after: 'count-things', review: 'count-the-chicks' },
  'give-n': { does: 'give one, two or three when asked for that many', after: 'how-many', review: 'how-many-bugs' },
  'in-and-out': { does: 'tell how many after one or two come or go, up to three, without seeing them', after: 'give-n', review: 'how-many-bugs' },
  'none-and-one': { does: 'tell none from one', after: 'see-small' },
  'compare': { does: 'tell which group has more, even when size or spacing tricks the eye', after: 'how-many', review: 'how-many-bugs' },
  'count-out': { does: 'count out up to five and stop, then count on from some already there', after: 'give-n', review: 'feed-the-hippo' },
  'same-as': { does: 'make a group the same as another', after: 'count-out', review: 'digger-scoops' },
};

/** The step each age 3 and age 4 Number canvas practises. Ready-for-K canvases come later in the pilot. */
export const CANVAS_NUMBER: Record<string, NumberStep> = {
  'quick-look': 'see-small',
  'bone-for-each-dog': 'one-for-each', 'fire-truck-each': 'one-for-each', 'hard-hats': 'one-for-each',
  'count-the-chicks': 'count-things',
  'how-many-bugs': 'how-many',
  'feed-the-hippo': 'give-n',
  'in-the-tent': 'in-and-out',
  'all-gone': 'none-and-one',
  'who-has-more': 'compare', 'more-fish': 'compare',
  'digger-scoops': 'count-out', 'load-the-ship': 'count-out', 'biscuits-for-the-dog': 'count-out', 'carrots-for-rabbit': 'count-out', 'fuel-the-rocket': 'count-out', 'fill-the-dump-truck': 'count-out',
  'give-the-same': 'same-as',
};
