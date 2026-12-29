/**
 * The media player on the live tutor's runtime: each part of the story is one item. It opens as a taught section (the
 * film plays while Pip tells the part: `teachLine`, then `nextSection`), then its question is answered by tapping a
 * choice, judged in code. Pure.
 */
import type { MediaPlayerData, FullLessonSegment, SegmentKnowledgeCheck } from '../../types';
import type { WorkspaceScene } from '../../components/live-activity/runtime/useTeachingWorkspace';
import type { SpokenKey } from '../../components/live-activity/spokenKey';
import type { KnownMiss } from '../../components/live-activity/runtime/spokenMissContract';
import { choiceKey, choiceSpokenMisses } from '../../components/live-activity/choiceKey';

export interface MediaItem { id: string; index: number; segment: FullLessonSegment; check: SegmentKnowledgeCheck; mode: string }

const usable = (c: SegmentKnowledgeCheck | undefined): c is SegmentKnowledgeCheck =>
  !!c && !!c.question?.trim() && Array.isArray(c.options) && c.options.length >= 2
  && Number.isInteger(c.correctOptionIndex) && c.correctOptionIndex >= 0 && c.correctOptionIndex < c.options.length;

/** Every part with a question code can judge, in story order. */
export const mediaItems = (data: Pick<MediaPlayerData, 'segments' | 'evalMode'>): MediaItem[] =>
  (data.segments ?? []).flatMap((segment, index) => (usable(segment.knowledgeCheck)
    ? [{ id: `part-${index + 1}`, index, segment, check: segment.knowledgeCheck, mode: data.evalMode || 'listen_and_look' }] : []));

export type MediaMiss = 'wrong_choice';
export const MEDIA_MISSES: readonly MediaMiss[] = ['wrong_choice'];

export const mediaAsk = (item: MediaItem) => item.check.question.trim();
/** What Pip says while the part's film plays: the story itself, which is what the child listens to. */
export const mediaTeachLine = (item: MediaItem) => item.segment.script.trim();
export const mediaTarget = (option: number) => `choice-${option + 1}`;

export function describeMediaPick(item: MediaItem, option: number | null): string {
  return option === null ? 'nothing tapped yet' : `Tapped choice ${option + 1}`;
}

export function mediaHarnessTargets(item: MediaItem): { correct: string; wrong: string | null } {
  const wrong = item.check.options.findIndex((_, i) => i !== item.check.correctOptionIndex);
  return { correct: mediaTarget(item.check.correctOptionIndex), wrong: wrong < 0 ? null : mediaTarget(wrong) };
}

/** What is drawn and asked. While the part is told there is nothing to answer; the right choice is never named before it is tapped. */
export function mediaScene(data: MediaPlayerData, item: MediaItem, stage: 'teach' | 'check', picked: number | null, preReader: boolean): WorkspaceScene {
  const solved = picked === item.check.correctOptionIndex;
  return {
    objects: [],
    facts: {
      kind: 'listen, then answer',
      story: data.title?.trim() || 'a short story',
      part: `${item.index + 1} of ${data.segments.length}: ${item.segment.title}`,
      stage: stage === 'teach' ? 'teaching: the film plays while the part is told' : 'the question',
      onScreen: stage === 'teach' ? 'a short film of this part of the story'
        : `the question and ${item.check.options.length} ${preReader ? 'pictures' : 'choices'} to tap`,
      constraints: 'answered by tapping a choice',
      learnerWork: describeMediaPick(item, picked),
      ...(solved && item.check.explanation ? { why: item.check.explanation } : {}),
      ...(preReader ? { reader: 'the learner may not read' } : {}),
    },
  };
}

/** A question whose choices can all be said may be answered aloud; the tutor judges the words against this key. */
export const mediaKey = (item: MediaItem): SpokenKey | null => choiceKey(item.check.question, item.check.options, item.check.correctOptionIndex);
export const mediaSpokenMisses = (item: MediaItem): KnownMiss[] => choiceSpokenMisses(item.check.question, item.check.options, item.check.correctOptionIndex);
