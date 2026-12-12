/**
 * Grade 3 Mathematics: which named misconceptions the diagnoser is offered for
 * each published subskill. A subskill that is not listed has none.
 * Ids are checked against `__fixtures__/math-g3.subskills.json` by mathScopes.test.ts.
 *
 * Not listed: most single-table fluency subskills (OPS003-06), where a wrong
 * product is a recall slip, and describing or explaining patterns (OPS003-08-b to -d).
 */
import type { MisconceptionScope } from '../types';

const cueWord = ['story.cue-word-picks-operation'];

export const MATH_G3: MisconceptionScope = {
  subject: 'MATHEMATICS',
  grade: '3',
  bySubskill: {
    // Equal groups
    'OPS003-01-a': ['mult.adds-the-two-numbers'],
    'OPS003-01-b': ['mult.adds-the-two-numbers', 'array.rows-columns-swapped'],
    'OPS003-01-c': ['array.rows-columns-swapped', 'mult.adds-the-two-numbers'],
    'OPS003-01-e': ['div.unequal-groups'],
    // Arrays and area model
    'OPS003-02-a': ['mult.adds-the-two-numbers', 'area.counts-border'],
    'OPS003-02-b': ['mult.adds-the-two-numbers', 'array.rows-columns-swapped'],
    'OPS003-02-c': ['mult.leftover-not-multiplied', 'mult.adds-the-two-numbers'],
    'OPS003-02-d': ['mult.adds-the-two-numbers', ...cueWord],
    // Division as sharing and grouping
    'OPS003-03-a': ['div.unequal-groups', 'div.sharing-grouping-swapped'],
    'OPS003-03-b': ['div.unequal-groups'],
    'OPS003-03-c': ['div.order-reversed', 'story.equal-groups-always-multiply'],
    'OPS003-03-e': ['story.equal-groups-always-multiply', ...cueWord],
    // Multiplication and division relationship
    'OPS003-04-a': ['div.order-reversed'],
    'OPS003-04-b': ['unknown.uses-printed-sign', 'unknown.missing-factor-by-difference'],
    'OPS003-04-c': ['unknown.uses-printed-sign'],
    'OPS003-04-e': ['unknown.uses-printed-sign', 'unknown.missing-factor-by-difference'],
    // Properties
    'OPS003-05-a': ['mult.order-changes-product'],
    'OPS003-05-b': ['mult.order-changes-product'],
    'OPS003-05-c': ['mult.leftover-not-multiplied'],
    'OPS003-05-d': ['mult.leftover-not-multiplied'],
    'OPS003-05-e': ['mult.leftover-not-multiplied'],
    // Facts worked out from other facts
    'OPS003-06-i': ['mult.adds-the-two-numbers'],
    'OPS003-06-j': ['mult.leftover-not-multiplied'],
    // Two-step problems
    'OPS003-07-a': ['story.stops-after-first-step', ...cueWord],
    'OPS003-07-b': ['story.stops-after-first-step', ...cueWord],
    'OPS003-07-c': ['story.stops-after-first-step', 'unknown.combines-shown-numbers'],
    'OPS003-07-e': ['expr.left-to-right-only', 'story.stops-after-first-step'],
    'OPS003-08-a': ['mult.zero-one-like-adding'],

    // Equal parts
    'NF001-01-a': ['share.unequal-parts'],
    'NF001-01-b': ['share.cuts-equal-parts', 'share.unequal-parts'],
    'NF001-01-d': ['share.more-pieces-bigger-share'],
    // Unit fractions
    'NF001-02-a': ['frac.part-to-rest', 'share.unequal-parts'],
    'NF001-02-b': ['frac.part-to-rest', 'frac.top-bottom-swapped'],
    'NF001-02-c': ['frac.part-to-rest', 'frac.top-bottom-swapped'],
    'NF001-02-d': ['frac.part-to-rest', 'frac.top-bottom-swapped'],
    'NF001-02-e': ['share.more-pieces-bigger-share'],
    // Building fractions
    'NF001-03-a': ['frac.part-to-rest', 'frac.top-bottom-swapped'],
    'NF001-03-b': ['frac.part-to-rest', 'frac.top-bottom-swapped'],
    'NF001-03-c': ['frac.adds-tops-and-bottoms'],
    'NF001-03-d': ['frac.part-to-rest', 'frac.top-bottom-swapped', 'share.unequal-parts'],
    'NF001-03-e': ['frac.whole-number-over-itself', 'frac.always-less-than-one'],
    // Number line
    'NF001-04-a': ['share.cuts-equal-parts', 'share.unequal-parts'],
    'NF001-04-b': ['frac.counts-marks-from-zero', 'share.more-pieces-bigger-share'],
    'NF001-04-c': ['frac.counts-marks-from-zero'],
    'NF001-04-d': ['frac.counts-marks-from-zero'],
    'NF001-04-e': ['frac.line-is-the-whole', 'frac.always-less-than-one', 'frac.counts-marks-from-zero'],
    // Equivalence
    'NF001-05-a': ['frac.different-numbers-not-equal'],
    'NF001-05-b': ['frac.different-numbers-not-equal'],
    'NF001-05-c': ['frac.changes-one-number', 'frac.adds-same-to-both'],
    'NF001-05-d': ['frac.whole-number-over-itself', 'frac.always-less-than-one'],
    'NF001-05-e': ['frac.different-numbers-not-equal', 'frac.adds-same-to-both', 'frac.changes-one-number'],
    // Comparing
    'NF001-06-a': ['frac.bigger-number-always-smaller'],
    'NF001-06-b': ['frac.larger-numbers-larger'],
    'NF001-06-c': ['frac.larger-numbers-larger', 'frac.bigger-number-always-smaller', 'place.compare-symbol-direction'],
    'NF001-06-d': ['frac.larger-numbers-larger', 'frac.bigger-number-always-smaller'],

    // Quadrilaterals
    'GEOM003-01-a': ['shape.prototype-only'],
    'GEOM003-01-b': ['shape.one-name-only', 'shape.orientation-defines'],
    'GEOM003-01-c': ['shape.one-name-only', 'shape.orientation-defines'],
    'GEOM003-01-d': ['shape.four-equal-sides-is-square'],
    'GEOM003-01-e': ['shape.one-name-only', 'shape.four-equal-sides-is-square', 'shape.orientation-defines'],
    'GEOM003-02-a': ['shape.one-name-only'],
    'GEOM003-02-b': ['shape.orientation-defines'],
    'GEOM003-02-c': ['shape.one-name-only'],
    'GEOM003-02-d': ['shape.looks-like-is-enough', 'shape.four-equal-sides-is-square'],
    // Partitioning shapes
    'GEOM003-03-a': ['share.cuts-equal-parts', 'share.unequal-parts'],
    'GEOM003-03-b': ['share.cuts-equal-parts', 'share.unequal-parts'],
    'GEOM003-03-c': ['share.unequal-parts', 'share.must-look-alike'],
    'GEOM003-03-d': ['share.must-look-alike', 'share.unequal-parts'],
    'GEOM003-03-e': ['share.must-look-alike'],
    'GEOM003-04-a': ['frac.part-to-rest', 'share.unequal-parts'],
    'GEOM003-04-b': ['frac.part-to-rest', 'frac.top-bottom-swapped'],
    'GEOM003-04-c': ['frac.part-to-rest', 'frac.counts-marks-from-zero'],
    'GEOM003-04-d': ['frac.part-to-rest', 'share.unequal-parts'],

    // Rounding
    'NBT003-01-a': ['round.always-down', 'round.down-lowers-digit'],
    'NBT003-01-b': ['round.always-down', 'round.down-lowers-digit', 'round.later-digits-kept'],
    'NBT003-01-c': ['round.wrong-digit-decides', 'round.down-lowers-digit', 'round.later-digits-kept'],
    'NBT003-01-d': ['round.halfway-goes-down'],
    'NBT003-01-e': ['round.always-down', 'round.down-lowers-digit'],
    // Place value to 1000
    'NBT003-02-a': ['place.digit-face-value'],
    'NBT003-02-b': ['place.zero-place-dropped', 'place.tens-ones-reversed'],
    'NBT003-02-c': ['place.digit-face-value', 'place.zero-place-dropped'],
    'NBT003-02-d': ['place.compare-by-one-digit', 'place.compare-symbol-direction'],
    // Addition and subtraction
    'NBT003-03-b': ['place.regrouped-ten-lost'],
    'NBT003-03-c': ['place.regrouped-ten-lost'],
    'NBT003-03-d': ['place.regrouped-ten-lost'],
    'NBT003-03-e': [...cueWord, 'place.regrouped-ten-lost'],
    'NBT003-04-b': ['sub.smaller-digit-from-larger', 'sub.trade-not-recorded'],
    'NBT003-04-c': ['sub.smaller-digit-from-larger', 'sub.trade-not-recorded', 'sub.zero-top-gives-zero'],
    'NBT003-04-d': ['sub.smaller-digit-from-larger', 'sub.zero-becomes-ten-and-stays', 'sub.zero-top-gives-zero'],
    'NBT003-04-e': [...cueWord, 'compare.larger-count-as-difference', 'sub.smaller-digit-from-larger'],
    // Multiples of ten
    'NBT003-05-a': ['mult.adds-the-two-numbers'],
    'NBT003-05-b': ['place.tens-count-as-answer', 'mult.adds-the-two-numbers'],
    'NBT003-05-c': ['place.tens-count-as-answer', 'mult.adds-the-two-numbers'],
    'NBT003-05-d': ['place.tens-count-as-answer'],
    'NBT003-05-e': ['place.tens-count-as-answer', 'mult.adds-the-two-numbers', ...cueWord],

    // Time
    'MEAS003-01-a': ['clock.minute-number-as-minutes', 'clock.hour-nearest-number', 'clock.hands-swapped'],
    'MEAS003-01-b': ['clock.hour-nearest-number', 'clock.minute-number-as-minutes', 'clock.hands-swapped'],
    'MEAS003-01-c': ['clock.hour-hand-stays-on-number', 'clock.hands-swapped'],
    'MEAS003-01-d': ['clock.hour-nearest-number', 'clock.minute-number-as-minutes', 'clock.hands-swapped'],
    'MEAS003-02-a': ['elapsed.end-minutes-as-length'],
    'MEAS003-02-b': ['elapsed.hundred-minutes', 'elapsed.hour-not-changed'],
    'MEAS003-02-c': ['elapsed.always-forward', 'elapsed.hundred-minutes', 'elapsed.hour-not-changed'],
    'MEAS003-02-d': ['elapsed.hundred-minutes', 'elapsed.always-forward', 'elapsed.end-minutes-as-length'],
    // Volume and mass
    'MEAS003-03-b': ['numline.tick-is-one'],
    'MEAS003-03-c': ['measure.compares-numbers-only'],
    'MEAS003-03-d': cueWord,
    // Graphs and line plots
    'MEAS003-04-a': ['graph.ignores-scale'],
    'MEAS003-04-b': ['graph.ignores-scale'],
    'MEAS003-04-c': ['compare.larger-count-as-difference', 'graph.ignores-scale'],
    'MEAS003-04-d': ['graph.ignores-scale'],
    'MEAS003-05-a': ['lineplot.stack-height-is-value', 'lineplot.largest-value-most-common'],
    'MEAS003-05-b': ['lineplot.stack-height-is-value'],
    'MEAS003-05-c': ['lineplot.stack-height-is-value'],
    // Area and perimeter
    'MEAS003-06-a': ['area.counts-border'],
    'MEAS003-06-b': ['area.perimeter-swapped', 'mult.adds-the-two-numbers'],
    'MEAS003-06-c': ['mult.leftover-not-multiplied', 'area.perimeter-swapped'],
    'MEAS003-06-d': ['area.outer-rectangle', 'area.perimeter-swapped'],
    'MEAS003-07-a': ['perimeter.two-sides-only', 'area.perimeter-swapped'],
    'MEAS003-07-b': ['perimeter.unknown-side-takes-one', 'area.perimeter-swapped'],
    'MEAS003-07-c': ['area.perimeter-swapped'],
    'MEAS003-07-d': ['area.same-area-same-perimeter', 'area.perimeter-swapped'],
  },
};
