/**
 * Size it up on the live tutor's runtime, shared by the profiles that carry it (species-profile, machine-profile):
 * one item, the child drags the thing to the size they think, judged in code (`judgeSize`). Pure.
 */
import type { WorkspaceScene } from '../../components/live-activity/runtime/useTeachingWorkspace';
import { CHILD_METRES, judgeSize, type TrueSize } from './sizeItUpModel';
import { sizeSpotFor, sizeSpotTarget, SIZE_SPOTS } from './SizeItUp';

export interface SizeItem { id: 'size'; name: string; size: TrueSize }
export const sizeItems = (name: string, size: TrueSize | null): SizeItem[] => (size ? [{ id: 'size', name, size }] : []);

export type SizeMiss = 'made_too_big' | 'made_too_small';
export const SIZE_MISSES: readonly SizeMiss[] = ['made_too_big', 'made_too_small'];
export const sizeMiss = (guessMetres: number, trueMetres: number): SizeMiss | undefined =>
  judgeSize(guessMetres, trueMetres).withinTolerance ? undefined : guessMetres > trueMetres ? 'made_too_big' : 'made_too_small';

export const sizeAsk = (item: SizeItem) =>
  `How ${item.size.dimension === 'height' ? 'tall' : 'long'} is the ${item.name}? Drag to make it as big as you think, next to the child.`;

/** The learner's guess in words, beside the child figure: never the real size. */
export function describeSize(item: SizeItem, guessMetres: number | null): string {
  if (guessMetres === null) return 'not sized yet';
  const times = guessMetres / CHILD_METRES;
  const beside = times >= 1.5 ? `about ${Math.round(times)} times as big as the child` : times <= 0.67 ? 'smaller than the child' : 'about as big as the child';
  return `Made the ${item.name} ${beside}`;
}

/** The harness's taps on the track: the spot nearest the real size, and the far end from it. */
export function sizeHarnessTargets(item: SizeItem): { correct: string; wrong: string } {
  const right = sizeSpotFor(item.size.metres), far = right >= 50 ? SIZE_SPOTS[0] : SIZE_SPOTS[SIZE_SPOTS.length - 1];
  return { correct: sizeSpotTarget(right), wrong: sizeSpotTarget(far) };
}

export function sizeScene(item: SizeItem, guessMetres: number | null, solved: boolean, preReader: boolean): WorkspaceScene {
  return {
    objects: [],
    facts: {
      kind: 'size it up',
      onScreen: `a picture of the ${item.name} beside a child figure, and a handle that makes the ${item.name} bigger or smaller`,
      constraints: 'answered by dragging the handle and letting go; close enough is right',
      learnerWork: describeSize(item, guessMetres),
      ...(solved ? { realSize: item.size.text } : {}),
      ...(preReader ? { reader: 'the learner may not read' } : {}),
    },
  };
}
