import { expect, it } from 'vitest';
import { guessesOrder, readyProblems } from './director';

const task = 'Look at the sky on each card. Put the pictures in the order they happened: first, next, last.';
const shown = '{"cards":"Choose party outfit, Eat birthday cake, Sing birthday song"}';
const guess = 'Yes! Great job! You put the birthday story in order: choose an outfit, eat cake, then sing.';
it('a line written ahead tells no order it was not given', () => {
  expect(guessesOrder(guess, { task, shown })).toBe(true);
  expect(readyProblems({ right: guess, wrong: 'Not quite. Look at the sky and try again.' }, { task, shown }).join()).toContain('tells an order');
  expect(guessesOrder(guess, { task, shown, answer: 'Outfit, then song, then cake.' })).toBe(false);
  expect(guessesOrder('Yes! Great job! You put the whole party in order!', { task, shown })).toBe(false);
  expect(guessesOrder('Yes! Great job! The bucket scoops the dirt!', { task: 'Which part digs?', shown: '{"parts":"bucket, cab, dirt"}' })).toBe(false);
});
