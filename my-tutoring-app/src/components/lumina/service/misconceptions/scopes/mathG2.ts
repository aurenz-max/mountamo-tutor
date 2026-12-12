/**
 * Grade 2 Mathematics: which named misconceptions the diagnoser is offered for
 * each published subskill. A subskill that is not listed has none.
 * Ids are checked against `__fixtures__/math-g2.subskills.json` by mathScopes.test.ts.
 */
import type { MisconceptionScope } from '../types';

const cueWord = ['story.cue-word-picks-operation'];
const twoStep = ['story.stops-after-first-step', ...cueWord];

export const MATH_G2: MisconceptionScope = {
  subject: 'MATHEMATICS',
  grade: '2',
  bySubskill: {
    // Add and subtract within 100
    'OPS002-01-b': ['place.regrouped-ten-lost'],
    'OPS002-01-c': [...cueWord, 'place.regrouped-ten-lost'],
    'OPS002-02-b': ['sub.smaller-digit-from-larger', 'sub.trade-not-recorded', 'sub.zero-top-gives-zero'],
    'OPS002-02-c': ['compare.larger-count-as-difference', ...cueWord, 'sub.smaller-digit-from-larger'],
    // Two-step stories
    'OPS002-03-a': ['story.stops-after-first-step'],
    'OPS002-03-b': twoStep,
    'OPS002-03-c': twoStep,
    // Facts within 20
    'OPS002-04-a': ['count.start-number-counted'],
    'OPS002-04-b': ['count.start-number-counted', 'sub.through-ten-direction'],
    'OPS002-04-c': ['count.start-number-counted', 'sub.through-ten-direction'],
    // Odd and even
    'OPS002-05-a': ['even.two-groups-any-size', 'even.judged-by-tens-digit'],
    'OPS002-05-b': ['even.two-groups-any-size'],
    'OPS002-05-c': ['skip.familiar-list'],
    // Arrays and equal groups
    'OPS002-06-a': ['array.rows-columns-swapped'],
    'OPS002-06-b': ['array.rows-columns-swapped', 'mult.adds-the-two-numbers'],
    'OPS002-06-c': ['mult.adds-the-two-numbers'],

    // Three-digit place value
    'NBT002-01-a': ['place.zero-place-dropped', 'place.tens-ones-reversed'],
    'NBT002-01-b': ['place.digit-face-value'],
    'NBT002-01-c': ['place.tens-count-as-answer', 'place.ten-rod-counts-one'],
    'NBT002-02-a': ['place.written-as-spoken', 'place.zero-place-dropped', 'place.digit-face-value'],
    'NBT002-02-b': ['place.zero-place-dropped', 'place.ten-rod-counts-one', 'place.tens-ones-reversed'],
    'NBT002-02-c': ['place.digit-face-value', 'place.zero-place-dropped'],
    // Skip counting
    'NBT002-03-a': ['count.hundred-crossing'],
    'NBT002-03-b': ['count.hundred-crossing', 'skip.familiar-list'],
    // Compare
    'NBT002-04-a': ['place.compare-by-one-digit'],
    'NBT002-04-b': ['place.compare-symbol-direction', 'place.compare-by-one-digit'],
    'NBT002-04-c': ['place.compare-by-one-digit'],
    // Add and subtract within 1000
    'NBT002-05-b': ['place.regrouped-ten-lost'],
    'NBT002-05-c': ['sub.smaller-digit-from-larger', 'sub.trade-not-recorded', 'sub.zero-top-gives-zero'],
    // Ten and a hundred more or less
    'NBT002-06-a': ['place.ten-added-to-ones', 'count.hundred-crossing'],
    'NBT002-06-b': ['place.hundred-added-to-tens'],
    'NBT002-06-c': ['place.ten-added-to-ones', 'place.hundred-added-to-tens', 'count.hundred-crossing'],

    // Length
    'MEAS002-01-a': ['ruler.end-number-is-length', 'ruler.counts-marks'],
    'MEAS002-01-b': ['ruler.end-number-is-length', 'ruler.counts-marks'],
    'MEAS002-02-b': ['measure.count-not-length', 'measure.bigger-unit-bigger-count'],
    'MEAS002-02-c': ['compare.larger-count-as-difference', ...cueWord],
    'MEAS002-03-a': [...cueWord, 'compare.larger-count-as-difference'],
    'MEAS002-03-b': ['numline.tick-is-one', 'ruler.end-number-is-length', 'ruler.counts-marks'],
    // Time
    'MEAS002-04-a': ['clock.minute-number-as-minutes', 'clock.hour-nearest-number', 'clock.hands-swapped'],
    'MEAS002-04-b': ['clock.am-pm-by-daylight', 'clock.hands-swapped'],
    // Money
    'MEAS002-05-a': ['coin.keeps-first-step', 'coin.count-not-value', 'coin.size-is-value'],
    'MEAS002-05-b': ['money.cents-written-as-dollars', 'money.cents-zero-dropped'],
    'MEAS002-05-c': ['coin.count-not-value', 'coin.keeps-first-step'],
    // Line plots and graphs
    'MEAS002-06-a': ['lineplot.stack-height-is-value'],
    'MEAS002-06-b': ['lineplot.stack-height-is-value', 'lineplot.largest-value-most-common'],
    'MEAS002-06-c': ['compare.larger-count-as-difference', 'data.total-as-category-count'],

    // Shapes
    'GEOM002-01-a': ['shape.prototype-only', 'shape.orientation-defines'],
    'GEOM002-01-b': ['shape.looks-like-is-enough'],
    'GEOM002-01-c': ['solid.counts-visible-only'],
    'GEOM002-02-a': ['share.cuts-equal-parts', 'array.rows-columns-swapped'],
    'GEOM002-02-b': ['mult.adds-the-two-numbers'],
    // Equal shares
    'GEOM002-03-a': ['share.unequal-parts', 'share.names-muddled'],
    'GEOM002-03-b': ['share.cuts-equal-parts', 'share.unequal-parts', 'share.names-muddled'],
    'GEOM002-03-c': ['share.must-look-alike', 'share.unequal-parts'],
  },
};
