/**
 * Grade 5 Mathematics: which named misconceptions the diagnoser is offered for
 * each published subskill. A subskill that is not listed has none.
 * Ids are checked against `__fixtures__/math-g5.subskills.json` by mathScopes.test.ts.
 *
 * Not listed: continuing one given rule, the zero pattern for whole numbers,
 * estimating fraction sums, and saying what a graph or an expression means.
 */
import type { MisconceptionScope } from '../types';

const cueWord = ['story.cue-word-picks-operation'];
const convert = ['measure.bigger-unit-bigger-count', 'convert.one-factor-for-all'];
const unlikeFractions = ['frac.adds-tops-and-bottoms', 'frac.adds-without-renaming', 'frac.changes-one-number'];
const compareDecimals = ['decimal.longer-is-larger', 'decimal.shorter-is-larger', 'decimal.zero-after-point-dropped'];
const decimalPlaces = ['decimal.zero-after-point-dropped', 'decimal.places-start-at-oneths'];
const divideUnitFraction = ['fracdiv.bottom-divided', 'fracdiv.multiplied-instead', 'fracdiv.added-to-bottom'];

export const MATH_G5: MisconceptionScope = {
  subject: 'MATHEMATICS',
  grade: '5',
  bySubskill: {
    // Expressions
    'OPS005-01-a': ['expr.left-to-right-only'],
    'OPS005-01-b': ['expr.outer-group-first', 'expr.left-to-right-only'],
    'OPS005-01-c': ['expr.outer-group-first', 'expr.left-to-right-only'],
    'OPS005-01-d': ['expr.grouping-changes-nothing'],
    'OPS005-02-a': ['expr.left-to-right-only'],
    'OPS005-02-b': ['expr.letter-order'],
    'OPS005-02-c': ['expr.left-to-right-only', 'expr.letter-order'],
    'OPS005-02-d': ['expr.left-to-right-only', 'expr.letter-order'],
    'OPS005-02-e': ['expr.left-to-right-only', 'expr.letter-order'],
    'OPS005-03-a': ['expr.words-in-order'],
    'OPS005-03-b': ['expr.grouping-changes-nothing', 'expr.words-in-order'],
    'OPS005-03-d': cueWord,
    // Patterns and graphs
    'OPS005-04-c': ['pattern.compares-by-adding', 'pattern.compares-within-one'],
    'OPS005-04-d': ['pattern.rule-from-one-pair'],
    'OPS005-05-a': ['coord.order-swapped'],
    'OPS005-05-b': ['coord.order-swapped', 'coord.axis-counts-as-one'],
    'OPS005-05-c': ['pattern.rule-from-one-pair', 'coord.order-swapped'],

    // Decimal places
    'NBT005-01-a': ['decimal.places-start-at-oneths', 'place.digit-face-value'],
    'NBT005-01-b': ['place.digit-face-value'],
    'NBT005-01-c': [...decimalPlaces, 'place.digit-face-value'],
    'NBT005-01-d': decimalPlaces,
    'NBT005-02-a': [...decimalPlaces, 'place.digit-face-value'],
    'NBT005-02-b': decimalPlaces,
    'NBT005-02-c': decimalPlaces,
    'NBT005-02-d': decimalPlaces,
    // Compare and round decimals
    'NBT005-03-a': compareDecimals,
    'NBT005-03-b': compareDecimals,
    'NBT005-03-c': ['round.always-down', 'round.down-lowers-digit', 'round.later-digits-kept'],
    'NBT005-03-d': ['round.always-down', 'round.down-lowers-digit', 'round.wrong-digit-decides'],
    // Powers of ten
    'NBT005-04-b': ['power.zeros-on-end', 'power.wrong-direction'],
    'NBT005-04-c': ['power.exponent-times-ten', 'power.zeros-on-end', 'power.wrong-direction'],
    // Multiplication and division
    'NBT005-05-a': ['mult.digits-as-ones', 'mult.leftover-not-multiplied'],
    'NBT005-05-b': ['mult.matching-places-only', 'mult.digits-as-ones'],
    'NBT005-05-c': ['mult.digits-as-ones', 'mult.carry-added-before-multiplying', 'mult.matching-places-only'],
    'NBT005-05-d': ['mult.digits-as-ones', 'mult.matching-places-only', 'story.stops-after-first-step'],
    'NBT005-06-a': ['div.leftover-not-passed-on', 'div.zero-in-quotient-dropped'],
    'NBT005-06-b': ['div.divisor-zero-ignored', 'div.zero-in-quotient-dropped'],
    'NBT005-06-c': ['remainder.always-dropped', 'remainder.always-rounds-up'],
    'NBT005-06-d': ['remainder.always-dropped', 'remainder.always-rounds-up', 'story.stops-after-first-step'],
    // Decimal operations
    'NBT005-07-a': ['decimal.right-edge-aligned', 'decimal.point-splits-two-numbers'],
    'NBT005-07-b': ['decimal.right-edge-aligned', 'sub.smaller-digit-from-larger', 'sub.trade-not-recorded'],
    'NBT005-07-c': ['decimal.right-edge-aligned', 'decimal.point-splits-two-numbers', 'sub.smaller-digit-from-larger'],
    'NBT005-07-d': ['decimal.product-keeps-places', 'mult.always-bigger'],
    'NBT005-07-e': ['decimal.zero-after-point-dropped'],

    // Adding and subtracting fractions
    'NF003-01-a': ['frac.changes-one-number', 'frac.adds-same-to-both'],
    'NF003-01-b': unlikeFractions,
    'NF003-01-c': unlikeFractions,
    'NF003-01-d': unlikeFractions,
    'NF003-01-e': unlikeFractions,
    'NF003-02-a': [...cueWord, 'frac.adds-tops-and-bottoms', 'frac.adds-without-renaming'],
    'NF003-02-b': unlikeFractions,
    'NF003-02-d': ['story.stops-after-first-step', 'frac.adds-tops-and-bottoms', 'frac.adds-without-renaming'],
    // Fractions as division
    'NF003-03-a': ['div.larger-by-smaller'],
    'NF003-03-b': ['div.larger-by-smaller', 'remainder.as-decimal-digit'],
    'NF003-03-c': ['mixed.whole-added-to-top'],
    'NF003-03-d': ['remainder.as-decimal-digit', 'remainder.always-dropped'],
    // Multiplying fractions
    'NF003-04-a': ['frac.whole-times-both', 'frac.times-as-mixed-number'],
    'NF003-04-b': ['frac.of-amount-one-part'],
    'NF003-04-c': ['frac.product-keeps-bottom', 'frac.product-adds-bottoms'],
    'NF003-04-d': ['frac.product-adds-bottoms', 'frac.product-keeps-bottom', 'area.perimeter-swapped'],
    'NF003-04-e': ['frac.product-keeps-bottom', 'frac.product-adds-bottoms'],
    'NF003-05-a': ['mixed.multiplies-parts-separately', 'mixed.whole-added-to-top'],
    'NF003-05-b': ['mult.always-bigger', 'mult.fraction-always-shrinks'],
    'NF003-05-c': ['mult.always-bigger', 'mult.fraction-always-shrinks'],
    'NF003-05-d': ['mixed.multiplies-parts-separately', 'mult.always-bigger', 'mult.fraction-always-shrinks'],
    // Dividing with unit fractions
    'NF003-06-a': divideUnitFraction,
    'NF003-06-b': divideUnitFraction,
    'NF003-06-c': divideUnitFraction,
    'NF003-06-d': ['fracdiv.bottom-divided', 'fracdiv.multiplied-instead'],
    'NF003-07-a': ['fracdiv.by-bottom-number'],
    'NF003-07-b': ['fracdiv.by-bottom-number'],
    'NF003-07-c': ['fracdiv.by-bottom-number'],
    'NF003-07-d': ['fracdiv.by-bottom-number'],

    // Conversions
    'MEAS005-01-a': convert,
    'MEAS005-01-b': convert,
    'MEAS005-01-c': convert,
    'MEAS005-01-d': convert,
    'MEAS005-01-e': ['story.stops-after-first-step', ...convert],
    'MEAS005-02-a': ['measure.adds-across-units', 'measure.bigger-unit-bigger-count'],
    'MEAS005-02-b': ['measure.adds-across-units', 'measure.bigger-unit-bigger-count', 'story.stops-after-first-step'],
    'MEAS005-02-c': ['measure.adds-across-units', 'story.stops-after-first-step'],
    'MEAS005-02-d': ['decimal.point-splits-two-numbers', ...cueWord],
    // Volume
    'MEAS005-03-a': ['volume.taller-is-more'],
    'MEAS005-03-b': ['volume.visible-cubes-only', 'volume.one-layer-only'],
    'MEAS005-03-c': ['volume.one-layer-only', 'volume.visible-cubes-only'],
    'MEAS005-03-d': ['volume.unit-not-cubic'],
    'MEAS005-04-a': ['volume.adds-dimensions', 'volume.one-layer-only', 'volume.visible-cubes-only'],
    'MEAS005-04-b': ['volume.adds-dimensions', 'volume.one-layer-only'],
    'MEAS005-04-c': ['volume.adds-dimensions'],
    'MEAS005-04-d': ['volume.outer-box'],
    'MEAS005-04-e': ['volume.missing-side-divides-once'],
    // Line plots
    'MEAS005-05-a': ['lineplot.stack-height-is-value', 'lineplot.largest-value-most-common'],
    'MEAS005-05-b': ['lineplot.stack-height-is-value'],
    'MEAS005-05-c': ['lineplot.each-value-once', 'frac.adds-tops-and-bottoms', 'lineplot.stack-height-is-value'],
    'MEAS005-05-d': ['lineplot.equal-share-is-most-common', 'lineplot.each-value-once'],

    // Coordinate plane
    'GEOM005-01-a': ['coord.order-swapped'],
    'GEOM005-01-b': ['coord.order-swapped', 'coord.axis-counts-as-one'],
    'GEOM005-01-c': ['coord.order-swapped', 'coord.axis-counts-as-one'],
    'GEOM005-01-d': ['coord.order-does-not-matter', 'coord.order-swapped'],
    'GEOM005-02-a': ['coord.order-swapped', 'graph.ignores-scale'],
    'GEOM005-02-b': ['coord.order-swapped'],
    'GEOM005-02-c': ['ruler.counts-marks', 'ruler.end-number-is-length'],
    'GEOM005-02-d': ['coord.order-swapped', 'ruler.counts-marks', 'ruler.end-number-is-length'],
    // Classifying shapes
    'GEOM005-03-a': ['triangle.any-acute-angle-is-acute', 'shape.one-name-only'],
    'GEOM005-03-b': ['parallel.same-length', 'angle.right-only-upright'],
    'GEOM005-03-c': ['shape.one-name-only', 'shape.four-equal-sides-is-square'],
    'GEOM005-03-d': ['shape.one-name-only', 'shape.four-equal-sides-is-square'],
    'GEOM005-03-e': ['shape.one-name-only', 'angle.right-only-upright'],
    'GEOM005-04-a': ['shape.one-name-only'],
    'GEOM005-04-b': ['shape.one-name-only', 'shape.group-works-both-ways'],
    'GEOM005-04-c': ['shape.one-name-only', 'shape.group-works-both-ways'],
    'GEOM005-04-d': ['shape.group-works-both-ways', 'shape.one-name-only'],
  },
};
