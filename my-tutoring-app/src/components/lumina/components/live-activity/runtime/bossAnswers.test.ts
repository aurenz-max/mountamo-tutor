import { expect, it } from 'vitest';
import { bossAnswers } from './sessionLines';

const on = (response: string, teaching = false) => ({ task: { demand: { response }, workspace: { teaching } } }) as any;
it('a spoken question is the boss mode\'s alone, whatever words the answer holds', () => {
  expect(bossAnswers(on('speech'))).toBe(true);
  expect(bossAnswers(on('gesture'))).toBe(false);
  expect(bossAnswers(on('speech', true))).toBe(false);
  expect(bossAnswers(undefined)).toBe(false);
});
