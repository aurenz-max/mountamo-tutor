/**
 * Things Lumina can show in all three of its views (service/pictures/look.ts): the whole thing, one colour for each part, and
 * its inside. They are drawn from one 3D model with one camera, so they lie exactly over each other.
 * `scripts/drawing-views.mjs` makes the files and the list from the drawing library.
 */
import list from './views.json';
import type { PictureView } from '../service/pictures/look';

export interface ThingView { file: string; says: string; labels: { name: string; color: string; /** What the tutor says about the part to a child who cannot read. */ tells?: string; x: number; y: number; put?: { x: number; y: number } }[] }
export interface ViewedThing { id: string; width: number; height: number; views: Partial<Record<PictureView, ThingView>> }

const rows = list as unknown as Record<string, Omit<ViewedThing, 'id'> & { words: string[] }>;

export const viewedThing = (id: string | undefined): ViewedThing | null => (id && Object.hasOwn(rows, id) ? { id, ...rows[id] } : null);

/** What the tutor says when a child taps a part: its name, and one short sentence about it. Null for a thing or a part we do not have. */
export function partLine(id: string, part: string): string | null {
  const label = Object.values(viewedThing(id)?.views ?? {}).flatMap(v => v.labels).find(l => l.name === part);
  return label ? [`${label.name}.`, label.tells].filter(Boolean).join(' ') : null;
}

/** Names that hold a thing's word and mean something else. */
const OTHER = /\b(digger (wasp|bee)|brussels? sprout)s?\b/g;

/** The thing a topic is about, when it names exactly one that has views. */
export function viewedThingIn(topic: string): string | undefined {
  const said = ` ${topic.toLowerCase().replace(/[^a-z]+/g, ' ').replace(OTHER, ' ')} `;
  const found = Object.entries(rows).filter(([, t]) => t.words.some(w => said.includes(` ${w} `) || said.includes(` ${w}s `))).map(([id]) => id);
  return found.length === 1 ? found[0] : undefined;
}
