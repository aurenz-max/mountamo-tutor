/**
 * The media player's card: how its modes are wired to the live tutor (`components/live-activity/boss.ts`). The catalog
 * reads it; the behavior is `mediaPlayer.boss.ts`.
 */
import { defineCard, SAY_OR_SHOW, SPOKEN_AUDIO } from '../components/live-activity/boss';
import type { MediaMiss } from './media-player/mediaPlayerWorkspace';

const MISSES: readonly MediaMiss[] = ['wrong_choice'];
const mode = { ...SAY_OR_SHOW, moves: 'may instead tap a choice; a tap is checked at once', misses: MISSES, unanswered: MISSES };

export const mediaPlayerCard = defineCard<MediaMiss>({
  id: 'media-player',
  grades: ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'],
  modes: { listen_and_look: mode, listen_for_details: mode, story_analysis: mode },
  words: {
    job: 'watch and listen to each part of the story, then answer its question by saying or tapping a choice',
    answer: 'their choice',
    question: 'something that happened in the part of the story they just heard',
  },
  audio: SPOKEN_AUDIO,
});
