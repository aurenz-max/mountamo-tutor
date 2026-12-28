import { describe, expect, it } from 'vitest';
import { answersForThem } from './director';

const TASK = 'Listen: Wide tracks. Is that the Backhoe or the Excavator? Tap its picture.';
describe('a child who asks which one to tap is not told the answer (Chris, 12-28)', () => {
  it.each(['No worries! Tap the excavator picture, it has wide tracks. Which one has wide tracks?', 'Pick the backhoe!'])('refuses "%s"', said => {
    expect(answersForThem(said, TASK)).toBeTruthy();
  });
  it.each(['Look at the bottom of each one. Which has wide tracks? Tap that picture!', 'Tap the backhoe or the excavator: which has wide tracks?', 'Tap the one with wide tracks!'])('allows "%s"', said => {
    expect(answersForThem(said, TASK)).toBeUndefined();
  });
  it('allows the thing the task itself says to tap', () => {
    expect(answersForThem('Tap the arm, the long part!', 'Tap the arm.')).toBeUndefined();
  });
});
