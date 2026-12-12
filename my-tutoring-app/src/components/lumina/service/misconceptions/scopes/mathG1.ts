/**
 * Grade 1 Mathematics: which named misconceptions the diagnoser is offered for
 * each published subskill. A subskill that is not listed has none, and its
 * diagnosis stays free text.
 *
 * Checked against the 2026-12-07 snapshot (`qa/curriculum-coverage/math-g1/`)
 * by registry.test.ts. Patterns (PTRN001-01 to -03) are not covered yet.
 */
import type { MisconceptionScope } from '../types';

const cueWord = ['story.cue-word-picks-operation'];

export const MATH_G1: MisconceptionScope = {
  subject: 'MATHEMATICS',
  grade: '1',
  bySubskill: {
    // Subtraction within 10
    'OPS001-02-a': ['sub.order-does-not-matter'],
    'OPS001-02-b': ['sub.order-does-not-matter'],
    'OPS001-02-c': ['sub.order-does-not-matter'],
    // Addition and subtraction strategies
    'OPS001-03-a': ['count.start-number-counted'],
    'OPS001-03-b': ['add.make-ten-leftover'],
    'OPS001-03-c': ['add.make-ten-leftover', 'place.digit-face-value'],
    'OPS001-04-a': ['count.start-number-counted'],
    'OPS001-04-b': ['sub.through-ten-direction'],
    'OPS001-04-c': ['addsub.facts-unrelated', 'addsub.related-fact-from-parts'],
    // Word problems
    'OPS001-05-a': cueWord,
    'OPS001-05-b': [...cueWord, 'unknown.combines-shown-numbers'],
    'OPS001-05-c': cueWord,
    'OPS001-05-d': [...cueWord, 'unknown.combines-shown-numbers'],
    'OPS001-06-a': cueWord,
    'OPS001-06-b': ['unknown.combines-shown-numbers', 'unknown.whole-as-missing-part'],
    'OPS001-07-a': ['compare.larger-count-as-difference', ...cueWord],
    'OPS001-07-b': cueWord,
    'OPS001-07-c': cueWord,
    // Three addends, properties
    'OPS001-08-b': ['add.written-order-only'],
    'OPS001-09-a': ['add.swap-changes-total', 'sub.order-does-not-matter'],
    'OPS001-09-b': ['add.written-order-only'],
    // Addition/subtraction relationship
    'OPS001-10-a': ['unknown.combines-shown-numbers', 'unknown.whole-as-missing-part', 'unknown.answer-left-read-forward'],
    'OPS001-10-b': ['addsub.related-fact-from-parts', 'addsub.facts-unrelated'],
    // Equal sign
    'OPS001-11-a': ['equals.means-write-answer', 'equals.sides-must-look-alike'],
    'OPS001-11-b': ['equals.running-total', 'unknown.combines-shown-numbers', 'unknown.answer-left-read-forward'],
    'OPS001-11-c': ['equals.sides-must-look-alike', 'equals.means-write-answer'],

    // Counting to 120
    'NBT001-01-a': ['count.decade-crossing'],
    'NBT001-01-b': ['count.decade-crossing'],
    'NBT001-01-c': ['count.teen-ty-names', 'place.tens-ones-reversed'],
    'NBT001-01-d': ['count.teen-ty-names', 'count.decade-crossing'],
    // Tens and ones
    'NBT001-02-a': ['place.tens-ones-reversed', 'place.ten-rod-counts-one'],
    'NBT001-02-b': ['place.digit-face-value', 'place.tens-ones-reversed'],
    'NBT001-02-c': ['place.digit-face-value', 'place.tens-ones-reversed'],
    'NBT001-03-a': ['place.ten-rod-counts-one', 'place.tens-count-as-answer'],
    'NBT001-03-b': ['place.tens-ones-reversed', 'place.ten-rod-counts-one'],
    'NBT001-03-c': ['place.digit-face-value', 'place.tens-ones-reversed'],
    // Compare
    'NBT001-04-a': ['place.compare-by-one-digit', 'place.compare-symbol-direction'],
    'NBT001-04-b': ['place.compare-by-one-digit'],
    'NBT001-04-c': ['place.compare-by-one-digit', 'place.digit-face-value'],
    // Add within 100
    'NBT001-05-a': ['place.single-digit-added-to-tens'],
    'NBT001-05-b': ['place.regrouped-ten-lost', 'place.single-digit-added-to-tens'],
    'NBT001-05-c': ['place.multiple-of-ten-as-ones'],
    // Ten more / ten less, multiples of ten
    'NBT001-06-a': ['place.ten-added-to-ones'],
    'NBT001-06-b': ['place.ten-added-to-ones'],
    'NBT001-06-c': ['place.ten-added-to-ones'],
    'NBT001-07-a': ['place.tens-count-as-answer', 'place.multiple-of-ten-as-ones'],
    'NBT001-07-b': ['place.tens-count-as-answer', 'place.multiple-of-ten-as-ones'],
    'NBT001-07-c': ['place.tens-count-as-answer'],

    // Length
    'MEAS001-01-a': ['length.end-position'],
    'MEAS001-01-b': ['length.end-position'],
    'MEAS001-01-c': ['length.no-third-object'],
    'MEAS001-02-a': ['measure.gaps-and-overlaps'],
    'MEAS001-02-b': ['measure.gaps-and-overlaps', 'measure.count-not-length'],
    'MEAS001-02-c': ['measure.mixed-units', 'measure.count-not-length'],
    // Time
    'MEAS001-03-a': ['clock.hands-swapped'],
    'MEAS001-03-d': ['clock.hands-swapped'],
    'MEAS001-04-a': ['clock.half-past-hour-hand-on-number', 'clock.half-past-next-hour', 'clock.hands-swapped'],
    'MEAS001-04-c': ['clock.minute-number-as-minutes', 'clock.half-past-next-hour'],
    'MEAS001-04-d': ['clock.half-past-hour-hand-on-number', 'clock.hands-swapped'],
    // Data, coins
    'MEAS001-06-b': ['compare.larger-count-as-difference'],
    'MEAS001-06-c': ['data.total-as-category-count'],
    'MEAS001-07-b': ['coin.size-is-value'],
    'MEAS001-07-c': ['coin.count-not-value', 'coin.size-is-value'],

    // Shapes
    'GEOM001-01-a': ['shape.looks-like-is-enough'],
    'GEOM001-01-c': ['shape.orientation-defines', 'shape.prototype-only'],
    'GEOM001-02-a': ['solid.named-by-face'],
    'GEOM001-02-c': ['solid.named-by-face'],
    'GEOM001-03-a': ['compose.piece-by-look'],
    'GEOM001-03-b': ['compose.whole-not-parts'],
    'GEOM001-03-c': ['compose.piece-by-look'],
    'GEOM001-04-b': ['compose.whole-not-parts'],
    // Halves and fourths
    'GEOM001-05-a': ['share.unequal-parts'],
    'GEOM001-05-b': ['share.unequal-parts'],
    'GEOM001-05-c': ['share.names-muddled', 'share.unequal-parts'],
    'GEOM001-06-a': ['share.unequal-parts'],
    'GEOM001-06-b': ['share.unequal-parts'],
    'GEOM001-06-c': ['share.names-muddled', 'share.unequal-parts'],
    'GEOM001-06-d': ['share.more-pieces-bigger-share'],

    // Hundreds chart, fact patterns
    'PTRN001-04-a': ['count.decade-crossing'],
    'PTRN001-04-b': ['count.decade-crossing'],
  },
};
