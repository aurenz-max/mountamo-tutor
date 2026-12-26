/**
 * Questions about a thing's parts, answered by touching the part on our drawing of it ("Which part scoops up the dirt?").
 * The drawing's own labels say where each part is, so the key is code's and no model is called.
 *
 * Each ask is written by hand and fits exactly one of the parts it is shown with. A label's own `tells` line is not enough:
 * an excavator's boom and its ram both "lift the arm". Chris is trying this on one thing first (2026-12-26); another thing
 * joins by getting its asks here.
 */
import type { PictureView } from '../service/pictures/look';
import { viewedThing, viewedThingIn, type ThingView } from './views';

export type PartView = Exclude<PictureView, 'whole'>;
interface ViewAsks { /** The parts that can be touched, by label name. At most five. */ parts: readonly string[]; /** By answer. `far`: the two wrong parts easiest to rule out. A stuck child may have one greyed out: two, in case the child already touched the other. */ asks: Readonly<Record<string, { ask: string; far: readonly string[] }>> }

const ASKS: Readonly<Record<string, Partial<Record<PartView, ViewAsks>>>> = {
  excavator: {
    parts: {
      parts: ['Cab', 'Boom', 'Arm', 'Bucket', 'Tracks'],
      asks: {
        Bucket: { ask: 'Which part of the excavator scoops up the dirt?', far: ['Cab', 'Tracks'] },
        Tracks: { ask: 'Which part of the excavator rolls it along the ground?', far: ['Boom', 'Arm'] },
        Cab: { ask: 'Which part of the excavator does the driver sit in?', far: ['Bucket', 'Tracks'] },
      },
    },
    inside: {
      parts: ['Engine', 'Pump', 'Hoses', 'Ram'],
      asks: {
        Engine: { ask: 'Look inside the excavator. Which part burns fuel to give it power?', far: ['Ram', 'Hoses'] },
        Pump: { ask: 'Look inside the excavator. Which part pushes the oil out through the hoses?', far: ['Ram', 'Hoses'] },
        Hoses: { ask: 'Look inside the excavator. Which part carries the oil up to the arm?', far: ['Engine', 'Ram'] },
        Ram: { ask: 'Look inside the excavator. Which part gets longer to push the boom up?', far: ['Engine', 'Pump'] },
      },
    },
  },
};

export interface PartQuestion { thing: string; view: PartView; ask: string; answer: string; far: readonly string[]; parts: readonly string[] }

/** The labels of the parts a question shows, in its order. Empty when the drawing has no such view or lacks one of them. */
export function partSpots(thing: string, view: PartView, parts: readonly string[]): ThingView['labels'] {
  const labels = viewedThing(thing)?.views[view]?.labels ?? [];
  const found = parts.flatMap(name => labels.filter(l => l.name === name).slice(0, 1));
  return found.length === parts.length ? found : [];
}

export const partQuestions = (thing: string): PartQuestion[] =>
  (['parts', 'inside'] as const).flatMap(view => {
    const v = ASKS[thing]?.[view];
    return v && partSpots(thing, view, v.parts).length
      ? Object.entries(v.asks).map(([answer, a]) => ({ thing, view, ...a, answer, parts: v.parts })) : [];
  });

/** The thing a text is about, when it has part questions. */
export const askableThingIn = (text: string): string | undefined => {
  const thing = viewedThingIn(text);
  return thing && Object.hasOwn(ASKS, thing) ? thing : undefined;
};
