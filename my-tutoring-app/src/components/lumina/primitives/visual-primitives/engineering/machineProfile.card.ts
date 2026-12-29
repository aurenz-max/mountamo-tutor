/**
 * The machine profile's card: how its one act is wired to the live tutor (`components/live-activity/boss.ts`). The
 * catalog reads it; the behavior is `machineProfile.boss.ts`.
 */
import { defineCard } from '../../../components/live-activity/boss';
import type { SizeMiss } from '../../profile-acts/sizeItUpWorkspace';

const MISSES: readonly SizeMiss[] = ['made_too_big', 'made_too_small'];

export const machineProfileCard = defineCard<SizeMiss>({
  id: 'machine-profile',
  grades: ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5'],
  modes: {
    size_it_up: { answer: 'manipulate', judge: 'activity', flow: 'one-at-a-time', misses: MISSES, unanswered: MISSES,
      moves: 'drags the handle to make the machine as big as they think beside a child figure, and lets go' },
  },
  words: {
    job: 'make the machine as big as they think it really is, beside a child, before its size shows',
    answer: 'how big they make the machine',
    question: 'how tall or long the machine is',
  },
});
