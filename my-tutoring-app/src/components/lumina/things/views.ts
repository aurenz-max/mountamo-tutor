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

/** Names that hold a thing's word and mean something else, or a kind of it that is built differently. */
const OTHER = new RegExp(`\\b(${[
  'digger (wasp|bee)', 'brussels? sprout', '(cable|electric|toy|solar|police) car', 'car wash', '(sandhill|whooping|paper|origami|tower) crane',
  '(inclined|coordinate|number|flat|geometric|paper) plane', 'jet (stream|ski|lag)', '(ceiling|hand|paper|sports|football) fan', 'computer (science|scientist|program|programmer|game|code|coding|virus|mouse|network)',
  '(pirate|cruise|sailing|battle|war|viking) ship', '(city|electric|double decker) bus', 'van gogh', '(dirt|motor|exercise) bike', '(to|you|we|they|your|brain) train', 'train (a|an|the|your|my|for|to)', '(bullet|maglev|subway|toy|electric) train', 'submarine sandwich', 'radio (wave|telescope|station)', 'telescope array',
].join('|')})(e?s)?\\b`, 'g');

/** Every word that names a thing, longest first, so that "dump truck" is read before "truck". */
const WORDS = Object.entries(rows).flatMap(([id, t]) => t.words.map(word => ({ id, word }))).sort((a, b) => b.word.length - a.word.length);

/** The thing a topic is about, when it names exactly one that has views. */
export function viewedThingIn(topic: string): string | undefined {
  let said = ` ${topic.toLowerCase().replace(/[^a-z]+/g, ' ').replace(OTHER, ' ')} `;
  const found = new Set<string>();
  for (const { id, word } of WORDS) {
    const left = said.replace(new RegExp(` ${word}(e?s)? `, 'g'), ' | ');
    if (left !== said) { found.add(id); said = left; }
  }
  return found.size === 1 ? Array.from(found)[0] : undefined;
}
