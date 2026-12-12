/**
 * Grade 4 Mathematics: which named misconceptions the diagnoser is offered for
 * each published subskill. A subskill that is not listed has none.
 * Ids are checked against `__fixtures__/math-g4.subskills.json` by mathScopes.test.ts.
 *
 * Not listed: judging an answer by estimation, features of a pattern, shape
 * patterns, and naming points, lines and angle types (vocabulary).
 */
import type { MisconceptionScope } from '../types';

const cueWord = ['story.cue-word-picks-operation'];
const twoStep = ['story.stops-after-first-step', ...cueWord];
const factors = ['factor.multiple-swapped', 'factor.one-and-itself-left-out'];
const primes = ['prime.odd-is-prime', 'prime.one-is-prime'];

export const MATH_G4: MisconceptionScope = {
  subject: 'MATHEMATICS',
  grade: '4',
  bySubskill: {
    // Multiplicative comparison
    'OPS004-01-a': ['compare.times-as-more'],
    'OPS004-01-b': ['compare.times-as-more', 'unknown.uses-printed-sign'],
    'OPS004-01-c': ['compare.times-as-more', 'compare.times-always-multiply'],
    'OPS004-01-d': ['compare.times-as-more'],
    // Multi-step problems
    'OPS004-02-a': twoStep,
    'OPS004-02-b': twoStep,
    'OPS004-02-c': twoStep,
    'OPS004-02-d': ['remainder.always-dropped', 'remainder.always-rounds-up'],
    'OPS004-02-f': ['unknown.uses-printed-sign', 'story.stops-after-first-step'],
    // Factors, multiples, primes
    'OPS004-03-a': factors,
    'OPS004-03-b': ['factor.one-and-itself-left-out', 'mult.adds-the-two-numbers'],
    'OPS004-03-c': ['multiple.by-last-digit', 'factor.multiple-swapped'],
    'OPS004-03-d': factors,
    'OPS004-04-a': ['factor.multiple-swapped', 'multiple.number-itself-left-out'],
    'OPS004-04-b': ['multiple.by-last-digit', 'factor.multiple-swapped'],
    'OPS004-04-c': ['factor.multiple-swapped'],
    'OPS004-05-a': primes,
    'OPS004-05-b': primes,
    'OPS004-05-c': primes,
    // Patterns and rules
    'OPS004-06-c': ['pattern.always-same-difference'],
    'OPS004-06-d': ['pattern.always-same-difference'],
    'OPS004-06-f': ['pattern.rule-from-one-pair'],

    // Place value to a million
    'NBT004-01-a': ['place.digit-face-value'],
    'NBT004-01-b': ['place.digit-face-value'],
    'NBT004-01-c': ['place.digit-face-value', 'place.zero-place-dropped'],
    'NBT004-02-a': ['place.written-as-spoken', 'place.zero-place-dropped'],
    'NBT004-02-b': ['place.zero-place-dropped'],
    'NBT004-02-c': ['place.written-as-spoken', 'place.zero-place-dropped', 'place.digit-face-value'],
    'NBT004-02-d': ['place.zero-place-dropped'],
    // Compare, order, locate
    'NBT004-03-a': ['place.compare-by-one-digit', 'place.compare-symbol-direction'],
    'NBT004-03-b': ['place.compare-by-one-digit'],
    'NBT004-03-c': ['numline.tick-is-one'],
    // Rounding
    'NBT004-04-a': ['round.always-down', 'round.down-lowers-digit', 'round.later-digits-kept'],
    'NBT004-04-b': ['round.wrong-digit-decides', 'round.down-lowers-digit', 'round.later-digits-kept'],
    'NBT004-04-c': ['round.always-down', 'round.down-lowers-digit'],
    // Addition and subtraction
    'NBT004-05-a': ['place.regrouped-ten-lost', 'place.columns-by-left-edge'],
    'NBT004-05-b': ['sub.smaller-digit-from-larger', 'sub.trade-not-recorded', 'sub.zero-top-gives-zero'],
    'NBT004-05-c': ['sub.smaller-digit-from-larger', 'sub.zero-becomes-ten-and-stays', 'sub.zero-top-gives-zero'],
    'NBT004-05-d': ['add.carry-is-always-one', 'place.columns-by-left-edge', 'place.regrouped-ten-lost'],
    'NBT004-05-e': [...cueWord, 'compare.larger-count-as-difference'],
    // Multiplication
    'NBT004-06-a': ['mult.digits-as-ones', 'mult.leftover-not-multiplied'],
    'NBT004-06-b': ['mult.digits-as-ones', 'mult.leftover-not-multiplied'],
    'NBT004-06-c': ['mult.carry-added-before-multiplying', 'mult.digits-as-ones', 'place.regrouped-ten-lost'],
    'NBT004-06-d': ['mult.matching-places-only', 'mult.digits-as-ones'],
    'NBT004-06-e': ['mult.matching-places-only', 'mult.digits-as-ones'],
    // Division
    'NBT004-07-a': ['div.leftover-not-passed-on', 'div.zero-in-quotient-dropped'],
    'NBT004-07-b': ['div.leftover-not-passed-on', 'div.zero-in-quotient-dropped'],
    'NBT004-07-c': ['remainder.always-dropped', 'remainder.always-rounds-up'],

    // Equivalent fractions
    'NF002-01-a': ['frac.different-numbers-not-equal'],
    'NF002-01-b': ['frac.changes-one-number', 'frac.adds-same-to-both'],
    'NF002-01-c': ['frac.changes-one-number', 'frac.adds-same-to-both'],
    'NF002-01-d': ['frac.larger-numbers-larger', 'frac.different-numbers-not-equal'],
    'NF002-01-e': ['frac.adds-same-to-both', 'frac.changes-one-number'],
    // Comparing fractions
    'NF002-02-a': ['frac.bigger-number-always-smaller'],
    'NF002-02-b': ['frac.larger-numbers-larger'],
    'NF002-02-c': ['frac.larger-numbers-larger', 'frac.compares-missing-parts'],
    'NF002-02-d': ['frac.compares-missing-parts', 'frac.larger-numbers-larger', 'frac.changes-one-number'],
    'NF002-02-e': ['frac.larger-numbers-larger', 'frac.compares-missing-parts', 'place.compare-symbol-direction'],
    // Adding and subtracting fractions
    'NF002-03-a': ['frac.adds-tops-and-bottoms'],
    'NF002-03-b': ['frac.adds-tops-and-bottoms'],
    'NF002-03-c': ['frac.adds-tops-and-bottoms'],
    'NF002-03-d': ['frac.adds-tops-and-bottoms'],
    'NF002-03-e': ['frac.adds-tops-and-bottoms'],
    'NF002-03-f': [...cueWord, 'frac.adds-tops-and-bottoms'],
    // Multiplying a fraction by a whole number
    'NF002-04-a': ['frac.whole-times-both', 'frac.times-as-mixed-number'],
    'NF002-04-b': ['frac.whole-times-both'],
    'NF002-04-c': ['frac.whole-times-both', 'frac.times-as-mixed-number'],
    'NF002-04-d': ['frac.whole-times-both', 'frac.times-as-mixed-number'],
    // Decimal fractions
    'NF002-05-a': ['frac.changes-one-number', 'frac.adds-same-to-both'],
    'NF002-05-b': ['frac.adds-without-renaming', 'frac.adds-tops-and-bottoms'],
    'NF002-05-c': ['decimal.fraction-numbers-copied'],
    'NF002-05-d': ['decimal.zero-after-point-dropped', 'decimal.fraction-numbers-copied'],
    'NF002-05-e': ['decimal.longer-is-larger', 'decimal.zero-after-point-dropped'],
    'NF002-05-f': ['decimal.fraction-numbers-copied', 'decimal.zero-after-point-dropped'],
    // Comparing decimals
    'NF002-06-a': ['decimal.longer-is-larger', 'decimal.shorter-is-larger'],
    'NF002-06-b': ['decimal.longer-is-larger', 'decimal.shorter-is-larger', 'decimal.zero-after-point-dropped'],
    'NF002-06-c': ['decimal.longer-is-larger', 'decimal.shorter-is-larger', 'place.compare-symbol-direction'],
    'NF002-06-d': ['decimal.longer-is-larger', 'decimal.shorter-is-larger', 'decimal.zero-after-point-dropped'],

    // Units and conversion
    'MEAS004-01-a': ['measure.compares-numbers-only'],
    'MEAS004-01-b': ['measure.compares-numbers-only'],
    'MEAS004-01-c': ['measure.compares-numbers-only'],
    'MEAS004-02-a': ['convert.one-factor-for-all', 'measure.bigger-unit-bigger-count'],
    'MEAS004-02-b': ['measure.bigger-unit-bigger-count', 'convert.one-factor-for-all'],
    'MEAS004-02-c': ['convert.one-factor-for-all', 'measure.bigger-unit-bigger-count'],
    'MEAS004-02-d': ['elapsed.hundred-minutes'],
    // Measurement stories
    'MEAS004-03-a': [...cueWord, 'elapsed.hundred-minutes'],
    'MEAS004-03-b': ['measure.adds-across-units', ...cueWord],
    'MEAS004-03-c': ['decimal.point-splits-two-numbers', ...cueWord],
    // Area and perimeter
    'MEAS004-04-a': ['area.perimeter-swapped', 'mult.adds-the-two-numbers'],
    'MEAS004-04-b': ['perimeter.two-sides-only', 'area.perimeter-swapped'],
    'MEAS004-04-c': ['perimeter.unknown-side-takes-one', 'area.perimeter-swapped'],
    'MEAS004-04-d': ['area.perimeter-swapped', 'perimeter.two-sides-only'],
    // Line plots with fractions
    'MEAS004-05-a': ['lineplot.stack-height-is-value'],
    'MEAS004-05-b': ['lineplot.stack-height-is-value', 'lineplot.largest-value-most-common'],
    'MEAS004-05-c': ['frac.adds-tops-and-bottoms', 'frac.adds-without-renaming'],
    // Angle measure
    'MEAS004-06-a': ['angle.longer-sides-bigger'],
    'MEAS004-06-b': ['angle.longer-sides-bigger'],
    'MEAS004-06-c': ['angle.protractor-other-scale', 'angle.longer-sides-bigger'],
    'MEAS004-06-d': ['angle.protractor-other-scale'],
    'MEAS004-07-c': ['angle.parts-always-make-180', 'unknown.combines-shown-numbers'],
    'MEAS004-07-d': ['unknown.combines-shown-numbers', 'angle.parts-always-make-180'],

    // Angles and lines
    'GEOM004-01-b': ['angle.longer-sides-bigger', 'angle.right-only-upright'],
    'GEOM004-01-c': ['parallel.apart-in-picture', 'parallel.same-length'],
    'GEOM004-01-d': ['perpendicular.any-crossing', 'angle.right-only-upright'],
    'GEOM004-02-a': ['angle.longer-sides-bigger', 'angle.right-only-upright'],
    'GEOM004-02-b': ['angle.right-only-upright'],
    'GEOM004-02-c': ['angle.longer-sides-bigger'],
    // Classifying shapes
    'GEOM004-03-a': ['triangle.any-acute-angle-is-acute', 'angle.right-only-upright'],
    'GEOM004-03-b': ['shape.one-name-only'],
    'GEOM004-03-c': ['shape.one-name-only', 'parallel.same-length'],
    'GEOM004-03-d': ['shape.looks-like-is-enough', 'parallel.same-length'],
    'GEOM004-03-e': ['shape.one-name-only'],
    // Symmetry
    'GEOM004-04-a': ['symmetry.equal-halves-enough', 'symmetry.upright-line-only'],
    'GEOM004-04-b': ['symmetry.equal-halves-enough', 'symmetry.upright-line-only'],
    'GEOM004-04-c': ['symmetry.equal-halves-enough', 'symmetry.upright-line-only'],
    'GEOM004-04-d': ['symmetry.one-line-per-side', 'symmetry.upright-line-only', 'symmetry.equal-halves-enough'],
  },
};
