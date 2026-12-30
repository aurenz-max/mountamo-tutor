/**
 * Lever Lab's card: how its open builds are wired to the live tutor (`components/live-activity/boss.ts`). The catalog
 * reads it; the behavior is `leverLab.boss.ts`. Each build is judged in code on "I'm done!".
 */
import { defineCard } from '../../../components/live-activity/boss';

export const LEVER_MISSES_BY_MODE = {
  build_balance: ['left_down', 'right_down', 'same_way'],
  build_lift: ['same_side', 'too_weak', 'same_way'],
} as const;
export type LeverLabMiss = typeof LEVER_MISSES_BY_MODE[keyof typeof LEVER_MISSES_BY_MODE][number];

export const leverLabCard = defineCard<LeverLabMiss>({
  id: 'lever-lab',
  grades: ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5'],
  modes: {
    build_balance: { answer: 'build', judge: 'activity', flow: 'one-at-a-time',
      misses: LEVER_MISSES_BY_MODE.build_balance, unanswered: LEVER_MISSES_BY_MODE.build_balance,
      moves: 'picks a kid, taps seats on the right side of the seesaw (a tap on a seated kid takes them off), then presses '
        + 'I\'m done!, which takes the blocks away and is the check' },
    build_lift: { answer: 'build', judge: 'activity', flow: 'one-at-a-time',
      misses: LEVER_MISSES_BY_MODE.build_lift, unanswered: LEVER_MISSES_BY_MODE.build_lift,
      moves: 'taps under the bar to put the fulcrum there and on the bar to put the helper there, then presses I\'m done!, '
        + 'which takes the blocks away and is the check' },
  },
  words: {
    job: 'build a lever that works: seat kids so a seesaw stays level, or place the fulcrum and a light helper so a '
      + 'heavy rock comes up',
    answer: 'where the learner seats the kids, or where the fulcrum and the helper go',
    question: 'the kids already on the seesaw and the kids to pick from, or the rock, the helper and the bar\'s marks',
  },
});
