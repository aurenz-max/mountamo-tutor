/**
 * Named maths misconceptions. Each has a stable id, the wrong rule in the
 * child's head (`idea`) and what it looks like in the child's work
 * (`wrongAction`). Ids are not tied to a grade: the same wrong rule can be
 * listed under subskills in several grades.
 *
 * The diagnoser picks from the entries listed for the subskill being
 * practised (scopes/), so a stored misconception can be counted and followed
 * over time. The text is for the diagnoser only and is never shown to a child.
 *
 * Written in Lumina's own words. The Marble Skill Taxonomy
 * (github.com/withmarbleapp/os-taxonomy) was a reference for which errors to
 * cover; none of its text is copied here.
 */

import { M, type KnownMisconception } from './types';

export const MATH_MISCONCEPTIONS: readonly KnownMisconception[] = [
  // ── Counting and number names ──────────────────────────────────────────────
  M('count.start-number-counted',
    'When counting on or back, the starting number is said as the first count.',
    'The result is one short of the move: adding 3 to 8 lands on 10, taking 3 from 12 lands on 10.'),
  M('count.decade-crossing',
    'The count does not move to the next ten at a 9, or to the ten below at a 0.',
    'After 29 says "twenty-ten" or jumps to 40; after 109 says 200; counting back from 41, 40 goes to 30 or 49.'),
  M('count.teen-ty-names',
    'Number names ending -teen and -ty are heard and written as the same number.',
    'Writes 14 for forty, reads 30 as thirteen, or picks 15 when asked for fifty.'),

  // ── Place value ────────────────────────────────────────────────────────────
  M('place.digit-face-value',
    'Each digit of a two-digit number stands for that many ones.',
    'Says the 4 in 47 means four, or shows 47 as 4 single units and 7 single units.'),
  M('place.tens-ones-reversed',
    'The tens digit and the ones digit are read in the wrong positions.',
    'Describes 47 as seven tens and four ones, or builds 74 when asked for 47.'),
  M('place.ten-rod-counts-one',
    'A ten-rod is one thing, so it counts as one.',
    'Three rods and two units is called 5; says ten loose units are more than one rod.'),
  M('place.compare-by-one-digit',
    'The number with the biggest single digit is the bigger number, wherever that digit sits.',
    'Says 19 is more than 51 because of the 9; orders two-digit numbers by their ones digits.'),
  M('place.compare-symbol-direction',
    'The comparison symbol opens toward the smaller number.',
    'Names the bigger number correctly, then chooses the symbol that points the other way.'),
  M('place.ten-added-to-ones',
    'Ten more or ten less changes the ones digit.',
    'Ten more than 56 is given as 57; ten less than 40 is given as 39.'),
  M('place.multiple-of-ten-as-ones',
    'A multiple of ten is added or taken as its tens digit in ones.',
    'Adding 40 to 38 gives 42; the tens digit of the answer does not change.'),
  M('place.tens-count-as-answer',
    'After working in tens, the count of tens is given as the number.',
    'Seventy take away thirty is answered 4; five tens is written as 5.'),
  M('place.single-digit-added-to-tens',
    'A one-digit number is added to the tens digit of a two-digit number.',
    'Adding 4 to 23 gives 63.'),
  M('place.regrouped-ten-lost',
    'When the ones make more than nine, only the ones digit is kept, or both digits are written side by side.',
    'Adding 7 to 46 gives 43 or 413.'),

  // ── Addition and subtraction strategies ────────────────────────────────────
  M('add.make-ten-leftover',
    'After part of a number is moved to make ten, the whole number is added again, or the wrong leftover is added.',
    'For eight plus six, makes ten and then adds six, or adds a leftover that is not what remained.'),
  M('sub.through-ten-direction',
    'When a subtraction is split at ten, the second part is added back.',
    'For thirteen take away four, takes three to reach ten and then goes up one.'),
  M('sub.order-does-not-matter',
    'Subtraction can be turned around like addition, or always means the smaller from the larger.',
    'Treats 5 − 8 and 8 − 5 as the same; takes the smaller digit from the larger whichever is first.'),
  M('add.swap-changes-total',
    'Swapping the two numbers in an addition may change the total.',
    'After finding 3 + 5, works 5 + 3 out from the start, or says the two totals differ.'),
  M('add.written-order-only',
    'Three numbers must be added in the order they are written.',
    'Will not join the pair that makes ten first; says regrouping the addends changes the total.'),
  M('addsub.facts-unrelated',
    'A subtraction and the addition built from the same three numbers are separate facts.',
    'Having used 8 + 5 = 13, counts 13 − 5 from scratch; cannot give a related fact.'),
  M('addsub.related-fact-from-parts',
    'A related subtraction can start from either number in the addition.',
    'From 15 + 7 = 22 writes 15 − 7, subtracting one part from the other.'),

  // ── Equations and unknowns ─────────────────────────────────────────────────
  M('equals.means-write-answer',
    'The equals sign means "work it out and write the answer next".',
    'Calls 8 = 8 or 7 = 5 + 2 wrong or unfinished; expects one number after the sign.'),
  M('equals.sides-must-look-alike',
    'An equation is true only when both sides show the same numbers.',
    'Calls 5 + 2 = 4 + 3 false and points at the different digits.'),
  M('equals.running-total',
    'The box after the equals sign holds the total of everything before it.',
    'For 5 + 2 = □ + 3 puts the left side\'s total in the box.'),
  M('unknown.combines-shown-numbers',
    'The two numbers that are shown get added, wherever the unknown is.',
    'For 8 + □ = 11 answers 19; in a story with a missing change, adds the start and the end.'),
  M('unknown.whole-as-missing-part',
    'The missing part of an addition is the total.',
    'For 9 + □ = 12 answers 12.'),
  M('unknown.answer-left-read-forward',
    'An equation with its result on the left is computed from the numbers in reading order.',
    'For 5 = □ − 3 answers 2.'),

  // ── Word problems ──────────────────────────────────────────────────────────
  M('story.cue-word-picks-operation',
    'A cue word (more, left, away, fewer, altogether) decides whether to add or subtract.',
    'Subtracts in a story that says "left" although the start is what is asked; adds whenever the story says "more".'),
  M('compare.larger-count-as-difference',
    '"How many more" asks for the size of the bigger group.',
    'With 8 and 5, answers 8 to "how many more", from a story or from a chart.'),

  // ── Measurement ────────────────────────────────────────────────────────────
  M('length.end-position',
    'The object whose end reaches farther is the longer one, wherever each one starts.',
    'Picks the object that sticks out most although the starts are not lined up.'),
  M('length.no-third-object',
    'Two objects can only be compared by putting them side by side.',
    'Given each object compared with the same reference, says the two cannot be compared.'),
  M('measure.gaps-and-overlaps',
    'Measuring is placing units along the object; spaces or overlaps between units do not matter.',
    'Leaves gaps or overlaps units, counts them and reports that number as the length.'),
  M('measure.mixed-units',
    'Units of different sizes can be counted together as one measurement.',
    'Lines up big and small units, counts them all and gives one number.'),
  M('measure.count-not-length',
    'More units means a longer object, whatever the size of the unit.',
    'Says the object measured with more, smaller units is longer than an equal one measured with fewer, larger units.'),

  // ── Time ───────────────────────────────────────────────────────────────────
  M('clock.hands-swapped',
    'The long hand tells the hour and the short hand the minutes.',
    'Reads three o\'clock as twelve o\'clock or as 12:15; sets the long hand on the hour number.'),
  M('clock.half-past-hour-hand-on-number',
    'At half past, the hour hand points straight at the hour number.',
    'Sets or chooses a half-past clock with the hour hand exactly on the number.'),
  M('clock.half-past-next-hour',
    'A half-past time is named by the hour number ahead of the hour hand.',
    'Reads the hour hand between 3 and 4 as half past four.'),
  M('clock.minute-number-as-minutes',
    'The number the minute hand points to is the number of minutes.',
    'Writes half past seven as 7:06 or 7:6.'),

  // ── Data and money ─────────────────────────────────────────────────────────
  M('data.total-as-category-count',
    '"How many altogether" asks how many groups there are.',
    'With three categories on the chart, answers 3 for the total.'),
  M('coin.size-is-value',
    'A bigger coin is worth more.',
    'Says a nickel is worth more than a dime; orders coins by size when asked to order by value.'),
  M('coin.count-not-value',
    'The value of a set of coins is how many coins there are.',
    'Calls three nickels 3 cents.'),

  // ── Geometry ───────────────────────────────────────────────────────────────
  M('shape.orientation-defines',
    'Which way a shape is turned is part of what the shape is.',
    'Calls a turned square a diamond and not a square; rejects a triangle that points down.'),
  M('shape.prototype-only',
    'Only the familiar picture of a shape is that shape.',
    'Rejects a long thin triangle or a right triangle as "not a real triangle".'),
  M('shape.looks-like-is-enough',
    'A figure that looks roughly like a shape is that shape, even when it is open or has a curved side.',
    'Accepts an open or curved-sided figure as a triangle; does not check the sides and corners.'),
  M('solid.named-by-face',
    'A solid is named by the flat shape of one of its faces.',
    'Calls a cube a square, a cylinder or sphere a circle, a pyramid a triangle.'),
  M('compose.piece-by-look',
    'A piece of the right kind will fill a space, whatever its size or corners.',
    'Keeps placing a triangle of the wrong size or angle into a gap it cannot fill.'),
  M('compose.whole-not-parts',
    'A shape made from pieces is one thing with no smaller shapes inside it.',
    'Names the finished shape or model but cannot point out the pieces that make it.'),
  M('share.unequal-parts',
    'Any two pieces are halves and any four pieces are fourths, equal or not.',
    'Accepts or draws an uneven cut as halves or fourths; counts the pieces and stops.'),
  M('share.names-muddled',
    'The names half and fourth (quarter) are attached to the wrong shares.',
    'Calls one of four equal parts a half, or one of two equal parts a quarter.'),
  M('share.more-pieces-bigger-share',
    'Cutting into more pieces makes each piece bigger, because four is more than two.',
    'Says a fourth of a shape is bigger than a half of the same shape.'),
];
