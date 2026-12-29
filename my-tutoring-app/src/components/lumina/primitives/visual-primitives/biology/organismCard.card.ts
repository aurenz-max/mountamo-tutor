/**
 * The organism card's card: how its one act is wired to the live tutor (`components/live-activity/boss.ts`). The
 * catalog reads it; the behavior is `organismCard.boss.ts`.
 */
import { defineCard, TAP_ONE } from '../../../components/live-activity/boss';
import type { HomeMiss } from '../../profile-acts/putItHomeWorkspace';

const MISSES: readonly HomeMiss[] = ['other_home', 'other_food'];

export const organismCardCard = defineCard<HomeMiss>({
  id: 'organism-card',
  grades: ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'],
  modes: {
    put_it_home: { ...TAP_ONE, misses: MISSES, unanswered: MISSES },
  },
  words: {
    job: 'put the living thing where it lives, then on what it eats, each from three pictures, before the card says',
    answer: 'which picture they put it on',
    question: 'where the living thing lives, or what it eats',
  },
});
