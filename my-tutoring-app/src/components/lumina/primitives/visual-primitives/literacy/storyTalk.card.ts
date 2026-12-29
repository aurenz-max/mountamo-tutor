/**
 * story-talk's card: how each mode is wired to the live tutor (`components/live-activity/boss.ts`). The catalog reads
 * it; the behavior is `storyTalk.boss.ts`. Every mode is one spoken word: the tutor reads a short story aloud and asks
 * one question; the learner says the answer and the tutor judges it against the key. The story prints only after
 * credit.
 */
import { defineCard, SPOKEN, SPOKEN_AUDIO } from '../../../components/live-activity/boss';
import type { StoryTalkMiss } from './storyTalkScript';

export const STORY_TALK_MISSES = {
  who_what_where: ['other_story_thing'],
  feeling_check: ['event_not_feeling', 'other_feeling'],
  why_because: ['what_not_why'],
} as const satisfies Record<string, readonly StoryTalkMiss[]>;

const MOVES = 'may tap the speaker to hear the story and the question again';

export const storyTalkCard = defineCard<StoryTalkMiss>({
  id: 'story-talk',
  grades: ['Kindergarten', 'Grade 1', 'Grade 2'],
  modes: {
    who_what_where: { ...SPOKEN, moves: MOVES, misses: STORY_TALK_MISSES.who_what_where, unanswered: STORY_TALK_MISSES.who_what_where },
    feeling_check: { ...SPOKEN, moves: MOVES, misses: STORY_TALK_MISSES.feeling_check, unanswered: STORY_TALK_MISSES.feeling_check },
    why_because: { ...SPOKEN, moves: MOVES, misses: STORY_TALK_MISSES.why_because, unanswered: STORY_TALK_MISSES.why_because },
  },
  words: {
    job: 'hear a short story read aloud, then say who or what it was, how someone felt, or why it happened',
    answer: 'the one word they say',
    question: 'the story and the question, read aloud',
  },
  audio: SPOKEN_AUDIO,
});
