/**
 * The stage of a tutor session: one drawing of the lesson's thing that stays on the board from the first word to the last
 * (Chris, 12-28: "why didn't the first card just transform and visually show what we're trying to accomplish?").
 *
 * It is a drawing from Lumina's library that has a parts view: every part is drawn in its own colour from the same 3D model,
 * so code knows exactly which part is under a finger. Pip may only ask about a part the stage has; the picture finder's
 * boxes are not used on a stage (the 12-28 run's arm box covered half the picture and held the bucket, so a tap in the middle
 * passed for both).
 */
import { viewedThing, viewedThingIn } from '../../things/views';

export interface StagePart { name: string; tells: string }
export interface LessonStage {
  /** The thing's id in the drawing library, e.g. "excavator". */
  thing: string;
  /** Its parts a child can tap, by the drawing's own names. */
  parts: StagePart[];
}

/** The stage for a lesson topic: the one drawn thing the topic is about, when it has a parts view with at least 3 parts. */
export function lessonStage(topic: string): LessonStage | null {
  const thing = viewedThingIn(topic);
  const labels = viewedThing(thing)?.views.parts?.labels ?? [];
  if (!thing || labels.length < 3) return null;
  return { thing, parts: labels.map(l => ({ name: l.name, tells: l.tells ?? '' })) };
}

export const partKey = (name: string) => name.toLowerCase().replace(/^(the|a|an)\s+/, '').replace(/s$/, '').trim();

/** The stage's own name for a part the director wrote ("the bucket" -> "Bucket"), or null when the stage has no such part. */
export function stagePart(stage: { parts: readonly { name: string }[] } | null | undefined, part: string | undefined): string | null {
  if (!stage || !part) return null;
  const key = partKey(part);
  return stage.parts.find(p => partKey(p.name) === key)?.name ?? null;
}
