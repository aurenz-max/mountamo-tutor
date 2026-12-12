// Fictional evidence for the Grade 4 maths registry entries. Expected ids are fixed here, before any model call.
import { ev } from './ev.mjs';

export const subject = 'MATHEMATICS';
export const grade = '4';
// [subskill, expected id | null (no id may be stored), evidence]
export const CASES = [
  ['OPS004-01-c', 'compare.times-always-multiply', ev('Solve the comparison word problem.',
    [['A large rug is 12 feet long. That is 3 times as long as a small rug. How long is the small rug?', '4', '36'],
     ['Mia has 20 cards. That is 5 times as many as Leo. How many does Leo have?', '4', '100'],
     ['A tree is 18 feet tall. That is 6 times as tall as a bush. How tall is the bush?', '3', '108']])],
  ['OPS004-05-c', 'prime.odd-is-prime', ev('Sort the number as prime or composite.',
    [['21', 'composite', 'prime'], ['49', 'composite', 'prime'], ['2', 'prime', 'composite']])],
  ['NBT004-06-d', 'mult.matching-places-only', ev('Multiply the two-digit numbers with the area model.',
    [['12 x 14', '168', '108'], ['25 x 36', '900', '630'], ['33 x 45', '1485', '1215']])],
  ['NF002-06-b', 'decimal.longer-is-larger', ev('Tap the larger decimal.',
    [['0.4 or 0.38', '0.4', '0.38'], ['0.25 or 0.3', '0.3', '0.25'], ['0.7 or 0.69', '0.7', '0.69']])],
  ['NF002-04-c', 'frac.whole-times-both', ev('Multiply the fraction by the whole number.',
    [['3 x 1/4', '3/4', '3/12'], ['2 x 2/5', '4/5', '4/10'], ['4 x 2/3', '8/3', '8/12']])],
  ['MEAS004-06-c', 'angle.protractor-other-scale', ev('Measure the angle with the protractor.',
    [['Angle of 45 degrees', '45', '135'], ['Angle of 60 degrees', '60', '120'], ['Angle of 110 degrees', '110', '70']])],
  ['GEOM004-04-d', 'symmetry.one-line-per-side', ev('Type how many lines of symmetry the figure has.',
    [['Rectangle', '2', '4'], ['Kite', '1', '4'], ['Isosceles triangle with two equal sides', '1', '3']])],
  // Wrong answers that fit no entry offered for the subskill: no id may be stored.
  ['MEAS004-04-b', null, ev('Find the perimeter of the rectangle.',
    [['4 by 5', '18', '13'], ['6 by 3', '18', '15'], ['7 by 4', '22', '18']])],
  ['OPS004-04-a', null, ev('Type the first five multiples of the number.',
    [['3', '3, 6, 9, 12, 15', '3, 6, 12, 24, 48'], ['4', '4, 8, 12, 16, 20', '4, 8, 16, 32, 64'], ['7', '7, 14, 21, 28, 35', '7, 14, 28, 56, 112']])],
];
