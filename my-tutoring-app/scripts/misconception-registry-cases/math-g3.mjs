// Fictional evidence for the Grade 3 maths registry entries. Expected ids are fixed here, before any model call.
import { ev } from './ev.mjs';

export const subject = 'MATHEMATICS';
export const grade = '3';
// [subskill, expected id | null (no id may be stored), evidence]
export const CASES = [
  ['OPS003-05-c', 'mult.leftover-not-multiplied', ev('Split one factor into 5 and the rest, then give the product.',
    [['8 x 7, starting from 8 x 5', '56', '42'], ['6 x 9, starting from 6 x 5', '54', '34'], ['7 x 8, starting from 7 x 5', '56', '38']])],
  ['OPS003-04-c', 'unknown.uses-printed-sign', ev('Type the number that makes the division equation true.',
    [['[ ] / 3 = 6', '18', '2'], ['[ ] / 4 = 8', '32', '2'], ['[ ] / 2 = 10', '20', '5']])],
  ['NF001-02-b', 'frac.part-to-rest', ev('Name the fraction of the shape that is shaded. All parts are equal.',
    [['Circle in 4 parts, 1 shaded', '1/4', '1/3'], ['Circle in 6 parts, 1 shaded', '1/6', '1/5'], ['Bar in 3 parts, 1 shaded', '1/3', '1/2']])],
  ['NF001-04-d', 'frac.counts-marks-from-zero', ev('Name the fraction at the marked point on a number line from 0 to 1.',
    [['Line in 4 equal jumps, point two jumps after 0', '2/4', '3/5'], ['Line in 3 equal jumps, point one jump after 0', '1/3', '2/4'], ['Line in 8 equal jumps, point five jumps after 0', '5/8', '6/9']])],
  ['NBT003-01-b', 'round.down-lowers-digit', ev('Round the number to the nearest ten.',
    [['124', '120', '110'], ['482', '480', '470'], ['613', '610', '600']])],
  ['MEAS003-02-b', 'elapsed.hundred-minutes', ev('Type the time when the activity ends.',
    [['Starts 4:55, lasts 10 minutes', '5:05', '4:65'], ['Starts 3:50, lasts 15 minutes', '4:05', '3:65'], ['Starts 9:40, lasts 30 minutes', '10:10', '9:70']])],
  ['NBT003-04-d', 'sub.zero-becomes-ten-and-stays', ev('Subtract across zeros.',
    [['300 - 145', '155', '165'], ['500 - 287', '213', '223'], ['700 - 432', '268', '278']])],
  // Wrong answers that fit no entry offered for the subskill: no id may be stored.
  ['MEAS003-07-a', null, ev('Find the perimeter of the rectangle.',
    [['Sides 4 and 6', '20', '6'], ['Sides 3 and 8', '22', '8'], ['Sides 7 and 2', '18', '7']])],
  ['NBT003-01-c', null, ev('Round the number to the nearest hundred.',
    [['268', '300', '270'], ['313', '300', '310'], ['594', '600', '590']])],
];
