// Fictional evidence for the Grade 2 maths registry entries. Expected ids are fixed here, before any model call.
import { ev } from './ev.mjs';

export const subject = 'MATHEMATICS';
export const grade = '2';
// [subskill, expected id | null (no id may be stored), evidence]
export const CASES = [
  ['OPS002-02-b', 'sub.smaller-digit-from-larger', ev('Subtract two-digit numbers with place value blocks.',
    [['41 - 15', '26', '34'], ['63 - 38', '25', '35'], ['92 - 46', '46', '54']])],
  ['OPS002-02-b', 'sub.trade-not-recorded', ev('Subtract two-digit numbers with place value blocks.',
    [['41 - 15', '26', '36'], ['85 - 39', '46', '56'], ['92 - 48', '44', '54']])],
  ['NBT002-02-b', 'place.zero-place-dropped', ev('Type the number shown by the base-ten blocks.',
    [['2 flats, 0 rods, 5 units', '205', '25'], ['4 flats, 0 rods, 8 units', '408', '48'], ['7 flats, 0 rods, 1 unit', '701', '71']])],
  ['MEAS002-01-a', 'ruler.counts-marks', ev('Measure the object with the inch ruler. Its left end is at 0.',
    [['Crayon, right end at 4', '4 inches', '5 inches'], ['Book, right end at 9', '9 inches', '10 inches'], ['Ribbon, right end at 7', '7 inches', '8 inches']])],
  ['MEAS002-04-a', 'clock.hour-nearest-number', ev('Read the analog clock and type the time.',
    [['Hour hand just before 1, minute hand on 11', '12:55', '1:55'], ['Hour hand just before 10, minute hand on 9', '9:45', '10:45'], ['Hour hand just before 11, minute hand on 10', '10:50', '11:50']])],
  ['MEAS002-05-a', 'coin.keeps-first-step', ev('Count the coins and give the total in cents.',
    [['2 dimes and 3 pennies', '23', '50'], ['4 dimes and 1 nickel', '45', '50'], ['3 dimes and 2 pennies', '32', '50']])],
  // Wrong answers that fit no entry offered for the subskill: no id may be stored.
  ['NBT002-01-c', null, ev('Type how many ones the ten-rods make altogether.',
    [['10 tens', '100', '20'], ['20 tens', '200', '30'], ['30 tens', '300', '40']])],
  ['OPS002-06-c', null, ev('Find the total number of objects in the equal groups.',
    [['3 groups of 4', '12', '4'], ['5 groups of 2', '10', '2'], ['4 groups of 5', '20', '5']])],
];
