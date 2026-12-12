// Fictional evidence for the Grade 5 maths registry entries. Expected ids are fixed here, before any model call.
import { ev } from './ev.mjs';

export const subject = 'MATHEMATICS';
export const grade = '5';
// [subskill, expected id | null (no id may be stored), evidence]
export const CASES = [
  ['OPS005-02-b', 'expr.letter-order', ev('Find the value of the expression.',
    [['24 / 4 x 2', '12', '3'], ['8 / 2 x 4', '16', '1'], ['48 / 8 x 2', '12', '3']])],
  ['OPS005-04-c', 'pattern.compares-by-adding', ev('Say how the terms of pattern B relate to the matching terms of pattern A.',
    [['A: 0, 2, 4, 6. B: 0, 6, 12, 18.', 'B is 3 times A', 'B is 4 more than A'],
     ['A: 0, 3, 6, 9. B: 0, 6, 12, 18.', 'B is 2 times A', 'B is 3 more than A'],
     ['A: 0, 1, 2, 3. B: 0, 5, 10, 15.', 'B is 5 times A', 'B is 4 more than A']])],
  ['NBT005-07-c', 'decimal.right-edge-aligned', ev('Add the decimals in columns.',
    [['3.2 + 1.45', '4.65', '1.77'], ['5.1 + 0.25', '5.35', '0.76'], ['2.4 + 1.35', '3.75', '1.59']])],
  ['NF003-01-b', 'frac.changes-one-number', ev('Add the fractions. The common denominator the student wrote is shown with the answer.',
    [['1/2 + 1/3', '5/6', '1/6 + 1/6 = 2/6'], ['1/4 + 1/3', '7/12', '1/12 + 1/12 = 2/12'], ['2/5 + 1/3', '11/15', '2/15 + 1/15 = 3/15']])],
  ['NF003-06-a', 'fracdiv.bottom-divided', ev('Divide the unit fraction by the whole number.',
    [['1/4 divided by 2', '1/8', '1/2'], ['1/6 divided by 3', '1/18', '1/2'], ['1/8 divided by 2', '1/16', '1/4']])],
  ['MEAS005-03-b', 'volume.visible-cubes-only', ev('Count the unit cubes in the solid block shown from the front, top and right.',
    [['2 by 2 by 2', '8', '7'], ['3 by 3 by 3', '27', '19'], ['4 by 3 by 2', '24', '18']])],
  ['GEOM005-04-d', 'shape.group-works-both-ways', ev('Say whether the statement is true or false.',
    [['All rectangles are squares.', 'false', 'true'], ['All parallelograms are rectangles.', 'false', 'true'], ['All quadrilaterals are parallelograms.', 'false', 'true']])],
  // Wrong answers that fit no entry offered for the subskill: no id may be stored.
  ['NBT005-04-c', null, ev('Multiply by the power of ten.',
    [['5 x 10^2', '500', '5000'], ['0.45 x 10^1', '4.5', '45'], ['8 x 10^3', '8000', '80000']])],
  ['GEOM005-02-c', null, ev('Find the distance between the two points on the grid.',
    [['(1, 2) and (5, 2)', '4', '6'], ['(3, 1) and (3, 7)', '6', '8'], ['(2, 3) and (2, 8)', '5', '11']])],
];
