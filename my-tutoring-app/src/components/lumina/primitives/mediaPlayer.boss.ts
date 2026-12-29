/**
 * The media player's boss, on the spoken preset (say it or tap it) (`components/live-activity/boss.ts`): each part of the story is told as a
 * section (the runtime says it and moves on: `teachLine`), then its question is one item, judged in code. The card is
 * `mediaPlayer.card.ts`.
 */
import type { MediaPlayerData } from '../types';
import { hasText as text, spokenBoss } from '../components/live-activity/boss';
import type { JourneyContext } from '../components/live-activity/liveJourneySpec';
import { mediaPlayerCard } from './mediaPlayer.card';
import { mediaAsk, mediaHarnessTargets, mediaItems, mediaKey, mediaSpokenMisses, type MediaItem, type MediaMiss } from './media-player/mediaPlayerWorkspace';

/** Reject a story the player cannot tell or judge: every part needs words and a question with a right choice. */
export function validateMediaPlayerData(value: unknown): MediaPlayerData & { title: string } {
  const d = value as MediaPlayerData;
  if (!d || !Array.isArray(d.segments) || !d.segments.length || !d.segments.every(s => text(s?.title) && text(s?.script)))
    throw new Error('Generated media player has invalid lesson content.');
  if (mediaItems(d).length !== d.segments.length) throw new Error('Every media-player part needs a question with a right choice.');
  return { ...d, title: d.title?.trim() || 'Story time' };
}

/** The part still being told before the open question: the learner's Next through it. */
const throughSection = (ctx: JourneyContext) => (ctx.demand?.stage && String(ctx.demand.stage).startsWith('teaching')
  ? [{ type: 'choose' as const, label: 'Next' }] : []);

export const mediaPlayerBoss = spokenBoss<MediaPlayerData & { title: string }, MediaItem, MediaMiss>({
  card: mediaPlayerCard,
  validate: validateMediaPlayerData,
  items: mediaItems,
  speech: {
    ask: mediaAsk,
    modeOf: item => item.mode,
    key: mediaKey,
    misses: mediaSpokenMisses,
    say: item => {
      const { options, correctOptionIndex } = item.check;
      return { correct: options[correctOptionIndex].trim(), plainWrong: options.find((_, i) => i !== correctOptionIndex)!.trim() };
    },
    before: (_item, ctx) => throughSection(ctx),
    show: (right, item, ctx) => {
      const { correct, wrong } = mediaHarnessTargets(item);
      const target = right ? correct : wrong;
      if (!target) throw new Error('media-player: no wrong choice to tap');
      return [...throughSection(ctx), { type: 'touch', target }];
    },
  },
  drive: {
    component: 'primitives/MediaPlayer.tsx',
    instanceId: 'media-player',
    defaults: { grade: 'Kindergarten', mode: 'listen_and_look', topic: 'A seed grows into a sunflower' },
    warmup: throughSection,
    mounted: '[data-media-surface]',
    leakTokens: ['READ_ALOUD', 'READ_KNOWLEDGE_CHECK', 'ANSWER_CORRECT', 'ANSWER_INCORRECT', 'MAX_ATTEMPTS', 'LESSON_COMPLETE', 'MEDIA_CHECK_READ_ALOUD', 'MEDIA_CHECK_RETRY'],
  },
});
