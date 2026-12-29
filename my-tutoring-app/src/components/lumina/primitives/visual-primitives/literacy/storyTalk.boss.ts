/**
 * story-talk's boss, on the spoken preset (`components/live-activity/boss.ts`): each story is one spoken answer the
 * tutor judges against the key. The ask reads the story, which states the answer by design in two of three modes
 * (`given`). The card is `storyTalk.card.ts`; the content gates, key and misses are `storyTalkScript.ts`.
 */
import type { StoryTalkData } from './StoryTalk';
import { hasText as text, spokenBoss } from '../../../components/live-activity/boss';
import { storyTalkCard } from './storyTalk.card';
import {
  askFor, itemsFromChallenges, storyTalkHarnessAnswers, storyTalkKey, storyTalkSpokenMisses, type StoryTalkItem, type StoryTalkMiss,
} from './storyTalkScript';

/** Reject a session with no story that can be asked. */
export function validateStoryTalkData(value: unknown): StoryTalkData {
  const d = value as StoryTalkData;
  if (!d || !text(d.title) || !Array.isArray(d.challenges)) throw new Error('Generated stories have invalid lesson content.');
  if (!itemsFromChallenges(d.challenges).length) throw new Error('No story here can be asked.');
  return d;
}

export const storyTalkBoss = spokenBoss<StoryTalkData, StoryTalkItem, StoryTalkMiss>({
  card: storyTalkCard,
  validate: validateStoryTalkData,
  items: data => itemsFromChallenges(data.challenges),
  speech: {
    ask: askFor,
    key: storyTalkKey,
    // The story is the stimulus: in the stated-answer modes it says the answer, and hearing it there is the task.
    given: item => (item.mode === 'feeling_check' ? [] : [item.story]),
    misses: storyTalkSpokenMisses,
    say: storyTalkHarnessAnswers,
  },
  drive: {
    component: 'primitives/visual-primitives/literacy/StoryTalk.tsx',
    instanceId: 'story-talk',
    defaults: { grade: 'Kindergarten', mode: 'who_what_where', topic: 'A squirrel in the park' },
    mounted: '[data-testid="hear-story"]',
    probes: { reward: { selector: '[data-testid="story-reveal"]', kind: 'count' } },
    leakTokens: ['ST_ITEM', 'ST_MOVE', 'ST_COMPLETE', 'ST_HEAR'],
  },
});
