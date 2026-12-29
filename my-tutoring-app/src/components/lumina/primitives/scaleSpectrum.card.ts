/**
 * The scale spectrum's card: how its mode is wired to the live tutor (`components/live-activity/boss.ts`). The
 * catalog reads it; the behavior is `scaleSpectrum.boss.ts`.
 */
import { defineCard } from '../components/live-activity/boss';
import type { SpectrumMiss } from './scaleSpectrumScoring';

export const SPECTRUM_MISSES: readonly SpectrumMiss[] = ['too_far_left', 'too_far_right'];

export const scaleSpectrumCard = defineCard<SpectrumMiss>({
  id: 'scale-spectrum',
  grades: ['Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'],
  modes: {
    place: { answer: 'manipulate', judge: 'activity', flow: 'one-at-a-time', misses: SPECTRUM_MISSES, unanswered: SPECTRUM_MISSES,
      moves: 'drags the item onto the bar, or taps the bar where it belongs; a placement close enough is right' },
  },
  words: {
    job: 'place each item on the bar where it belongs between the two ends',
    answer: 'where on the bar the item sits',
    question: 'the item and the two ends of the bar',
  },
});
