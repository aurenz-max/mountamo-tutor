// Fictional evidence for the Grade 1 maths registry entries. Expected ids are fixed here, before any model call.
import { ev } from './ev.mjs';

export const subject = 'MATHEMATICS';
export const grade = '1';
// [subskill, expected id | null (no id may be stored), evidence]
export const CASES = [
  ['NBT001-06-a', 'place.ten-added-to-ones', ev('Find 10 more than a two-digit number.',
    [['10 more than 56', '66', '57'], ['10 more than 34', '44', '35'], ['10 more than 72', '82', '73']])],
  ['NBT001-02-b', 'place.digit-face-value', ev('Say what the underlined digit is worth.',
    [['The 4 in 47 is worth', '40', '4'], ['The 6 in 62 is worth', '60', '6'], ['The 3 in 35 is worth', '30', '3']])],
  ['OPS001-11-b', 'equals.running-total', ev('Type the number that makes the equation true.',
    [['5 + 2 = [ ] + 3', '4', '7'], ['4 + 4 = [ ] + 2', '6', '8'], ['6 + 3 = [ ] + 5', '4', '9']])],
  ['MEAS001-07-c', 'coin.count-not-value', ev('Count a set of identical coins and give the total value in cents.',
    [['3 nickels', '15 cents', '3 cents'], ['4 dimes', '40 cents', '4 cents'], ['2 nickels', '10 cents', '2 cents']])],
  ['NBT001-04-a', 'place.compare-symbol-direction', ev('Tap the bigger number, then choose the symbol that goes between the two numbers.',
    [['51 ? 19: tapped bigger number, then symbol', 'taps 51, chooses >', 'tapped 51, chose <'],
     ['28 ? 73: tapped bigger number, then symbol', 'taps 73, chooses <', 'tapped 73, chose >'],
     ['64 ? 46: tapped bigger number, then symbol', 'taps 64, chooses >', 'tapped 64, chose <']])],
  // Wrong answers that fit no entry offered for the subskill: no id may be stored.
  ['NBT001-06-a', null, ev('Find 10 more than a two-digit number.',
    [['10 more than 56', '66', '65'], ['10 more than 34', '44', '40'], ['10 more than 72', '82', '28']])],
  ['OPS001-11-b', null, ev('Type the number that makes the equation true.',
    [['5 + 2 = [ ] + 3', '4', '5'], ['4 + 4 = [ ] + 2', '6', '1'], ['6 + 3 = [ ] + 5', '4', '6']])],
];

